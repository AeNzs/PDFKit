import copy
import tempfile
import tracemalloc
import unittest
from pathlib import Path

from openpyxl import Workbook
from openpyxl.styles import Border, PatternFill, Side

from core.contract_extractor import (
    DEFAULT_CONFIG,
    _build_merged_grid,
    _build_yellow_grid,
    _content_bounds,
    _parse_single_file,
    inspect_sample_file,
)
from core.file_mover import load_move_entries, read_mapping_excel_rows
from core.logic_mapper import bulk_import_aliases_from_excel
from core.pdf_sign import load_split_excel


class ContractExtractorMemoryAndDetectionTests(unittest.TestCase):
    def test_content_bounds_exclude_styled_empty_cells_whitespace_and_empty_merges(self):
        workbook = Workbook()
        worksheet = workbook.active
        worksheet["A1"] = "header"
        worksheet["Z5000"].fill = PatternFill(fill_type="solid", fgColor="FFFF00")
        worksheet["B200"] = "   "
        worksheet.merge_cells("A50000:H50000")

        cells_before = len(worksheet._cells)
        self.assertEqual(_content_bounds(worksheet), (1, 1))
        self.assertEqual(_build_merged_grid(worksheet, flatten_newlines=True), [["header"]])
        self.assertEqual(_build_yellow_grid(worksheet, []), [[False]])
        # Ensure grid builders never allocate new Cell objects via ws.cell(r, c)
        self.assertEqual(len(worksheet._cells), cells_before)

    def test_streaming_handles_bloated_formatted_workbook_with_low_memory(self):
        workbook = Workbook()
        worksheet = workbook.active
        worksheet.merge_cells("A1:E1")
        worksheet["A1"] = "Nomor Kontrak: TEST-BLOATED-01"
        worksheet.append([])
        worksheet.append(["序号", "No Kerja", "Nama Barang", "Spesifikasi", "Satuan"])
        worksheet.append([1, "K-100", "Pump", "380V 5kW", "unit"])
        worksheet.append(["大写", "Total"])

        # Add thousands of empty styled cells + distant empty merge + whitespace cell
        thin = Side(style="thin", color="CCCCCC")
        border = Border(left=thin, right=thin, top=thin, bottom=thin)
        for r in range(10, 2010):
            for c in range(1, 13):
                worksheet.cell(r, c).border = border
        worksheet["Z10000"] = "   "
        worksheet.merge_cells("A50000:H50000")

        config = copy.deepcopy(DEFAULT_CONFIG)
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "PO-WBN-bloated.xlsx"
            workbook.save(path)
            workbook.close()

            tracemalloc.start()
            try:
                rows, sheets, yellow_skipped = _parse_single_file(path, config)
                _, peak_bytes = tracemalloc.get_traced_memory()
            finally:
                tracemalloc.stop()

        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]["No Kerja"], "K-100")
        self.assertEqual(rows[0]["PT Pemilik"], "WBN")
        self.assertEqual(sheets, ["Sheet"])
        self.assertEqual(yellow_skipped, 0)
        self.assertLess(
            peak_bytes,
            15 * 1024 * 1024,
            f"Streaming parser used too much RAM: {peak_bytes / (1024 * 1024):.2f} MB",
        )

    def test_merged_contract_clause_with_no_and_item_name_does_not_false_positive(self):
        workbook = Workbook()
        worksheet = workbook.active
        worksheet.title = "sheet1"
        worksheet.merge_cells("A5:I5")
        worksheet["A5"] = "Nomor Kontrak / Contract No. / 合同号：WBN-N-26255"

        headers = [
            "No.\n序号",
            "kerja No.\n工作编号     ",
            "   Nama Barang\n  物品名称   ",
            "Spesifikasi\n规格",
            "Unit\n单位  ",
            "Tanggal Penyerahan Barang\n交货日期     ",
            "Jumlah\n数量",
            "Harga Satuan",
            "Total(IDR)",
        ]
        for idx, val in enumerate(headers, start=1):
            worksheet.cell(35, idx, val)

        item = [1, "260268627", "空调\nair conditioner", "美的:MFGB2-48CRN1", "台/set", "2027/02/13", 3, 100, 300]
        for idx, val in enumerate(item, start=1):
            worksheet.cell(36, idx, val)

        worksheet.merge_cells("A43:B43")
        worksheet["A43"] = "大写"

        # Exact contract clause pattern that previously triggered a false-positive header error
        worksheet.merge_cells("A57:I57")
        worksheet["A57"] = (
            "8. Setiap paket/kemasan dari Pihak Penjual wajib tempel marking yang terisi info berupa: "
            "No. Kontrak, nama barang, volume dan berat.\n"
            "卖方提供的每一个包装箱必须粘贴唛头，填写：合同号、物品名称、体积和重量。"
        )

        config = copy.deepcopy(DEFAULT_CONFIG)
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "WBN-N-26255.xlsx"
            workbook.save(path)
            workbook.close()

            rows, sheets, yellow_skipped = _parse_single_file(path, config)
            sample = inspect_sample_file(str(path), config)

        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]["No Kerja"], "260268627")
        self.assertEqual(rows[0]["Nama Barang"], "空调 air conditioner")
        self.assertEqual(rows[0]["Satuan"], "台/set")
        self.assertEqual(sheets, ["sheet1"])
        self.assertEqual(yellow_skipped, 0)
        self.assertEqual(sample["header_row"], 35)

    def test_extraction_preserves_merged_text_and_skips_yellow_data_row(self):
        workbook = Workbook()
        worksheet = workbook.active
        worksheet.merge_cells("A1:B1")
        worksheet["A1"] = "PO No: TEST-1"
        worksheet.append([])
        worksheet.append(["序号", "No Kerja", "Nama Barang", "Spesifikasi", "Satuan"])
        worksheet.append([1, "K-1", "Bolt", "M8", "pcs"])
        worksheet.append([2, "K-2", "Nut", "M8", "pcs"])
        yellow = PatternFill(fill_type="solid", fgColor="FFFFFF00")
        for cell in worksheet[5]:
            cell.fill = yellow

        config = copy.deepcopy(DEFAULT_CONFIG)
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "contract.xlsx"
            workbook.save(path)
            workbook.close()
            rows, sheets, yellow_skipped = _parse_single_file(path, config)

        self.assertEqual([row["No Kerja"] for row in rows], ["K-1"])
        self.assertEqual(sheets, ["Sheet"])
        self.assertEqual(yellow_skipped, 1)

    def test_addendum_selects_latest_table_and_skips_yellow_rows(self):
        workbook = Workbook()
        worksheet = workbook.active
        worksheet.append(["序号", "No Kerja", "Nama Barang", "Spesifikasi", "Satuan"])
        worksheet.append([1, "260235863", "Ink", "Old Red", "bottle"])
        worksheet.append([2, "260235864", "Ink", "Old Yellow", "bottle"])
        worksheet.append(["Total Belum Termasuk PPN"])
        worksheet.append(["由于产品规格发生调整，合同需作如下修订："])
        worksheet.append(["序号", "No Kerja", "Nama Barang", "Spesifikasi", "Satuan"])
        worksheet.append([1, "260235863", "Ink", "Revised Red", "bottle"])
        worksheet.append([2, "260235864", "Ink", "Revised Blue", "bottle"])

        yellow = PatternFill(fill_type="solid", fgColor="FFFFFF00")
        for cell in worksheet[7]:
            cell.fill = yellow

        config = copy.deepcopy(DEFAULT_CONFIG)
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "IWIP-M-261179-A.xlsx"
            workbook.save(path)
            workbook.close()
            rows, _, yellow_skipped = _parse_single_file(path, config)

        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]["No Kerja"], "260235864")
        self.assertEqual(rows[0]["Spek Barang"], "Revised Blue")
        self.assertEqual(yellow_skipped, 1)

    def test_workbook_without_table_header_keeps_clear_error(self):
        workbook = Workbook()
        workbook.active["A1"] = "ordinary text"
        config = copy.deepcopy(DEFAULT_CONFIG)
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "no-table.xlsx"
            workbook.save(path)
            workbook.close()
            with self.assertRaisesRegex(ValueError, "Header tabel .* tidak ditemukan"):
                _parse_single_file(path, config)

    def test_read_only_excel_loaders_remain_compatible(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            (root / "doc1.pdf").write_bytes(b"%PDF-1.4")

            # file_mover
            wb_move = Workbook()
            ws_move = wb_move.active
            ws_move.append(["Item", "Folder", "Type"])
            ws_move.append(["doc1.pdf", "TargetA", "file"])
            move_xlsx = root / "move.xlsx"
            wb_move.save(move_xlsx)
            wb_move.close()

            rows = read_mapping_excel_rows(str(move_xlsx))
            self.assertEqual(rows, [{"item_name": "doc1.pdf", "folder_name": "TargetA", "item_type": "file"}])
            entries = load_move_entries(str(root), str(move_xlsx))
            self.assertEqual(len(entries), 1)
            self.assertTrue(entries[0].exists)

            # logic_mapper
            wb_alias = Workbook()
            ws_alias = wb_alias.active
            ws_alias.append(["Code", "PT", "Enabled"])
            ws_alias.append(["WBN", "PT. WEDA BAY NICKEL", "true"])
            alias_xlsx = root / "alias.xlsx"
            wb_alias.save(alias_xlsx)
            wb_alias.close()

            merged, stats = bulk_import_aliases_from_excel(str(alias_xlsx), [])
            self.assertEqual(stats["added"], 1)
            self.assertEqual(merged[0]["match_code"], "WBN")

            # pdf_sign
            wb_split = Workbook()
            ws_split = wb_split.active
            ws_split.append(["PO-001", "PO-001.pdf"])
            split_xlsx = root / "split.xlsx"
            wb_split.save(split_xlsx)
            wb_split.close()

            split_items = load_split_excel(str(split_xlsx))
            self.assertEqual(len(split_items), 1)
            self.assertEqual(split_items[0]["keyword"], "PO-001")


if __name__ == "__main__":
    unittest.main()
