import json
import tempfile
import unittest
from pathlib import Path
from unittest import mock

import openpyxl

from core import ai_helper
from core.contract_formatter import (
    AI_FORMATTED_COLUMNS,
    FORMATTED_COLUMNS,
    format_contract_rows,
    write_formatted_contract_workbook,
)

EXPECTED_CATEGORY_CODES = (
    "BJA",
    "DQA",
    "GJA",
    "HQA",
    "BGA",
    "LBA",
    "HYA",
    "ZXA",
    "XCA",
    "NCA",
    "CLA",
    "MFA",
    "YPA",
    "QTA",
    "TJA",
    "SNA",
    "BLA",
)


class AiPromptAndCategoryTests(unittest.TestCase):
    def test_default_prompt_contains_all_17_category_codes_and_json_contract(self):
        for code in EXPECTED_CATEGORY_CODES:
            self.assertIn(code, ai_helper.DEFAULT_CONTRACT_AI_PROMPT)
        effective = ai_helper.build_effective_ai_prompt("")
        self.assertIn("Output Contract (Strict JSON):", effective)
        self.assertIn("kategori_kode", effective)
        self.assertIn(
            "kategori_kode",
            ai_helper._BATCH_RESPONSE_SCHEMA["properties"]["items"]["items"]["required"],
        )

    def test_custom_prompt_preserves_json_contract_and_txt_round_trip(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            cfg_path = root / "ai_settings.json"
            exported_path = root / "default_prompt.txt"
            custom_path = root / "my_custom_prompt.txt"
            custom_path.write_text(
                "Aturan khusus tim gudang:\nGunakan huruf kapital untuk semua kode.",
                encoding="utf-8",
            )

            out_txt = ai_helper.export_default_prompt_txt(str(exported_path))
            self.assertTrue(Path(out_txt).is_file())
            exported_text = Path(out_txt).read_text(encoding="utf-8")
            self.assertIn("BJA", exported_text)
            self.assertIn("BLA", exported_text)

            imported = ai_helper.import_custom_prompt_txt(str(custom_path))
            self.assertIn("Aturan khusus tim gudang", imported)

            with mock.patch.object(ai_helper, "get_ai_settings_path", return_value=cfg_path):
                saved = ai_helper.save_ai_settings(
                    api_key="test-key-1234",
                    model="gemini-3.5-flash-lite",
                    custom_prompt=imported,
                )
                self.assertTrue(saved["has_custom_prompt"])
                self.assertEqual(saved["custom_prompt"], imported)

                effective = ai_helper.build_effective_ai_prompt(saved["custom_prompt"])
                self.assertIn("Aturan khusus tim gudang", effective)
                self.assertIn("Output Contract (Strict JSON):", effective)

                # Resetting custom_prompt to empty falls back to default
                reset = ai_helper.save_ai_settings(custom_prompt="")
                self.assertFalse(reset["has_custom_prompt"])
                self.assertEqual(reset["custom_prompt"], "")

    def test_ai_formatting_places_kode_kategori_before_no_kerja_and_exports_excel(self):
        sample_rows = [
            {
                "No Kerja": "260268627",
                "Nama Barang": "空调 / Air Conditioner",
                "Spek Barang": "美的: MFGB2-48CRN1",
                "Satuan": "台/set",
                "PT Pemilik": "WBN",
            },
            {
                "No Kerja": "260268628",
                "Nama Barang": "安全帽 / Safety Helmet",
                "Spek Barang": "ABS Yellow",
                "Satuan": "顶/pcs",
                "PT Pemilik": "WBN",
            },
        ]

        captured_prompts = []

        def fake_interactions(**kwargs):
            captured_prompts.append(kwargs.get("system_instruction", ""))
            return json.dumps(
                {
                    "items": [
                        {
                            "idx": 0,
                            "kategori_kode": "hqa",
                            "nama_cn": "空调",
                            "nama_en": "Air Conditioner",
                            "spek_cn": "MFGB2-48CRN1",
                            "spek_en": "MFGB2-48CRN1",
                            "unit_cn": "台",
                            "unit_en": "set",
                        },
                        {
                            "idx": 1,
                            "kategori_kode": "LBA",
                            "nama_cn": "安全帽",
                            "nama_en": "Safety Helmet",
                            "spek_cn": "ABS 黄色",
                            "spek_en": "ABS Yellow",
                            "unit_cn": "顶",
                            "unit_en": "pcs",
                        },
                    ]
                },
                ensure_ascii=False,
            )

        with mock.patch.object(ai_helper, "_call_gemini_interactions", side_effect=fake_interactions):
            res_ai = format_contract_rows(
                sample_rows,
                mode="ai",
                api_key="dummy-key",
                model="gemini-3.5-flash-lite",
                custom_prompt="",
            )

        self.assertEqual(res_ai["columns"], AI_FORMATTED_COLUMNS)
        self.assertEqual(res_ai["columns"][0], "Kode Kategori")
        self.assertEqual(res_ai["columns"][1], "No Kerja")
        self.assertEqual(res_ai["rows"][0]["Kode Kategori"], "HQA")
        self.assertEqual(res_ai["rows"][1]["Kode Kategori"], "LBA")
        self.assertEqual(len(captured_prompts), 1)
        self.assertIn("BJA", captured_prompts[0])

        # Offline mode keeps original 8 columns
        res_off = format_contract_rows(sample_rows, mode="offline")
        self.assertEqual(res_off["columns"], FORMATTED_COLUMNS)
        self.assertEqual(len(res_off["columns"]), 8)

        # Verify styled Excel export writes Kode Kategori in column A
        with tempfile.TemporaryDirectory() as folder:
            out_xlsx = Path(folder) / "Hasil_Rekap_Bersih.xlsx"
            write_formatted_contract_workbook(
                str(out_xlsx),
                columns=res_ai["columns"],
                rows=res_ai["rows"],
                formatted=True,
            )
            wb = openpyxl.load_workbook(str(out_xlsx))
            try:
                ws = wb["Hasil_Rekap_Bersih"]
                headers = [ws.cell(1, c).value for c in range(1, 10)]
                self.assertEqual(headers, AI_FORMATTED_COLUMNS)
                self.assertEqual(ws.cell(2, 1).value, "HQA")
                self.assertEqual(ws.cell(2, 2).value, "260268627")
                self.assertEqual(ws.cell(3, 1).value, "LBA")
            finally:
                wb.close()


if __name__ == "__main__":
    unittest.main()
