import type { LanguageCode } from "../types/app";

export interface UiDictionary {
  appTitle: string;
  appSubtitle: string;
  navSection: string;
  navPdfSign: string;
  navFileMover: string;
  navListExport: string;
  navLogicMapper: string;
  themeLight: string;
  themeDark: string;
  langLabel: string;
  btnCheckUpdate: string;
  btnCheckingUpdate: string;
  btnOpenFolder: string;
  btnClearLog: string;
  btnSave: string;
  btnCancel: string;
  btnBrowse: string;
  btnPickFile: string;
  btnPickFolder: string;
  stateIdle: string;
  stateRunning: string;
  stateDone: string;
  stateError: string;
  logTitle: string;
  yes: string;
  no: string;
  dropHintFile: string;
  dropHintFolder: string;
  dropHintPdfAny: string;

  // Module 01
  pdfTitle: string;
  pdfDesc: string;
  lblPdfSourceAny: string;
  phPdfSourceAny: string;
  lblExcelSplit: string;
  lblOutputDir: string;
  lblSigDir: string;
  chkSignOnly: string;
  chkSignOnlyHint: string;
  btnPreviewSign: string;
  btnRunSplitSign: string;
  btnRunSignOnly: string;
  rulesAccordionTitle: string;
  btnAddRule: string;
  btnSaveRules: string;
  btnLoadRules: string;
  btnResetRules: string;
  colEnabled: string;
  colBase: string;
  colAnchor: string;
  colImage: string;
  colPage: string;
  colActions: string;
  valText: string;
  valCoord: string;
  valPageAll: string;
  valPageFirst: string;
  valPageLast: string;
  rulesEmpty: string;
  pdfBadgeFiles: string;
  pdfDoneSplit: string;
  pdfDoneSignOnly: string;

  // Signature preview modal
  previewModalTitle: string;
  previewHint: string;
  previewPage: string;
  previewZoom: string;
  previewRulesList: string;
  previewSelectedRule: string;
  previewBtnApply: string;
  previewNoImage: string;
  previewStatusMatched: string;
  previewStatusUnmatched: string;
  previewStatusCoord: string;
  previewStatusDisabled: string;
  previewStatusSkip: string;
  previewPlacementMode: string;
  previewWidth: string;
  previewHeight: string;

  // Rule editor modal
  ruleEditTitle: string;
  ruleEnabledLabel: string;
  ruleAnchorLabel: string;
  ruleImageLabel: string;
  ruleTargetPage: string;
  ruleHelp: string;

  // Module 02
  moverTitle: string;
  moverDesc: string;
  lblRootFolder: string;
  lblMappingExcel: string;
  btnAutoFind: string;
  btnDownloadMockup: string;
  btnLoadPreview: string;
  btnRunMove: string;
  moverAccordionPreview: string;
  moverEmpty: string;
  moverStatTotal: string;
  moverStatMoved: string;
  moverStatMissing: string;
  moverStatError: string;
  moverColRow: string;
  moverColItem: string;
  moverColType: string;
  moverColDest: string;
  moverColStatus: string;
  moverTypeFile: string;
  moverTypeFolder: string;
  moverStReady: string;
  moverStMissing: string;
  moverStMoved: string;
  moverStError: string;

  // Module 03
  exportTitle: string;
  exportDesc: string;
  lblScanFolder: string;
  exportOptionsTitle: string;
  optFolderList: string;
  optFileList: string;
  optFolderFileList: string;
  btnPreviewExport: string;
  btnRunExport: string;
  exportAccordionPreview: string;
  exportEmptyPreview: string;
  exportEmptyContent: string;
  exportCopyBtn: string;
  exportCopied: string;

  // Module 04
  logicTitle: string;
  logicDesc: string;
  logicLblWorkMode: string;
  logicWmodeCreate: string;
  logicWmodeExisting: string;
  logicLblRoot: string;
  logicLblMonth: string;
  logicLblTemplate: string;
  logicLblFallbackRegex: string;
  logicLblIgnoreKeys: string;
  logicLblRegex: string;
  logicLblScanMode: string;
  logicScanFolder: string;
  logicScanFiles: string;
  logicScanBoth: string;
  logicBtnPreview: string;
  logicBtnRun: string;
  logicAccordionConfig: string;
  logicAccordionOutput: string;
  logicTabSources: string;
  logicTabAliases: string;
  logicBtnAddSource: string;
  logicBtnAddAlias: string;
  logicBtnBulkUpload: string;
  logicColSourceName: string;
  logicColSourceDir: string;
  logicColMatchMode: string;
  logicColPattern: string;
  logicColConflict: string;
  logicColMatchCode: string;
  logicColPtName: string;
  logicActCopy: string;
  logicActMove: string;
  logicModeToken: string;
  logicModeContains: string;
  logicModeRegex: string;
  logicConfSkip: string;
  logicConfOverwrite: string;
  logicStatFolders: string;
  logicStatReady: string;
  logicStatSkip: string;
  logicStatMiss: string;
  logicPcolFolder: string;
  logicPcolKey: string;
  logicPcolRule: string;
  logicPcolFile: string;
  logicPcolAction: string;
  logicPcolStatus: string;
  logicEmptyPreview: string;
  logicEmptySources: string;
  logicEmptyAliases: string;
  logicDlgSourceTitle: string;
  logicDlgAliasTitle: string;
  logicDlgSubfolders: string;
  logicDlgHelpSource: string;
  logicDlgHelpAlias: string;
  logicBulkDone: string;

  // Updater modal
  updateTitle: string;
  updateCurrent: string;
  updateLatest: string;
  updateNotes: string;
  updateNotesEmpty: string;
  updateBtnLater: string;
  updateBtnOpenPage: string;
  updateBtnNow: string;
  updateUpToDate: string;
  updateNoRelease: string;
}

export const UI_STRINGS: Record<LanguageCode, UiDictionary> = {
  id: {
    appTitle: "PDF整理工具",
    appSubtitle: "Utilitas PDF, Pindah File, dan Daftar Dokumen",
    navSection: "MODUL KERJA",
    navPdfSign: "01 PDF Split & TTD",
    navFileMover: "02 Pindah File Excel",
    navListExport: "03 Export Daftar File",
    navLogicMapper: "04 Mapping by Logic",
    themeLight: "Mode Terang",
    themeDark: "Mode Gelap",
    langLabel: "Bahasa",
    btnCheckUpdate: "Cek Update",
    btnCheckingUpdate: "Mengecek...",
    btnOpenFolder: "Buka Folder",
    btnClearLog: "Bersihkan Log",
    btnSave: "Simpan",
    btnCancel: "Batal",
    btnBrowse: "Pilih...",
    btnPickFile: "File",
    btnPickFolder: "Folder",
    stateIdle: "Siap digunakan.",
    stateRunning: "Sedang memproses...",
    stateDone: "Selesai.",
    stateError: "Terjadi kesalahan.",
    logTitle: "Log Proses & Progres",
    yes: "Ya",
    no: "Tidak",
    dropHintFile: "Seret file atau klik Pilih...",
    dropHintFolder: "Seret folder atau klik Pilih...",
    dropHintPdfAny: "Seret 1 file .pdf atau 1 folder PDF ke sini",

    pdfTitle: "PDF Split & Tanda Tangan Otomatis",
    pdfDesc: "Pecah PDF lewat Excel lalu tempel TTD otomatis, atau aktifkan Hanya TTD untuk menandatangani 1 file maupun seluruh folder PDF.",
    lblPdfSourceAny: "Sumber PDF",
    phPdfSourceAny: "Pilih 1 file .pdf atau 1 folder berisi file .pdf",
    lblExcelSplit: "Excel Mapping",
    lblOutputDir: "Folder Output",
    lblSigDir: "Folder Gambar TTD",
    chkSignOnly: "Hanya TTD (nonaktifkan Split PDF)",
    chkSignOnlyHint: "Excel Mapping dinonaktifkan; hasil disimpan ke Folder Output\\Signed.",
    btnPreviewSign: "Preview Posisi TTD",
    btnRunSplitSign: "Jalankan Split + TTD",
    btnRunSignOnly: "Jalankan TTD Saja",
    rulesAccordionTitle: "Aturan Tanda Tangan",
    btnAddRule: "Tambah Aturan",
    btnSaveRules: "Simpan Aturan",
    btnLoadRules: "Muat Aturan",
    btnResetRules: "Reset Default",
    colEnabled: "Aktif",
    colBase: "Basis",
    colAnchor: "Teks Jangkar / Posisi",
    colImage: "File TTD",
    colPage: "Hal.",
    colActions: "Aksi",
    valText: "Teks",
    valCoord: "Koordinat",
    valPageAll: "Semua",
    valPageFirst: "Pertama",
    valPageLast: "Terakhir",
    rulesEmpty: "Belum ada aturan tanda tangan.",
    pdfBadgeFiles: "{count} file PDF terdeteksi",
    pdfDoneSplit: "Split + TTD selesai ({count} file) -> {signed_dir}",
    pdfDoneSignOnly: "Hanya TTD selesai ({count} file) -> {signed_dir}",

    previewModalTitle: "Preview & Atur Koordinat TTD",
    previewHint: "Seret kotak TTD untuk menggeser, seret sudut kanan-bawah untuk ubah ukuran, atau klik dua kali di halaman PDF.",
    previewPage: "Halaman",
    previewZoom: "Zoom",
    previewRulesList: "Daftar Aturan",
    previewSelectedRule: "Koordinat Terpilih",
    previewBtnApply: "Terapkan ke Aturan",
    previewNoImage: "(tanpa gambar)",
    previewStatusMatched: "Jangkar ditemukan",
    previewStatusUnmatched: "Jangkar tidak ditemukan",
    previewStatusCoord: "Mode koordinat absolut",
    previewStatusDisabled: "Nonaktif",
    previewStatusSkip: "Lewati halaman ini",
    previewPlacementMode: "Mode Penempatan",
    previewWidth: "Lebar",
    previewHeight: "Tinggi",

    ruleEditTitle: "Aturan Tanda Tangan",
    ruleEnabledLabel: "Aktifkan aturan ini",
    ruleAnchorLabel: "Teks Jangkar",
    ruleImageLabel: "File Gambar TTD",
    ruleTargetPage: "Target Halaman",
    ruleHelp: "Halaman: all, first, last, atau angka halaman (mis. 1, 2).",

    moverTitle: "Pindah File & Folder Massal via Excel",
    moverDesc: "Baca mapping.xlsx (Kolom A: file/folder, Kolom B: tujuan, Kolom C: jenis file/folder) langsung tanpa Microsoft Excel.",
    lblRootFolder: "Folder Root",
    lblMappingExcel: "File Mapping (.xlsx)",
    btnAutoFind: "Cari mapping.xlsx",
    btnDownloadMockup: "Download Mockup",
    btnLoadPreview: "Muat Preview",
    btnRunMove: "Pindahkan Item",
    moverAccordionPreview: "Preview Mapping & Log Proses",
    moverEmpty: "Pilih Folder Root dan mapping.xlsx lalu klik Muat Preview.",
    moverStatTotal: "Total Baris",
    moverStatMoved: "Dipindahkan",
    moverStatMissing: "Tidak Ditemukan",
    moverStatError: "Kesalahan",
    moverColRow: "Baris",
    moverColItem: "Nama File / Folder",
    moverColType: "Jenis",
    moverColDest: "Folder Tujuan",
    moverColStatus: "Status",
    moverTypeFile: "File",
    moverTypeFolder: "Folder",
    moverStReady: "Siap dipindah",
    moverStMissing: "Tidak ditemukan",
    moverStMoved: "Berhasil",
    moverStError: "Gagal",

    exportTitle: "Export Daftar Folder & File",
    exportDesc: "Hasilkan daftar teks UTF-8 (folderlist.txt, filelist.txt, folder_file_list.txt) dari satu folder target.",
    lblScanFolder: "Folder Target",
    exportOptionsTitle: "Pilih Output yang Dihasilkan",
    optFolderList: "folderlist.txt (Daftar semua subfolder)",
    optFileList: "filelist.txt (Daftar .pdf, .xls, .xlsx di root)",
    optFolderFileList: "folder_file_list.txt (Subfolder beserta isinya)",
    btnPreviewExport: "Preview Isi",
    btnRunExport: "Export File .txt",
    exportAccordionPreview: "Preview Hasil Teks",
    exportEmptyPreview: "Klik Preview Isi atau Export File .txt untuk melihat hasil.",
    exportEmptyContent: "(kosong)",
    exportCopyBtn: "Salin Teks",
    exportCopied: "Tersalin",

    logicTitle: "Mapping File Otomatis by Logic (Tanpa Excel)",
    logicDesc: "Buat folder invoice otomatis dari file bulanan via Tabel Alias + Regex dan salin file master dari banyak jalur sumber.",
    logicLblWorkMode: "Mode Kerja",
    logicWmodeCreate: "Buat Folder dari File Mentah + Sisipkan Master",
    logicWmodeExisting: "Scan Subfolder yang Sudah Ada + Sisipkan Master",
    logicLblRoot: "Folder Utama (Root)",
    logicLblMonth: "Bulan ({BULAN})",
    logicLblTemplate: "Template Folder",
    logicLblFallbackRegex: "Regex Cadangan",
    logicLblIgnoreKeys: "Abaikan Kode",
    logicLblRegex: "Patokan Regex",
    logicLblScanMode: "Sumber Patokan",
    logicScanFolder: "Nama Folder Tujuan",
    logicScanFiles: "Nama File di Folder",
    logicScanBoth: "Folder lalu File",
    logicBtnPreview: "Preview Mapping",
    logicBtnRun: "Jalankan Mapping",
    logicAccordionConfig: "Jalur Folder Sumber & Tabel Alias",
    logicAccordionOutput: "Preview Hasil & Log Proses",
    logicTabSources: "Jalur Sumber (1, 2, 3+)",
    logicTabAliases: "Tabel Alias Kode -> PT",
    logicBtnAddSource: "Tambah Sumber",
    logicBtnAddAlias: "Tambah Alias",
    logicBtnBulkUpload: "Bulk Upload Excel",
    logicColSourceName: "Nama Sumber",
    logicColSourceDir: "Jalur Folder Sumber",
    logicColMatchMode: "Mode",
    logicColPattern: "Pola ({KEY})",
    logicColConflict: "Jika Ada",
    logicColMatchCode: "Kode di Nama File",
    logicColPtName: "Nama PT ({PT})",
    logicActCopy: "Salin (Copy)",
    logicActMove: "Pindah (Move)",
    logicModeToken: "Token Utuh",
    logicModeContains: "Mengandung",
    logicModeRegex: "Regex",
    logicConfSkip: "Lewati",
    logicConfOverwrite: "Timpa",
    logicStatFolders: "Item Dipindai",
    logicStatReady: "Siap / Berhasil",
    logicStatSkip: "Dilewati",
    logicStatMiss: "Tidak Cocok / Error",
    logicPcolFolder: "Folder Tujuan",
    logicPcolKey: "Kode ({KEY})",
    logicPcolRule: "Aturan",
    logicPcolFile: "File Ditemukan",
    logicPcolAction: "Aksi",
    logicPcolStatus: "Status",
    logicEmptyPreview: "Pilih Folder Utama lalu klik Preview Mapping untuk melihat hasil.",
    logicEmptySources: "Belum ada jalur folder sumber.",
    logicEmptyAliases: "Belum ada aturan alias.",
    logicDlgSourceTitle: "Aturan Jalur Sumber",
    logicDlgAliasTitle: "Aturan Alias Kode -> PT",
    logicDlgSubfolders: "Cari sampai ke dalam subfolder sumber",
    logicDlgHelpSource: "Kosongkan Pola File agar otomatis mencocokkan {KEY} (mis. AMI -> AMI框架协议.pdf).",
    logicDlgHelpAlias: "Contoh: RIM-IWIP -> RIM, LTL-IWIP -> LTL, PJI-MXZ-26001 -> TEK.",
    logicBulkDone: "Bulk upload selesai: +{added} baru, ~{updated} diperbarui, {skipped} dilewati (total {total}).",

    updateTitle: "Pembaruan Tersedia",
    updateCurrent: "Versi saat ini",
    updateLatest: "Versi terbaru",
    updateNotes: "Catatan Rilis",
    updateNotesEmpty: "Tidak ada catatan rilis tambahan.",
    updateBtnLater: "Nanti",
    updateBtnOpenPage: "Buka Halaman Rilis",
    updateBtnNow: "Update Sekarang",
    updateUpToDate: "Aplikasi sudah menggunakan versi terbaru (v{version}).",
    updateNoRelease: "Belum ada rilis yang dipublikasikan di GitHub.",
  },
  zh: {
    appTitle: "PDF整理工具",
    appSubtitle: "PDF 拆分签名、批量移动文件与目录清单工具",
    navSection: "功能模块",
    navPdfSign: "01 PDF 拆分与签名",
    navFileMover: "02 Excel 批量移动",
    navListExport: "03 目录文件清单",
    navLogicMapper: "04 逻辑映射归档",
    themeLight: "浅色模式",
    themeDark: "深色模式",
    langLabel: "语言",
    btnCheckUpdate: "检查更新",
    btnCheckingUpdate: "检查中...",
    btnOpenFolder: "打开文件夹",
    btnClearLog: "清空日志",
    btnSave: "保存",
    btnCancel: "取消",
    btnBrowse: "选择...",
    btnPickFile: "文件",
    btnPickFolder: "文件夹",
    stateIdle: "就绪。",
    stateRunning: "正在处理...",
    stateDone: "已完成。",
    stateError: "发生错误。",
    logTitle: "运行日志与进度",
    yes: "是",
    no: "否",
    dropHintFile: "拖放文件或点击选择...",
    dropHintFolder: "拖放文件夹或点击选择...",
    dropHintPdfAny: "拖放 1 个 .pdf 文件或 PDF 文件夹到此处",

    pdfTitle: "PDF 拆分与自动签名",
    pdfDesc: "按 Excel 拆分后自动插入签名，或开启“仅签名”直接批量处理单个文件或整个 PDF 文件夹。",
    lblPdfSourceAny: "PDF 来源",
    phPdfSourceAny: "选择 1 个 .pdf 文件或包含 PDF 的文件夹",
    lblExcelSplit: "Excel 映射表",
    lblOutputDir: "输出文件夹",
    lblSigDir: "TTD 签名文件夹",
    chkSignOnly: "仅签名（关闭 PDF 拆分）",
    chkSignOnlyHint: "已禁用 Excel 映射表，签名结果自动保存在 输出文件夹\\Signed。",
    btnPreviewSign: "预览签名位置",
    btnRunSplitSign: "开始拆分 + 签名",
    btnRunSignOnly: "仅执行自动签名",
    rulesAccordionTitle: "签名规则表",
    btnAddRule: "添加规则",
    btnSaveRules: "保存规则",
    btnLoadRules: "加载规则",
    btnResetRules: "重置默认",
    colEnabled: "启用",
    colBase: "定位",
    colAnchor: "锚点文本 / 坐标",
    colImage: "签名图片",
    colPage: "页码",
    colActions: "操作",
    valText: "文本",
    valCoord: "坐标",
    valPageAll: "全部",
    valPageFirst: "首页",
    valPageLast: "末页",
    rulesEmpty: "暂无签名规则。",
    pdfBadgeFiles: "已识别 {count} 个 PDF 文件",
    pdfDoneSplit: "拆分与签名完成 ({count} 个文件) -> {signed_dir}",
    pdfDoneSignOnly: "自动签名完成 ({count} 个文件) -> {signed_dir}",

    previewModalTitle: "签名位置预览与坐标调整",
    previewHint: "拖动签名框可移动位置，拖动右下角可缩放尺寸，或在 PDF 页面上双击直接定位。",
    previewPage: "页码",
    previewZoom: "缩放",
    previewRulesList: "规则列表",
    previewSelectedRule: "当前选中坐标",
    previewBtnApply: "应用到规则表",
    previewNoImage: "（无图片）",
    previewStatusMatched: "已匹配锚点",
    previewStatusUnmatched: "未找到锚点",
    previewStatusCoord: "绝对坐标模式",
    previewStatusDisabled: "已禁用",
    previewStatusSkip: "此页跳过",
    previewPlacementMode: "定位方式",
    previewWidth: "宽度",
    previewHeight: "高度",

    ruleEditTitle: "签名规则",
    ruleEnabledLabel: "启用此规则",
    ruleAnchorLabel: "锚点文本",
    ruleImageLabel: "签名图片文件",
    ruleTargetPage: "目标页码",
    ruleHelp: "页码支持 all、first、last 或具体数字（如 1、2）。",

    moverTitle: "Excel 批量移动文件与文件夹",
    moverDesc: "直接读取 mapping.xlsx（A列：文件/文件夹，B列：目标文件夹，C列：类型 file/folder），无需打开 Excel。",
    lblRootFolder: "根目录",
    lblMappingExcel: "映射表 (.xlsx)",
    btnAutoFind: "自动查找 mapping.xlsx",
    btnDownloadMockup: "下载模板",
    btnLoadPreview: "加载预览",
    btnRunMove: "开始移动",
    moverAccordionPreview: "移动预览与日志",
    moverEmpty: "选择根目录与 mapping.xlsx 后点击“加载预览”。",
    moverStatTotal: "总行数",
    moverStatMoved: "已移动",
    moverStatMissing: "未找到",
    moverStatError: "错误",
    moverColRow: "行",
    moverColItem: "文件 / 文件夹名",
    moverColType: "类型",
    moverColDest: "目标文件夹",
    moverColStatus: "状态",
    moverTypeFile: "文件",
    moverTypeFolder: "文件夹",
    moverStReady: "待移动",
    moverStMissing: "不存在",
    moverStMoved: "已完成",
    moverStError: "失败",

    exportTitle: "导出目录与文件清单",
    exportDesc: "扫描目标文件夹并生成 UTF-8 编码清单（folderlist.txt、filelist.txt、folder_file_list.txt）。",
    lblScanFolder: "目标文件夹",
    exportOptionsTitle: "选择导出项目",
    optFolderList: "folderlist.txt（所有一级子文件夹）",
    optFileList: "filelist.txt（根目录 .pdf/.xls/.xlsx）",
    optFolderFileList: "folder_file_list.txt（子文件夹及内部文件）",
    btnPreviewExport: "预览内容",
    btnRunExport: "导出 .txt 文件",
    exportAccordionPreview: "输出内容预览",
    exportEmptyPreview: "点击“预览内容”或“导出 .txt 文件”查看清单。",
    exportEmptyContent: "（空）",
    exportCopyBtn: "复制内容",
    exportCopied: "已复制",

    logicTitle: "逻辑规则自动归档 (无需 Excel)",
    logicDesc: "根据代码别名表与正则自动归档月度文件，并从多个源文件夹复制框架协议、税卡等固定资料。",
    logicLblWorkMode: "工作模式",
    logicWmodeCreate: "从原始文件建文件夹 + 插入固定文件",
    logicWmodeExisting: "扫描已有子文件夹 + 插入固定文件",
    logicLblRoot: "主文件夹 (根目录)",
    logicLblMonth: "月份 ({BULAN})",
    logicLblTemplate: "文件夹模板",
    logicLblFallbackRegex: "备用正则",
    logicLblIgnoreKeys: "忽略代码",
    logicLblRegex: "基准正则",
    logicLblScanMode: "提取来源",
    logicScanFolder: "目标文件夹名",
    logicScanFiles: "文件夹内文件名",
    logicScanBoth: "先文件夹后文件",
    logicBtnPreview: "预览匹配",
    logicBtnRun: "开始执行",
    logicAccordionConfig: "源文件夹路径与代码别名表",
    logicAccordionOutput: "匹配结果与运行日志",
    logicTabSources: "源路径 (1, 2, 3+)",
    logicTabAliases: "代码 -> 公司别名表",
    logicBtnAddSource: "添加源路径",
    logicBtnAddAlias: "添加映射",
    logicBtnBulkUpload: "批量导入 Excel",
    logicColSourceName: "规则名称",
    logicColSourceDir: "源文件夹路径",
    logicColMatchMode: "模式",
    logicColPattern: "规则 ({KEY})",
    logicColConflict: "冲突",
    logicColMatchCode: "文件名特征码",
    logicColPtName: "公司简称 ({PT})",
    logicActCopy: "复制 (Copy)",
    logicActMove: "移动 (Move)",
    logicModeToken: "完整代码",
    logicModeContains: "包含",
    logicModeRegex: "正则",
    logicConfSkip: "跳过",
    logicConfOverwrite: "覆盖",
    logicStatFolders: "扫描条目",
    logicStatReady: "待处理 / 完成",
    logicStatSkip: "已跳过",
    logicStatMiss: "未匹配 / 错误",
    logicPcolFolder: "目标文件夹",
    logicPcolKey: "提取代码",
    logicPcolRule: "规则",
    logicPcolFile: "匹配文件",
    logicPcolAction: "操作",
    logicPcolStatus: "状态",
    logicEmptyPreview: "选择主文件夹后点击“预览匹配”查看归档清单。",
    logicEmptySources: "暂无源文件夹规则。",
    logicEmptyAliases: "暂无别名映射规则。",
    logicDlgSourceTitle: "编辑源文件夹规则",
    logicDlgAliasTitle: "编辑代码 -> 公司映射",
    logicDlgSubfolders: "递归搜索源文件夹内的子目录",
    logicDlgHelpSource: "留空文件规则将自动按 {KEY} 完整代码匹配（如 AMI -> AMI框架协议.pdf）。",
    logicDlgHelpAlias: "示例：RIM-IWIP -> RIM，LTL-IWIP -> LTL，PJI-MXZ-26001 -> TEK。",
    logicBulkDone: "批量导入完成：新增 {added} 条，覆盖 {updated} 条，跳过 {skipped} 行（共 {total} 条）。",

    updateTitle: "发现新版本",
    updateCurrent: "当前版本",
    updateLatest: "最新版本",
    updateNotes: "更新说明",
    updateNotesEmpty: "暂无更新说明。",
    updateBtnLater: "稍后",
    updateBtnOpenPage: "打开发布页",
    updateBtnNow: "立即更新",
    updateUpToDate: "当前已是最新版本 (v{version})。",
    updateNoRelease: "GitHub 尚未发布正式版本。",
  },
  en: {
    appTitle: "PDF整理工具",
    appSubtitle: "PDF Split & Sign, Excel Mover, and Directory List Tools",
    navSection: "WORKFLOWS",
    navPdfSign: "01 PDF Split & Sign",
    navFileMover: "02 Excel File Mover",
    navListExport: "03 List Exporter",
    navLogicMapper: "04 Mapping by Logic",
    themeLight: "Light Mode",
    themeDark: "Dark Mode",
    langLabel: "Language",
    btnCheckUpdate: "Check Updates",
    btnCheckingUpdate: "Checking...",
    btnOpenFolder: "Open Folder",
    btnClearLog: "Clear Log",
    btnSave: "Save",
    btnCancel: "Cancel",
    btnBrowse: "Browse...",
    btnPickFile: "File",
    btnPickFolder: "Folder",
    stateIdle: "Ready.",
    stateRunning: "Processing...",
    stateDone: "Completed.",
    stateError: "Error occurred.",
    logTitle: "Process Log & Progress",
    yes: "Yes",
    no: "No",
    dropHintFile: "Drop file here or click Browse...",
    dropHintFolder: "Drop folder here or click Browse...",
    dropHintPdfAny: "Drop 1 .pdf file or 1 PDF folder here",

    pdfTitle: "PDF Split & Automatic Signing",
    pdfDesc: "Split via Excel then sign, or enable Sign Only to batch-sign a single PDF or an entire PDF folder.",
    lblPdfSourceAny: "PDF Source",
    phPdfSourceAny: "Select 1 .pdf file or 1 folder containing PDFs",
    lblExcelSplit: "Mapping Excel",
    lblOutputDir: "Output Folder",
    lblSigDir: "Signature Folder",
    chkSignOnly: "Sign Only (disable PDF Split)",
    chkSignOnlyHint: "Mapping Excel disabled; signed outputs save to Output Folder\\Signed.",
    btnPreviewSign: "Preview Placement",
    btnRunSplitSign: "Run Split + Sign",
    btnRunSignOnly: "Run Sign Only",
    rulesAccordionTitle: "Signature Rules",
    btnAddRule: "Add Rule",
    btnSaveRules: "Save Rules",
    btnLoadRules: "Load Rules",
    btnResetRules: "Reset Defaults",
    colEnabled: "Enabled",
    colBase: "Mode",
    colAnchor: "Anchor / Position",
    colImage: "Signature File",
    colPage: "Page",
    colActions: "Actions",
    valText: "Text",
    valCoord: "Coord",
    valPageAll: "All",
    valPageFirst: "First",
    valPageLast: "Last",
    rulesEmpty: "No signature rules yet.",
    pdfBadgeFiles: "{count} PDF file(s) detected",
    pdfDoneSplit: "Split + Sign completed ({count} files) -> {signed_dir}",
    pdfDoneSignOnly: "Sign-only completed ({count} files) -> {signed_dir}",

    previewModalTitle: "Signature Placement Preview & Coordinates",
    previewHint: "Drag any signature box to reposition, drag the bottom-right handle to resize, or double-click on the page.",
    previewPage: "Page",
    previewZoom: "Zoom",
    previewRulesList: "Rules",
    previewSelectedRule: "Selected Coordinates",
    previewBtnApply: "Apply to Rules",
    previewNoImage: "(no image)",
    previewStatusMatched: "Anchor matched",
    previewStatusUnmatched: "Anchor not found",
    previewStatusCoord: "Absolute coordinate mode",
    previewStatusDisabled: "Disabled",
    previewStatusSkip: "Skipped on page",
    previewPlacementMode: "Placement Mode",
    previewWidth: "Width",
    previewHeight: "Height",

    ruleEditTitle: "Signature Rule",
    ruleEnabledLabel: "Enable this rule",
    ruleAnchorLabel: "Anchor Text",
    ruleImageLabel: "Signature Image",
    ruleTargetPage: "Target Page",
    ruleHelp: "Page accepts all, first, last, or a page number (e.g. 1, 2).",

    moverTitle: "Batch File & Folder Mover via Excel",
    moverDesc: "Reads mapping.xlsx (Col A: file/folder, Col B: destination, Col C: file/folder type) directly without Excel.",
    lblRootFolder: "Root Folder",
    lblMappingExcel: "Mapping File (.xlsx)",
    btnAutoFind: "Find mapping.xlsx",
    btnDownloadMockup: "Download Mockup",
    btnLoadPreview: "Load Preview",
    btnRunMove: "Move Items",
    moverAccordionPreview: "Mapping Preview & Process Log",
    moverEmpty: "Select a Root Folder and mapping.xlsx, then click Load Preview.",
    moverStatTotal: "Total Rows",
    moverStatMoved: "Moved",
    moverStatMissing: "Not Found",
    moverStatError: "Errors",
    moverColRow: "Row",
    moverColItem: "File / Folder Name",
    moverColType: "Type",
    moverColDest: "Destination Folder",
    moverColStatus: "Status",
    moverTypeFile: "File",
    moverTypeFolder: "Folder",
    moverStReady: "Ready",
    moverStMissing: "Missing",
    moverStMoved: "Moved",
    moverStError: "Error",

    exportTitle: "Folder & File List Exporter",
    exportDesc: "Generate UTF-8 directory lists (folderlist.txt, filelist.txt, folder_file_list.txt) from one target folder.",
    lblScanFolder: "Target Folder",
    exportOptionsTitle: "Select Outputs",
    optFolderList: "folderlist.txt (Subfolder names)",
    optFileList: "filelist.txt (.pdf, .xls, .xlsx in root)",
    optFolderFileList: "folder_file_list.txt (Subfolders and files)",
    btnPreviewExport: "Preview Output",
    btnRunExport: "Export .txt Files",
    exportAccordionPreview: "Text Output Preview",
    exportEmptyPreview: "Click Preview Output or Export .txt Files to inspect results.",
    exportEmptyContent: "(empty)",
    exportCopyBtn: "Copy Text",
    exportCopied: "Copied",

    logicTitle: "Automatic Mapping by Logic (No Excel)",
    logicDesc: "Build invoice folders automatically from raw monthly files via Alias Table + Regex and copy master docs.",
    logicLblWorkMode: "Work Mode",
    logicWmodeCreate: "Create Folders from Raw Files + Inject Masters",
    logicWmodeExisting: "Scan Existing Subfolders + Inject Masters",
    logicLblRoot: "Main Root Folder",
    logicLblMonth: "Month ({BULAN})",
    logicLblTemplate: "Folder Template",
    logicLblFallbackRegex: "Fallback Regex",
    logicLblIgnoreKeys: "Ignore Codes",
    logicLblRegex: "Reference Regex",
    logicLblScanMode: "Extract From",
    logicScanFolder: "Target Folder Name",
    logicScanFiles: "Files Inside Folder",
    logicScanBoth: "Folder then Files",
    logicBtnPreview: "Preview Matches",
    logicBtnRun: "Run Mapping",
    logicAccordionConfig: "Source Folder Paths & Alias Table",
    logicAccordionOutput: "Match Preview & Process Log",
    logicTabSources: "Sources (1, 2, 3+)",
    logicTabAliases: "Code -> PT Alias Table",
    logicBtnAddSource: "Add Source",
    logicBtnAddAlias: "Add Alias",
    logicBtnBulkUpload: "Bulk Upload Excel",
    logicColSourceName: "Rule Name",
    logicColSourceDir: "Source Folder Path",
    logicColMatchMode: "Mode",
    logicColPattern: "Pattern ({KEY})",
    logicColConflict: "Conflict",
    logicColMatchCode: "Filename Code",
    logicColPtName: "Company ({PT})",
    logicActCopy: "Copy",
    logicActMove: "Move",
    logicModeToken: "Whole Token",
    logicModeContains: "Contains",
    logicModeRegex: "Regex",
    logicConfSkip: "Skip",
    logicConfOverwrite: "Overwrite",
    logicStatFolders: "Scanned Items",
    logicStatReady: "Ready / Done",
    logicStatSkip: "Skipped",
    logicStatMiss: "Unmatched / Error",
    logicPcolFolder: "Target Folder",
    logicPcolKey: "Key ({KEY})",
    logicPcolRule: "Rule",
    logicPcolFile: "Matched File",
    logicPcolAction: "Action",
    logicPcolStatus: "Status",
    logicEmptyPreview: "Select Main Root Folder and click Preview Matches.",
    logicEmptySources: "No source folder rules yet.",
    logicEmptyAliases: "No alias entries yet.",
    logicDlgSourceTitle: "Source Folder Rule",
    logicDlgAliasTitle: "Code -> Company Alias",
    logicDlgSubfolders: "Search recursively inside source subfolders",
    logicDlgHelpSource: "Leave Pattern empty to match {KEY} automatically (e.g. AMI -> AMI框架协议.pdf).",
    logicDlgHelpAlias: "Examples: RIM-IWIP -> RIM, LTL-IWIP -> LTL, PJI-MXZ-26001 -> TEK.",
    logicBulkDone: "Bulk upload complete: +{added} added, ~{updated} rewritten, {skipped} skipped (total {total}).",

    updateTitle: "Update Available",
    updateCurrent: "Current version",
    updateLatest: "Latest version",
    updateNotes: "Release Notes",
    updateNotesEmpty: "No additional release notes.",
    updateBtnLater: "Later",
    updateBtnOpenPage: "Open Release Page",
    updateBtnNow: "Update Now",
    updateUpToDate: "You are already on the latest version (v{version}).",
    updateNoRelease: "No release has been published on GitHub yet.",
  },
};

export function fmt(template: string, vars: Record<string, string | number>): string {
  let out = template;
  for (const [k, v] of Object.entries(vars)) {
    out = out.split(`{${k}}`).join(String(v));
  }
  return out;
}
