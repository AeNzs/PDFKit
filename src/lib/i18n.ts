import type { LanguageCode } from "../types/app";

export interface UiDictionary {
  appTitle: string;
  navSection: string;
  navHome: string;
  navGroupPdf: string;
  navGroupOrganizer: string;
  navGroupUtilities: string;
  navPdfSign: string;
  navExcelPdf: string;
  navFileMover: string;
  navAuditTool: string;
  navOtherTool: string;
  navLogicMapper: string;
  navFolderMerger: string;
  navContractExtract: string;
  tabCloseAll: string;
  homeTitle: string;
  homeSubtitle: string;
  homeOpenBadge: string;
  homePinnedTitle: string;
  homeRecentTitle: string;
  homeRecentEmpty: string;
  homePinTool: string;
  homeUnpinTool: string;
  homeAllToolsTitle: string;
  homeQuickTheme: string;
  homeQuickAi: string;

  // Reusable Paste Table
  tblPasteBtn: string;
  tblAddRow: string;
  tblClearAll: string;
  tblImportExcel: string;
  tblFullscreen: string;
  tblExitFullscreen: string;
  tblRowsCount: string;
  tblEmptyHint: string;
  tblHeaderDetected: string;
  tblDropHeaderRow: string;
  tblColRowNum: string;
  tblPasteHintShort: string;
  themeLight: string;
  themeDark: string;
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
  dropHintFolder: string;

  // Module 01
  pdfTitle: string;
  pdfDesc: string;
  lblPdfSourceAny: string;
  phPdfSourceAny: string;
  lblExcelSplit: string;
  lblOutputDir: string;
  chkSignOnly: string;
  chkSignOnlyHint: string;
  btnPreviewSign: string;
  btnRunSplitSign: string;
  btnRunSignOnly: string;
  rulesAccordionTitle: string;
  sigTabRules: string;
  sigTabLibrary: string;
  sigBtnUpload: string;
  sigLibraryEmpty: string;
  sigSelectPlaceholder: string;
  sigBtnUploadInline: string;
  sigStoredHint: string;
  sigMissingBadge: string;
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
  rulesEmpty: string;
  pdfBadgeFiles: string;
  pdfDoneSplit: string;
  pdfDoneSignOnly: string;
  pdfMappingTitle: string;
  pdfColKeyword: string;
  pdfColFilename: string;
  pdfMappingEmpty: string;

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
  moverTypeAuto: string;
  moverMappingTitle: string;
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
  exportAccordionPreview: string;
  exportEmptyPreview: string;
  exportEmptyContent: string;
  exportCopyBtn: string;
  exportCopied: string;

  // Module 03: Bulk Rename
  renameTitle: string;
  renameDesc: string;
  renameLblFolder: string;
  renameChkSubfolders: string;
  renameChkSubfoldersHint: string;
  renameChkKeepExt: string;
  renameChkKeepExtHint: string;
  renameTargetLbl: string;
  renameTargetFiles: string;
  renameTargetFolders: string;
  renameTargetBoth: string;
  renameColType: string;
  renameTypeFile: string;
  renameTypeFolder: string;
  renameMappingTitle: string;
  renameColOld: string;
  renameColNew: string;
  renameColSubfolder: string;
  renameColResolvedNew: string;
  renameBtnPreview: string;
  renameBtnRun: string;
  renameBtnUndo: string;
  renameAccordionPreview: string;
  renameEmpty: string;
  renameStatTotal: string;
  renameStatReady: string;
  renameStatMissing: string;
  renameStatConflict: string;
  renameStReady: string;
  renameStRenamed: string;
  renameStMissing: string;
  renameStSame: string;
  renameStConflict: string;
  renameStDuplicate: string;
  renameStInvalid: string;
  renameStError: string;
  renameDoneSummary: string;
  renameUndoDone: string;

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
  logicSearchAliasPh: string;
  logicFilterAll: string;
  logicFilterActive: string;
  logicFilterInactive: string;
  logicSortDefault: string;
  logicSortCodeAsc: string;
  logicSortCodeDesc: string;
  logicSortPtAsc: string;
  logicSortPtDesc: string;
  logicShowingCount: string;
  logicNoAliasMatch: string;
  logicStReady: string;
  logicStDone: string;
  logicStSkip: string;
  logicStOverwrite: string;
  logicStNoKey: string;
  logicStNoSourceDir: string;
  logicStNotFound: string;
  logicStError: string;

  // Folder Merger
  mergeTitle: string;
  mergeDesc: string;
  mergeSourcesLabel: string;
  mergeBtnAddFolders: string;
  mergeBtnAddSubfolders: string;
  mergeBtnScan: string;
  mergeBtnClearSources: string;
  mergeSourcesEmpty: string;
  mergeSourcesQuickAddPh: string;
  mergeBtnQuickAdd: string;
  mergeLblDestDir: string;
  mergeLblAction: string;
  mergeActCopy: string;
  mergeActMove: string;
  mergeLblConflict: string;
  mergeConfRename: string;
  mergeConfSkip: string;
  mergeConfOverwrite: string;
  mergeChkSubfolders: string;
  mergeChkSubfoldersHint: string;
  mergeFilterTitle: string;
  mergeFilterEmpty: string;
  mergeFilterSelectAll: string;
  mergeFilterClearAll: string;
  mergeFilterNoExt: string;
  mergeFilterSelectedCount: string;
  mergeBtnPreview: string;
  mergeBtnRun: string;
  mergeAccordionPreview: string;
  mergeEmptyPreview: string;
  mergeStatTotal: string;
  mergeStatReady: string;
  mergeStatSkipped: string;
  mergeStatErrors: string;
  mergeColSource: string;
  mergeColFile: string;
  mergeColExt: string;
  mergeColDestName: string;
  mergeStReady: string;
  mergeStAutoRename: string;
  mergeStSkip: string;
  mergeStOverwrite: string;
  mergeStSame: string;
  mergeStDone: string;
  mergeStError: string;
  mergeDoneSummary: string;
  mergeFilesBadge: string;
  mergeMissingFolder: string;

  // Excel to PDF
  epTitle: string;
  epDesc: string;
  epLblSource: string;
  epPhSource: string;
  epBadgeFiles: string;
  epLblOutputDir: string;
  epLblPaper: string;
  epOptGroupStandard: string;
  epOptGroupCustom: string;
  epBtnAddLayout: string;
  epBtnEditLayout: string;
  epBtnDelLayout: string;
  epLblOrientation: string;
  epPortrait: string;
  epLandscape: string;
  epLblScaling: string;
  epFitCols: string;
  epFitPage: string;
  epFitActual: string;
  epFitCustom: string;
  epLblMargin: string;
  epMarginNormal: string;
  epMarginNarrow: string;
  epMarginWide: string;
  epMarginCustom: string;
  epMarginTop: string;
  epMarginBottom: string;
  epMarginLeft: string;
  epMarginRight: string;
  epOptCenterH: string;
  epOptCenterV: string;
  epOptGridlines: string;
  epLblSheets: string;
  epSheetAll: string;
  epSheetFirst: string;
  epSheetSelected: string;
  epBtnPreview: string;
  epBtnConvert: string;
  epPreviewTitle: string;
  epPreviewEmpty: string;
  epPreviewLoading: string;
  epZoomFit: string;
  epDoneSummary: string;
  epModalTitle: string;
  epModalName: string;
  epModalNamePh: string;
  epModalWidthMm: string;
  epModalHeightMm: string;
  epModalSwap: string;
  epModalDefaultsHint: string;

  // Contract Data Extractor
  ceTitle: string;
  ceDesc: string;
  ceSourceDirLabel: string;
  ceSourceDirPh: string;
  ceOutputFileLabel: string;
  ceOutputFilePh: string;
  ceScanSubfolders: string;
  ceAllSheets: string;
  ceFlattenNewlines: string;
  ceIgnoreYellow: string;
  ceInspectSampleBtn: string;
  cePreviewBtn: string;
  ceExportBtn: string;
  ceOpenOutputBtn: string;
  ceConfigTitle: string;
  ceColumnsTab: string;
  ceRulesTab: string;
  ceSaveConfigBtn: string;
  ceResetConfigBtn: string;
  ceAddFieldBtn: string;
  ceColActive: string;
  ceColName: string;
  ceColSource: string;
  ceColKeywords: string;
  ceColRequired: string;
  ceColActions: string;
  ceSourceTable: string;
  ceSourceDoc: string;
  ceSourceFilenameRegex: string;
  ceSourceFilename: string;
  ceHeaderDetectLabel: string;
  ceRowNumLabel: string;
  ceStopKeywordsLabel: string;
  ceExcludePrefixLabel: string;
  ceDedupEnable: string;
  ceDedupFieldLabel: string;
  ceDedupKeepLabel: string;
  ceDedupKeepLast: string;
  ceDedupKeepFirst: string;
  ceSampleResultTitle: string;
  ceSampleHeaderRow: string;
  ceSampleNotFound: string;
  ceOutputTitle: string;
  ceOutputTabData: string;
  ceOutputTabFiles: string;
  ceOutputTabLogs: string;
  ceStatFiles: string;
  ceStatSuccess: string;
  ceStatItems: string;
  ceStatDeduped: string;
  ceEmptyState: string;
  ceModalAddTitle: string;
  ceModalEditTitle: string;
  ceModalLabel: string;
  ceModalSourceType: string;
  ceModalKeywords: string;
  ceModalKeywordsHint: string;
  ceModalPattern: string;
  ceModalDefaultVal: string;
  ceModalRequired: string;
  ceModalSave: string;
  ceModalCancel: string;
  ceColFile: string;
  ceColStatus: string;
  ceColItemCount: string;
  ceColTime: string;
  ceColMessage: string;
  ceConfigSaved: string;
  ceConfigReset: string;
  ceExportDone: string;

  // Recent paths, Undo, Quick Rename, Folder Audit, Signature Preview enhancements
  recentPathsTitle: string;
  moverBtnUndo: string;
  moverUndoDone: string;
  logicBtnUndo: string;
  logicUndoDone: string;
  renameTabTable: string;
  renameTabQuick: string;
  renameFindLbl: string;
  renameReplaceLbl: string;
  renameCaseSensitive: string;
  renamePrefixLbl: string;
  renameSuffixLbl: string;
  renameCaseLbl: string;
  renameCaseNone: string;
  renameCaseUpper: string;
  renameCaseLower: string;
  renameCaseTitle: string;
  renameNumEnable: string;
  renameNumPos: string;
  renameNumPrefix: string;
  renameNumSuffix: string;
  renameNumStart: string;
  renameNumPad: string;
  renameNumSep: string;
  renameFilterExtLbl: string;
  exportTabLists: string;
  exportTabAudit: string;
  exportFormatExcel: string;
  exportFormatTxt: string;
  exportDropdownBtn: string;
  auditReqDocsLbl: string;
  auditAddDocBtn: string;
  auditScanSubfolders: string;
  auditRunBtn: string;
  auditFilterAll: string;
  auditFilterIncomplete: string;
  auditFilterComplete: string;
  auditStatTotal: string;
  auditStatComplete: string;
  auditStatIncomplete: string;
  auditStatusComplete: string;
  auditStatusIncomplete: string;
  auditColFolder: string;
  auditColStatus: string;
  auditColFiles: string;
  auditColMissing: string;
  auditEmptyHint: string;
  auditRuleNameLbl: string;
  auditRuleNamePh: string;
  auditRuleKeywordsLbl: string;
  auditRuleKeywordsPh: string;
  auditRuleExtLbl: string;
  auditRuleExtAll: string;
  auditRuleExcludeLbl: string;
  auditRuleExcludePh: string;
  auditRuleSaveBtn: string;
  auditRuleCancelBtn: string;
  auditRuleResetBtn: string;
  previewLockAspect: string;
  previewNudgeHint: string;

  // Updater modal
  updateTitle: string;
  updateCurrent: string;
  updateLatest: string;
  updateNotes: string;
  updateNotesEmpty: string;
  updateBtnLater: string;
  updateBtnOpenPage: string;
  updateBtnNow: string;
  updateReadyTitle: string;
  updateReadyDesc: string;
  updateBtnYesInstall: string;
  updateInstalling: string;
  updateDownloadingBg: string;
  updateSidebarReady: string;
  updateAutoDownloadLabel: string;
  updateAutoDownloadHint: string;
  updateUpToDate: string;
  updateNoRelease: string;

  // Global AI Model & Contract Formatting
  navAiModel: string;
  aiModalTitle: string;
  aiModalDesc: string;
  aiApiKeyLabel: string;
  aiApiKeyPh: string;
  aiApiKeyHint: string;
  aiModelLabel: string;
  aiCustomModelLabel: string;
  aiCustomModelPh: string;
  aiTestBtn: string;
  aiTesting: string;
  aiTestOk: string;
  aiSaveBtn: string;
  aiSaved: string;
  aiConfigured: string;
  aiNotConfigured: string;
  ceFormattingBtn: string;
  ceFormatAi: string;
  ceFormatOffline: string;
  ceFormatReset: string;
  ceSaveFormattedBtn: string;
  ceFormatDoneAi: string;
  ceFormatDoneOffline: string;
  ceAiKeyMissing: string;

  // Unified Settings & Accent Themes
  navSettings: string;
  settingsTitle: string;
  settingsTabAppearance: string;
  settingsTabAbout: string;
  settingsThemeMode: string;
  settingsAccentColor: string;
  settingsAccentDesc: string;
  settingsLanguage: string;
  settingsAboutDesc: string;
  settingsVersionLabel: string;
  settingsLinksLabel: string;
  accentAqua: string;
  accentRose: string;
  accentSand: string;
  accentSage: string;
  accentViolet: string;
  accentStone: string;
  settingsFontFamily: string;
  settingsFontSize: string;
  fontSystem: string;
  fontJakarta: string;
  fontCjk: string;
  fontMono: string;
  fontSizeCompact: string;
  fontSizeNormal: string;
  fontSizeLarge: string;
  aiRefreshModelsBtn: string;
  aiRefreshingModels: string;
  aiRefreshedCount: string;
  aiUsageTitle: string;
  aiUsageSummary: string;
  aiUsageNote: string;
  aiOpenQuotaBtn: string;
  aiRateLimitBadge: string;
  aiPromptLabel: string;
  aiPromptUsingDefault: string;
  aiPromptUsingCustom: string;
  aiPromptExportDefaultTitle: string;
  aiPromptImportBtn: string;
  aiPromptResetBtn: string;
  aiPromptPlaceholder: string;
  aiPromptHint: string;
  aiPromptExportedOk: string;
  aiPromptImportedOk: string;
}

export const UI_STRINGS: Record<LanguageCode, UiDictionary> = {
  id: {
    appTitle: "Waresuite",
    navSection: "MODUL KERJA",
    navHome: "Home",
    navGroupPdf: "PDF & Tanda Tangan",
    navGroupOrganizer: "Penataan File",
    navGroupUtilities: "Utilitas File",
    navPdfSign: "PDF Split & TTD",
    navExcelPdf: "Excel ke PDF",
    navFileMover: "Pindah File & Folder",
    navAuditTool: "Alat Audit & Daftar",
    navOtherTool: "Bulk Rename",
    navLogicMapper: "Mapping by Logic",
    navFolderMerger: "Gabung Folder",
    navContractExtract: "Ekstrak Data Kontrak",
    tabCloseAll: "Tutup Semua",
    homeTitle: "Pusat Alat Kerja",
    homeSubtitle: "Pilih modul dari menu dropdown di kiri atau klik kartu di bawah untuk membuka tab kerja.",
    homeOpenBadge: "Tab Aktif",
    homePinnedTitle: "Tool Favorit",
    homeRecentTitle: "Folder & File Terakhir",
    homeRecentEmpty: "Belum ada riwayat folder. Buka salah satu tool untuk mulai bekerja.",
    homePinTool: "Sematkan ke Favorit",
    homeUnpinTool: "Lepas dari Favorit",
    homeAllToolsTitle: "Semua Modul Kerja",
    homeQuickTheme: "Tema Warna",
    homeQuickAi: "AI Model",

    tblPasteBtn: "Tempel Excel",
    tblAddRow: "Tambah Baris",
    tblClearAll: "Bersihkan",
    tblImportExcel: "Impor .xlsx",
    tblFullscreen: "Layar Penuh",
    tblExitFullscreen: "Keluar Layar Penuh",
    tblRowsCount: "{count} baris",
    tblEmptyHint: "Klik sel lalu Ctrl+V (paste langsung 2 atau 3 kolom dari Excel/WPS), atau klik Tempel Excel.",
    tblHeaderDetected: "Baris pertama terlihat seperti judul kolom (header).",
    tblDropHeaderRow: "Hapus Baris 1",
    tblColRowNum: "#",
    tblPasteHintShort: "Ctrl+V langsung dari Excel",
    themeLight: "Mode Terang",
    themeDark: "Mode Gelap",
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
    dropHintFolder: "Seret folder atau klik Pilih...",

    pdfTitle: "PDF Split & Tanda Tangan Otomatis",
    pdfDesc: "Pecah PDF lewat tabel paste langsung lalu tempel TTD otomatis, atau aktifkan Hanya TTD untuk menandatangani 1 file maupun seluruh folder PDF.",
    lblPdfSourceAny: "Sumber PDF",
    phPdfSourceAny: "Pilih 1 file .pdf atau 1 folder berisi file .pdf",
    lblExcelSplit: "Excel Mapping",
    lblOutputDir: "Folder Output",
    chkSignOnly: "Hanya TTD (nonaktifkan Split PDF)",
    chkSignOnlyHint: "Tabel Split Mapping dinonaktifkan; hasil disimpan ke Folder Output\\Signed.",
    btnPreviewSign: "Preview Posisi TTD",
    btnRunSplitSign: "Jalankan Split + TTD",
    btnRunSignOnly: "Jalankan TTD Saja",
    rulesAccordionTitle: "Aturan & Galeri TTD",
    sigTabRules: "Aturan TTD",
    sigTabLibrary: "Galeri TTD Tersimpan",
    sigBtnUpload: "Upload Gambar TTD",
    sigLibraryEmpty: "Belum ada gambar TTD tersimpan di aplikasi. Klik Upload Gambar TTD untuk menyimpan PNG/JPG.",
    sigSelectPlaceholder: "-- Pilih gambar TTD tersimpan --",
    sigBtnUploadInline: "Upload Baru",
    sigStoredHint: "Gambar TTD disimpan permanen di dalam aplikasi, tidak perlu memilih folder lagi.",
    sigMissingBadge: "Belum diupload",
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
    rulesEmpty: "Belum ada aturan tanda tangan.",
    pdfBadgeFiles: "{count} file PDF terdeteksi",
    pdfDoneSplit: "Split + TTD selesai ({count} file) -> {signed_dir}",
    pdfDoneSignOnly: "Hanya TTD selesai ({count} file) -> {signed_dir}",
    pdfMappingTitle: "Tabel Mapping Split PDF (Copy-Paste dari Excel)",
    pdfColKeyword: "Kata Kunci Pencarian",
    pdfColFilename: "Nama File Hasil",
    pdfMappingEmpty: "Isi atau paste Kata Kunci dan Nama File hasil di tabel.",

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

    moverTitle: "Pindah File & Folder Massal",
    moverDesc: "Paste langsung 2 kolom (Nama Item + Folder Tujuan) atau 3 kolom dari Excel; jenis File/Folder otomatis terdeteksi di Folder Root.",
    lblRootFolder: "Folder Root",
    lblMappingExcel: "File Mapping (.xlsx)",
    btnDownloadMockup: "Download Mockup",
    btnLoadPreview: "Muat Preview",
    btnRunMove: "Pindahkan Item",
    moverAccordionPreview: "Preview Mapping & Log Proses",
    moverEmpty: "Isi atau paste daftar di tabel lalu klik Muat Preview.",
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
    moverTypeAuto: "Auto (Deteksi)",
    moverMappingTitle: "Tabel Mapping Pindah File / Folder",
    moverStReady: "Siap dipindah",
    moverStMissing: "Tidak ditemukan",
    moverStMoved: "Berhasil",
    moverStError: "Gagal",

    exportTitle: "Alat Audit & Export Daftar File",
    exportDesc: "Hasilkan daftar teks UTF-8 (folderlist.txt, filelist.txt, folder_file_list.txt) untuk pengecekan kelengkapan isi folder.",
    lblScanFolder: "Folder Target",
    exportOptionsTitle: "Pilih Output yang Dihasilkan",
    optFolderList: "folderlist.txt (Daftar semua subfolder)",
    optFileList: "filelist.txt (Daftar .pdf, .xls, .xlsx di root)",
    optFolderFileList: "folder_file_list.txt (Subfolder beserta isinya)",
    btnPreviewExport: "Preview Isi",
    exportAccordionPreview: "Preview Hasil Teks",
    exportEmptyPreview: "Klik Preview Isi atau Export File .txt untuk melihat hasil.",
    exportEmptyContent: "(kosong)",
    exportCopyBtn: "Salin Teks",
    exportCopied: "Tersalin",

    renameTitle: "Bulk Rename File & Folder",
    renameDesc: "Ubah nama banyak file sekaligus via copy-paste tabel dari Excel dengan pengecekan konflik dan dukungan subfolder.",
    renameLblFolder: "Folder Target",
    renameChkSubfolders: "Sertakan file di dalam subfolder",
    renameChkSubfoldersHint: "Cari dan ubah nama file secara rekursif hingga seluruh subfolder di dalamnya.",
    renameChkKeepExt: "Pertahankan ekstensi asli otomatis",
    renameChkKeepExtHint: "Jika Nama Baru tidak menulis ekstensi (.pdf/.xlsx), ekstensi lama dipertahankan otomatis.",
    renameTargetLbl: "Target Rename",
    renameTargetFiles: "File saja",
    renameTargetFolders: "Folder saja",
    renameTargetBoth: "File & Folder",
    renameColType: "Jenis",
    renameTypeFile: "File",
    renameTypeFolder: "Folder",
    renameMappingTitle: "Tabel Mapping Rename (Copy-Paste dari Excel)",
    renameColOld: "Nama File Lama",
    renameColNew: "Nama File Baru",
    renameColSubfolder: "Subfolder",
    renameColResolvedNew: "Nama Baru (Hasil)",
    renameBtnPreview: "Preview Rename",
    renameBtnRun: "Jalankan Rename",
    renameBtnUndo: "Undo Terakhir",
    renameAccordionPreview: "Preview Hasil Rename & Log",
    renameEmpty: "Pilih Folder Target, isi atau paste daftar nama file, lalu klik Preview Rename.",
    renameStatTotal: "Total Baris",
    renameStatReady: "Siap / Berhasil",
    renameStatMissing: "Tidak Ditemukan",
    renameStatConflict: "Konflik / Invalid",
    renameStReady: "Siap",
    renameStRenamed: "Berhasil",
    renameStMissing: "Tidak ditemukan",
    renameStSame: "Nama sama",
    renameStConflict: "File tujuan sudah ada",
    renameStDuplicate: "Target duplikat di batch",
    renameStInvalid: "Nama tidak valid",
    renameStError: "Gagal",
    renameDoneSummary: "Selesai: {renamed} diubah, {skipped} dilewati, {missing} tidak ditemukan, {conflicts} konflik, {errors} error.",
    renameUndoDone: "Undo selesai: {reverted} file dikembalikan, {errors} gagal.",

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
    logicDlgHelpSource: "Kosongkan Pola File agar otomatis mencocokkan {KEY} (mis. AMI -> AMI_Kontrak.pdf).",
    logicDlgHelpAlias: "Contoh: RIM-IWIP -> RIM, LTL-IWIP -> LTL, PJI-MXZ-26001 -> TEK.",
    logicBulkDone: "Bulk upload selesai: +{added} baru, ~{updated} diperbarui, {skipped} dilewati (total {total}).",
    logicSearchAliasPh: "Cari kode atau nama PT...",
    logicFilterAll: "Semua",
    logicFilterActive: "Aktif",
    logicFilterInactive: "Nonaktif",
    logicSortDefault: "Urutan Asli",
    logicSortCodeAsc: "Kode A -> Z",
    logicSortCodeDesc: "Kode Z -> A",
    logicSortPtAsc: "Nama PT A -> Z",
    logicSortPtDesc: "Nama PT Z -> A",
    logicShowingCount: "Menampilkan {shown} / {total}",
    logicNoAliasMatch: "Tidak ada alias yang cocok dengan filter.",
    logicStReady: "Siap",
    logicStDone: "Selesai",
    logicStSkip: "Lewati (sudah ada)",
    logicStOverwrite: "Timpa (sudah ada)",
    logicStNoKey: "Kode tidak cocok",
    logicStNoSourceDir: "Folder sumber tidak ditemukan",
    logicStNotFound: "File tidak ditemukan",
    logicStError: "Gagal",

    mergeTitle: "Gabung Banyak Folder Jadi Satu",
    mergeDesc: "Pilih beberapa folder sumber lalu saring tipe file hasil scan (mis. hanya .xlsx atau .pdf) sebelum digabung ke 1 folder tujuan.",
    mergeSourcesLabel: "Daftar Folder Sumber",
    mergeBtnAddFolders: "Tambah Folder",
    mergeBtnAddSubfolders: "Ambil Subfolder",
    mergeBtnScan: "Scan Ulang",
    mergeBtnClearSources: "Bersihkan",
    mergeSourcesEmpty: "Belum ada folder sumber. Klik Tambah Folder, Ambil Subfolder, atau seret folder ke sini.",
    mergeSourcesQuickAddPh: "Tempel path folder lalu tekan Enter...",
    mergeBtnQuickAdd: "Tambah",
    mergeLblDestDir: "Folder Tujuan Gabungan",
    mergeLblAction: "Mode Gabung",
    mergeActCopy: "Salin (Copy)",
    mergeActMove: "Pindah (Move)",
    mergeLblConflict: "Jika Nama Sama",
    mergeConfRename: "Rename Otomatis (_2, _3)",
    mergeConfSkip: "Lewati File",
    mergeConfOverwrite: "Timpa File",
    mergeChkSubfolders: "Sertakan isi subfolder di tiap folder sumber",
    mergeChkSubfoldersHint: "Scan rekursif ke semua subfolder di dalam folder sumber yang dipilih.",
    mergeFilterTitle: "Filter Tipe File Hasil Scan",
    mergeFilterEmpty: "Tambahkan folder sumber agar daftar tipe file (.pdf, .xlsx, .txt, dll.) muncul di sini.",
    mergeFilterSelectAll: "Pilih Semua",
    mergeFilterClearAll: "Hapus Pilihan",
    mergeFilterNoExt: "(tanpa ekstensi)",
    mergeFilterSelectedCount: "{selected} / {total} file dipilih",
    mergeBtnPreview: "Preview Gabung",
    mergeBtnRun: "Gabungkan File",
    mergeAccordionPreview: "Preview File & Log Penggabungan",
    mergeEmptyPreview: "Pilih folder sumber, centang tipe file yang diinginkan, isi Folder Tujuan, lalu klik Preview Gabung.",
    mergeStatTotal: "Total Dipilih",
    mergeStatReady: "Siap / Selesai",
    mergeStatSkipped: "Auto-Rename / Lewati",
    mergeStatErrors: "Gagal",
    mergeColSource: "Folder Sumber",
    mergeColFile: "File Asal",
    mergeColExt: "Tipe",
    mergeColDestName: "Nama di Tujuan",
    mergeStReady: "Siap",
    mergeStAutoRename: "Auto-Rename",
    mergeStSkip: "Lewati (sudah ada)",
    mergeStOverwrite: "Timpa",
    mergeStSame: "Lokasi sama",
    mergeStDone: "Selesai",
    mergeStError: "Gagal",
    mergeDoneSummary: "Selesai: {processed} file digabung, {skipped} dilewati, {errors} gagal.",
    mergeFilesBadge: "{count} file",
    mergeMissingFolder: "tidak ditemukan",

    epTitle: "Excel ke PDF (Print Preview & Layout Custom)",
    epDesc: "Konversi 1 file atau seluruh folder Excel ke PDF seperti Print to PDF, lengkap dengan pilihan kertas, layout custom, dan Live Preview.",
    epLblSource: "Sumber Excel",
    epPhSource: "Pilih 1 file .xlsx/.xls atau 1 folder berisi Excel",
    epBadgeFiles: "{count} file Excel",
    epLblOutputDir: "Folder Output PDF",
    epLblPaper: "Ukuran Kertas / Layout",
    epOptGroupStandard: "Ukuran Standar",
    epOptGroupCustom: "Layout Custom Tersimpan",
    epBtnAddLayout: "+ Custom",
    epBtnEditLayout: "Edit Layout",
    epBtnDelLayout: "Hapus Layout",
    epLblOrientation: "Orientasi",
    epPortrait: "Portrait",
    epLandscape: "Landscape",
    epLblScaling: "Skala Cetak",
    epFitCols: "Pas Semua Kolom (1 Halaman Lebar)",
    epFitPage: "Pas 1 Halaman Utuh",
    epFitActual: "Ukuran Asli (100%)",
    epFitCustom: "Skala Custom (%)",
    epLblMargin: "Margin",
    epMarginNormal: "Normal",
    epMarginNarrow: "Sempit (Narrow)",
    epMarginWide: "Lebar (Wide)",
    epMarginCustom: "Margin Custom (mm)",
    epMarginTop: "Atas (mm)",
    epMarginBottom: "Bawah (mm)",
    epMarginLeft: "Kiri (mm)",
    epMarginRight: "Kanan (mm)",
    epOptCenterH: "Tengahkan Horizontal",
    epOptCenterV: "Tengahkan Vertikal",
    epOptGridlines: "Tampilkan Garis Grid",
    epLblSheets: "Pilihan Sheet",
    epSheetAll: "Semua Sheet",
    epSheetFirst: "Sheet Pertama",
    epSheetSelected: "Pilih Sheet",
    epBtnPreview: "Preview Cetak",
    epBtnConvert: "Convert ke PDF",
    epPreviewTitle: "Preview Cetak PDF",
    epPreviewEmpty: "Pilih file Excel lalu klik Preview Cetak untuk melihat tampilan halaman sebelum ekspor.",
    epPreviewLoading: "Merender preview halaman...",
    epZoomFit: "Pas Layar",
    epDoneSummary: "Selesai: {count} file PDF dibuat -> {output_dir}",
    epModalTitle: "Layout Kertas Custom",
    epModalName: "Nama Layout",
    epModalNamePh: "mis. Nota Warehouse 20x14cm",
    epModalWidthMm: "Lebar (mm)",
    epModalHeightMm: "Tinggi (mm)",
    epModalSwap: "Tukar L/T",
    epModalDefaultsHint: "Saat layout ini dipilih, orientasi, margin, skala, dan gridlines di bawah otomatis ikut diterapkan.",

    ceTitle: "Ekstrak Data Kontrak Excel",
    ceDesc: "Ekstrak item barang dan metadata dari kumpulan file kontrak / PO (.xlsx) dengan aturan kolom dan filter yang dapat dikustomisasi.",
    ceSourceDirLabel: "Folder File Kontrak (.xlsx)",
    ceSourceDirPh: "Seret folder berisi file kontrak atau klik Pilih...",
    ceOutputFileLabel: "Nama / Jalur File Output (.xlsx)",
    ceOutputFilePh: "Default: Hasil_Rekap_Kontrak.xlsx di folder sumber",
    ceScanSubfolders: "Scan Subfolder",
    ceAllSheets: "Semua Sheet",
    ceFlattenNewlines: "Rapikan Baris Baru",
    ceIgnoreYellow: "Abaikan Baris Kuning",
    ceInspectSampleBtn: "Cek Struktur Sampel",
    cePreviewBtn: "Preview Ekstrak",
    ceExportBtn: "Ekstrak & Simpan Excel",
    ceOpenOutputBtn: "Buka Output",
    ceConfigTitle: "Konfigurasi Kolom & Aturan Ekstrak",
    ceColumnsTab: "Kolom Output",
    ceRulesTab: "Aturan Tabel & Duplikat",
    ceSaveConfigBtn: "Simpan Aturan",
    ceResetConfigBtn: "Reset Default",
    ceAddFieldBtn: "+ Tambah Kolom",
    ceColActive: "Aktif",
    ceColName: "Nama Kolom Output",
    ceColSource: "Sumber Data",
    ceColKeywords: "Kata Kunci / Regex",
    ceColRequired: "Wajib",
    ceColActions: "Aksi",
    ceSourceTable: "Kolom Tabel",
    ceSourceDoc: "Info Dokumen",
    ceSourceFilenameRegex: "Regex Nama File",
    ceSourceFilename: "Nama File",
    ceHeaderDetectLabel: "Kata Kunci Deteksi Baris Header (pisahkan koma)",
    ceRowNumLabel: "Kata Kunci Kolom Nomor Urut (pisahkan koma)",
    ceStopKeywordsLabel: "Kata Kunci Berhenti Tabel (pisahkan koma)",
    ceExcludePrefixLabel: "Abaikan File Berawalan (pisahkan koma)",
    ceDedupEnable: "Hapus Duplikat Otomatis",
    ceDedupFieldLabel: "Kolom Acuan Duplikat",
    ceDedupKeepLabel: "Simpan Baris",
    ceDedupKeepLast: "Terbaru (Last)",
    ceDedupKeepFirst: "Pertama (First)",
    ceSampleResultTitle: "Hasil Inspeksi Sampel",
    ceSampleHeaderRow: "Header ditemukan di baris",
    ceSampleNotFound: "Baris header belum terdeteksi dengan kata kunci saat ini.",
    ceOutputTitle: "Hasil Ekstrak & Log Status",
    ceOutputTabData: "Tabel Data",
    ceOutputTabFiles: "Log File",
    ceOutputTabLogs: "Log Proses",
    ceStatFiles: "File Dipindai",
    ceStatSuccess: "Sukses",
    ceStatItems: "Baris Item",
    ceStatDeduped: "Duplikat Dihapus",
    ceEmptyState: "Pilih folder kontrak lalu klik Preview Ekstrak atau Ekstrak & Simpan Excel.",
    ceModalAddTitle: "Tambah Kolom Ekstrak Baru",
    ceModalEditTitle: "Edit Kolom Ekstrak",
    ceModalLabel: "Nama Kolom Output",
    ceModalSourceType: "Tipe Sumber Data",
    ceModalKeywords: "Daftar Kata Kunci Pencocokan (pisahkan koma)",
    ceModalKeywordsHint: "Contoh: Nomor Kontrak, PO Number (cocok jika salah satu kata kunci muncul)",
    ceModalPattern: "Pola Regex (opsional, gunakan grup kurung)",
    ceModalDefaultVal: "Nilai Bawaan jika Tidak Ditemukan",
    ceModalRequired: "Kolom Wajib (error jika tidak ditemukan di header tabel)",
    ceModalSave: "Simpan Kolom",
    ceModalCancel: "Batal",
    ceColFile: "Nama File",
    ceColStatus: "Status",
    ceColItemCount: "Jumlah Item",
    ceColTime: "Waktu",
    ceColMessage: "Keterangan",
    ceConfigSaved: "Konfigurasi ekstraktor berhasil disimpan.",
    ceConfigReset: "Konfigurasi dikembalikan ke pengaturan default.",
    ceExportDone: "Ekstrak selesai dan Excel berhasil disimpan.",

    recentPathsTitle: "Riwayat Jalur",
    moverBtnUndo: "Batalkan Pindah",
    moverUndoDone: "Undo selesai. Dikembalikan: {reverted}, Error: {errors}",
    logicBtnUndo: "Batalkan Aksi",
    logicUndoDone: "Undo selesai. Dikembalikan: {reverted}, Error: {errors}",
    renameTabTable: "Tabel Copas",
    renameTabQuick: "Mode Cepat",
    renameFindLbl: "Cari Teks",
    renameReplaceLbl: "Ganti Dengan",
    renameCaseSensitive: "Cocokkan Huruf Besar/Kecil",
    renamePrefixLbl: "Tambah Awalan (Prefix)",
    renameSuffixLbl: "Tambah Akhiran (Suffix)",
    renameCaseLbl: "Ubah Huruf",
    renameCaseNone: "Tidak Diubah",
    renameCaseUpper: "HURUF BESAR (UPPER)",
    renameCaseLower: "huruf kecil (lower)",
    renameCaseTitle: "Title Case",
    renameNumEnable: "Penomoran Berurut",
    renameNumPos: "Posisi",
    renameNumPrefix: "Di Depan (Prefix)",
    renameNumSuffix: "Di Belakang (Suffix)",
    renameNumStart: "Mulai Angka",
    renameNumPad: "Jumlah Digit",
    renameNumSep: "Pemisah",
    renameFilterExtLbl: "Filter Ekstensi (opsional, pisahkan koma)",
    exportTabLists: "Daftar File & Folder",
    exportTabAudit: "Audit Kelengkapan Folder",
    exportFormatExcel: "Export Excel (.xlsx)",
    exportFormatTxt: "Export TXT (.txt)",
    exportDropdownBtn: "Export",
    auditReqDocsLbl: "Dokumen Wajib per Folder (pakai | untuk sinonim kata kunci)",
    auditAddDocBtn: "Tambah",
    auditScanSubfolders: "Pindai Subfolder Dalam",
    auditRunBtn: "Jalankan Audit",
    auditFilterAll: "Semua",
    auditFilterIncomplete: "Kurang",
    auditFilterComplete: "Lengkap",
    auditStatTotal: "Total Folder",
    auditStatComplete: "Lengkap",
    auditStatIncomplete: "Kurang Dokumen",
    auditStatusComplete: "Lengkap",
    auditStatusIncomplete: "Kurang",
    auditColFolder: "Nama Folder",
    auditColStatus: "Status",
    auditColFiles: "Total File",
    auditColMissing: "Dokumen Kurang",
    auditEmptyHint: "Pilih folder utama lalu klik Jalankan Audit untuk mengecek kelengkapan dokumen.",
    auditRuleNameLbl: "Label Kolom",
    auditRuleNamePh: "Contoh: PO PDF",
    auditRuleKeywordsLbl: "Kata Kunci (pisahkan | atau ,)",
    auditRuleKeywordsPh: "Contoh: PO- | Lampiran",
    auditRuleExtLbl: "Filter Ekstensi (opsional)",
    auditRuleExtAll: "Semua",
    auditRuleExcludeLbl: "Kecualikan (!) (pisahkan | atau ,)",
    auditRuleExcludePh: "Contoh: Surat Jalan",
    auditRuleSaveBtn: "Simpan",
    auditRuleCancelBtn: "Batal",
    auditRuleResetBtn: "Reset Default",
    previewLockAspect: "Kunci Rasio Aspek (tahan Shift untuk ubah bebas)",
    previewNudgeHint: "Gunakan tombol panah keyboard untuk geser 1 pt (Shift + Panah = 5 pt).",

    updateTitle: "Pembaruan Tersedia",
    updateCurrent: "Versi saat ini",
    updateLatest: "Versi terbaru",
    updateNotes: "Catatan Rilis",
    updateNotesEmpty: "Tidak ada catatan rilis tambahan.",
    updateBtnLater: "Nanti",
    updateBtnOpenPage: "Buka Halaman Rilis",
    updateBtnNow: "Update Sekarang",
    updateReadyTitle: "Update {version} siap dipasang",
    updateReadyDesc: "Paket pembaruan sudah diunduh di latar belakang. Pasang & mulai ulang sekarang?",
    updateBtnYesInstall: "Ya, Install",
    updateInstalling: "Memasang pembaruan...",
    updateDownloadingBg: "Mengunduh {version} ({pct}%)...",
    updateSidebarReady: "Install {version}",
    updateAutoDownloadLabel: "Unduh update otomatis di latar belakang",
    updateAutoDownloadHint: "Paket update diunduh diam-diam; Anda tinggal klik Ya untuk memasang.",
    updateUpToDate: "Aplikasi sudah menggunakan versi terbaru (v{version}).",
    updateNoRelease: "Belum ada rilis yang dipublikasikan di GitHub.",

    navAiModel: "AI Model",
    aiModalTitle: "Pengaturan AI Model (Google AI Studio)",
    aiModalDesc: "Konfigurasi API Key Gemini dan model aktif untuk pemformatan otomatis.",
    aiApiKeyLabel: "Google AI Studio API Key",
    aiApiKeyPh: "Masukkan API key baru...",
    aiApiKeyHint: "Kunci disimpan lokal di AppData. Dapatkan gratis di",
    aiModelLabel: "Pilih Model Gemini",
    aiCustomModelLabel: "ID Model Kustom",
    aiCustomModelPh: "Contoh: gemini-4-hydrogen",
    aiTestBtn: "Tes Koneksi",
    aiTesting: "Menguji...",
    aiTestOk: "Koneksi berhasil",
    aiSaveBtn: "Simpan Pengaturan",
    aiSaved: "Pengaturan AI berhasil disimpan.",
    aiConfigured: "Tersimpan",
    aiNotConfigured: "Belum diatur",
    ceFormattingBtn: "Formatting",
    ceFormatAi: "AI Formatting",
    ceFormatOffline: "Offline Formatting",
    ceFormatReset: "Data Asli",
    ceSaveFormattedBtn: "Simpan Excel",
    ceFormatDoneAi: "AI Formatting selesai merapikan tabel 8 kolom ({model}). Klik Simpan Excel untuk menyimpan Hasil_Rekap_Bersih.xlsx.",
    ceFormatDoneOffline: "Offline Formatting selesai merapikan tabel 8 kolom. Klik Simpan Excel untuk menyimpan Hasil_Rekap_Bersih.xlsx.",
    ceAiKeyMissing: "API Key Google AI Studio belum diatur. Silakan isi di jendela AI Model terlebih dahulu.",
    navSettings: "Pengaturan",
    settingsTitle: "Pengaturan Aplikasi",
    settingsTabAppearance: "Tampilan & Bahasa",
    settingsTabAbout: "Tentang & Update",
    settingsThemeMode: "Mode Tampilan",
    settingsAccentColor: "Warna Aksen Dashboard",
    settingsAccentDesc: "Pilih palet warna utama dengan kontras terjaga untuk mode terang maupun gelap.",
    settingsLanguage: "Bahasa Antarmuka",
    settingsAboutDesc: "Utilitas desktop untuk dokumen PDF, Excel, dan penataan file harian.",
    settingsVersionLabel: "Versi Terpasang",
    settingsLinksLabel: "Tautan",
    accentAqua: "Aqua Mint",
    accentRose: "Rose Coral",
    accentSand: "Warm Amber",
    accentSage: "Emerald Sage",
    accentViolet: "Soft Lavender",
    accentStone: "Warm Charcoal",
    settingsFontFamily: "Gaya Font",
    settingsFontSize: "Ukuran Teks",
    fontSystem: "Default Sistem",
    fontJakarta: "Modern Clean",
    fontCjk: "CJK Klasik",
    fontMono: "Mono Teknis",
    fontSizeCompact: "Kompak",
    fontSizeNormal: "Normal",
    fontSizeLarge: "Besar",
    aiRefreshModelsBtn: "Refresh Model",
    aiRefreshingModels: "Memuat...",
    aiRefreshedCount: "{count} model dimuat dari API.",
    aiUsageTitle: "Pemakaian Hari Ini (Lokal)",
    aiUsageSummary: "{requests} request · {tokens} token",
    aiUsageNote: "Google AI Studio tidak menyediakan API publik untuk sisa kuota proyek. Cek sisa kuota resmi di dashboard:",
    aiOpenQuotaBtn: "Cek Sisa Kuota",
    aiRateLimitBadge: "Limit tercapai",
    aiPromptLabel: "Custom Prompt AI",
    aiPromptUsingDefault: "Default (17 Kategori)",
    aiPromptUsingCustom: "Custom Aktif",
    aiPromptExportDefaultTitle: "Export Default Prompt (.txt)",
    aiPromptImportBtn: "Import .txt",
    aiPromptResetBtn: "Reset Default",
    aiPromptPlaceholder: "Kosongkan untuk memakai default prompt (termasuk pengelompokan 17 kategori BJA-BLA)...",
    aiPromptHint: "Kosong = pakai default. Struktur output JSON tetap dijaga otomatis oleh aplikasi.",
    aiPromptExportedOk: "Default prompt diekspor ke: {path}",
    aiPromptImportedOk: "Prompt dimuat dari file .txt. Klik Simpan untuk menerapkan.",
  },
  zh: {
    appTitle: "仓套件",
    navSection: "功能模块",
    navHome: "首页",
    navGroupPdf: "PDF 工具",
    navGroupOrganizer: "文件整理",
    navGroupUtilities: "文件工具",
    navPdfSign: "PDF 拆分与签名",
    navExcelPdf: "Excel 转 PDF",
    navFileMover: "批量移动文件",
    navAuditTool: "核查工具",
    navOtherTool: "批量重命名",
    navLogicMapper: "逻辑规则归档",
    navFolderMerger: "合并文件夹",
    navContractExtract: "合同数据提取",
    tabCloseAll: "关闭全部",
    homeTitle: "工作台首页",
    homeSubtitle: "从左侧下拉菜单选择功能，或直接点击下方卡片打开工作标签页。",
    homeOpenBadge: "已打开",
    homePinnedTitle: "常用收藏",
    homeRecentTitle: "最近工作目录",
    homeRecentEmpty: "暂无最近打开的文件夹或文件记录，选择一个工具即可开始。",
    homePinTool: "添加到常用收藏",
    homeUnpinTool: "取消收藏",
    homeAllToolsTitle: "全部工作模块",
    homeQuickTheme: "主题配色",
    homeQuickAi: "AI 模型",

    tblPasteBtn: "粘贴 Excel 数据",
    tblAddRow: "新增行",
    tblClearAll: "清空表格",
    tblImportExcel: "导入 .xlsx",
    tblFullscreen: "全屏编辑",
    tblExitFullscreen: "退出全屏",
    tblRowsCount: "共 {count} 行",
    tblEmptyHint: "点击单元格直接 Ctrl+V（可从 Excel/WPS 复制两列或三列粘贴），或点击“粘贴 Excel 数据”。",
    tblHeaderDetected: "检测到第一行可能是表头（标题行）。",
    tblDropHeaderRow: "删除第 1 行",
    tblColRowNum: "#",
    tblPasteHintShort: "支持从 Excel 直接 Ctrl+V 批量粘贴",
    themeLight: "浅色模式",
    themeDark: "深色模式",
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
    dropHintFolder: "拖放文件夹或点击选择...",

    pdfTitle: "PDF 拆分与自动签名",
    pdfDesc: "在表格中直接粘贴关键词与输出文件名进行拆分并自动签名，或开启“仅签名”处理单个文件或整个文件夹。",
    lblPdfSourceAny: "PDF 来源",
    phPdfSourceAny: "选择 1 个 .pdf 文件或包含 PDF 的文件夹",
    lblExcelSplit: "Excel 映射表",
    lblOutputDir: "输出文件夹",
    chkSignOnly: "仅签名（关闭 PDF 拆分）",
    chkSignOnlyHint: "已禁用拆分映射表，签名结果自动保存在 输出文件夹\\Signed。",
    btnPreviewSign: "预览签名位置",
    btnRunSplitSign: "开始拆分 + 签名",
    btnRunSignOnly: "仅执行自动签名",
    rulesAccordionTitle: "签名规则与签名库",
    sigTabRules: "签名规则",
    sigTabLibrary: "已保存签名库",
    sigBtnUpload: "上传签名图片",
    sigLibraryEmpty: "应用内尚未保存签名图片，点击“上传签名图片”导入 PNG/JPG。",
    sigSelectPlaceholder: "-- 选择已保存的签名图片 --",
    sigBtnUploadInline: "上传新图片",
    sigStoredHint: "签名图片永久保存在应用内部，无需反复选择文件夹。",
    sigMissingBadge: "未上传",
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
    rulesEmpty: "暂无签名规则。",
    pdfBadgeFiles: "已识别 {count} 个 PDF 文件",
    pdfDoneSplit: "拆分与签名完成 ({count} 个文件) -> {signed_dir}",
    pdfDoneSignOnly: "自动签名完成 ({count} 个文件) -> {signed_dir}",
    pdfMappingTitle: "PDF 拆分映射表（支持 Excel 批量粘贴）",
    pdfColKeyword: "查找关键词",
    pdfColFilename: "输出文件名",
    pdfMappingEmpty: "请在表格中填写或粘贴关键词与输出文件名。",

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

    moverTitle: "批量移动文件与文件夹",
    moverDesc: "直接从 Excel 复制粘贴 2 列（名称 + 目标文件夹）或 3 列数据，系统自动识别磁盘上的文件/文件夹类型。",
    lblRootFolder: "根目录",
    lblMappingExcel: "映射表 (.xlsx)",
    btnDownloadMockup: "下载模板",
    btnLoadPreview: "加载预览",
    btnRunMove: "开始移动",
    moverAccordionPreview: "移动预览与日志",
    moverEmpty: "在表格中输入或粘贴清单后点击“加载预览”。",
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
    moverTypeAuto: "自动检测",
    moverMappingTitle: "批量移动映射表（支持 Excel 批量粘贴）",
    moverStReady: "待移动",
    moverStMissing: "不存在",
    moverStMoved: "已完成",
    moverStError: "失败",

    exportTitle: "核查工具 · 目录与文件清单导出",
    exportDesc: "扫描目标文件夹并生成 UTF-8 编码清单（folderlist.txt、filelist.txt、folder_file_list.txt），用于快速核查档案。",
    lblScanFolder: "目标文件夹",
    exportOptionsTitle: "选择导出项目",
    optFolderList: "folderlist.txt（所有一级子文件夹）",
    optFileList: "filelist.txt（根目录 .pdf/.xls/.xlsx）",
    optFolderFileList: "folder_file_list.txt（子文件夹及内部文件）",
    btnPreviewExport: "预览内容",
    exportAccordionPreview: "输出内容预览",
    exportEmptyPreview: "点击“预览内容”或“导出 .txt 文件”查看清单。",
    exportEmptyContent: "（空）",
    exportCopyBtn: "复制内容",
    exportCopied: "已复制",

    renameTitle: "批量重命名文件与文件夹",
    renameDesc: "通过 Excel 复制粘贴映射表批量修改文件名，自动校验重名冲突，支持包含子文件夹及一键撤销。",
    renameLblFolder: "目标文件夹",
    renameChkSubfolders: "包含子文件夹中的文件",
    renameChkSubfoldersHint: "递归扫描目标文件夹内所有子目录中的文件。",
    renameChkKeepExt: "自动保留原文件扩展名",
    renameChkKeepExtHint: "若新名称未写扩展名（如 .pdf/.xlsx），系统自动保留原扩展名。",
    renameTargetLbl: "重命名目标",
    renameTargetFiles: "仅文件",
    renameTargetFolders: "仅文件夹",
    renameTargetBoth: "文件与文件夹",
    renameColType: "类型",
    renameTypeFile: "文件",
    renameTypeFolder: "文件夹",
    renameMappingTitle: "重命名映射表（支持 Excel 批量粘贴）",
    renameColOld: "原文件名",
    renameColNew: "新文件名",
    renameColSubfolder: "子目录",
    renameColResolvedNew: "最终新文件名",
    renameBtnPreview: "预览重命名",
    renameBtnRun: "开始重命名",
    renameBtnUndo: "撤销上次操作",
    renameAccordionPreview: "重命名预览与日志",
    renameEmpty: "选择目标文件夹并填写或粘贴映射表后，点击“预览重命名”。",
    renameStatTotal: "总行数",
    renameStatReady: "就绪 / 完成",
    renameStatMissing: "未找到",
    renameStatConflict: "冲突 / 无效",
    renameStReady: "就绪",
    renameStRenamed: "已重命名",
    renameStMissing: "未找到文件",
    renameStSame: "名称相同",
    renameStConflict: "目标文件已存在",
    renameStDuplicate: "批内目标重名",
    renameStInvalid: "名称无效",
    renameStError: "失败",
    renameDoneSummary: "完成：重命名 {renamed} 个，跳过 {skipped} 个，未找到 {missing} 个，冲突 {conflicts} 个，错误 {errors} 个。",
    renameUndoDone: "撤销完成：已恢复 {reverted} 个文件，失败 {errors} 个。",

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
    logicSearchAliasPh: "搜索特征码或公司简称...",
    logicFilterAll: "全部",
    logicFilterActive: "已启用",
    logicFilterInactive: "已禁用",
    logicSortDefault: "默认顺序",
    logicSortCodeAsc: "特征码 A -> Z",
    logicSortCodeDesc: "特征码 Z -> A",
    logicSortPtAsc: "公司简称 A -> Z",
    logicSortPtDesc: "公司简称 Z -> A",
    logicShowingCount: "显示 {shown} / {total}",
    logicNoAliasMatch: "没有符合筛选条件的别名规则。",
    logicStReady: "待处理",
    logicStDone: "已完成",
    logicStSkip: "跳过（已存在）",
    logicStOverwrite: "覆盖（已存在）",
    logicStNoKey: "未匹配代码",
    logicStNoSourceDir: "源文件夹不可访问",
    logicStNotFound: "未找到文件",
    logicStError: "错误",

    mergeTitle: "多文件夹合并汇总工具",
    mergeDesc: "选择多个源文件夹，按扫描出的文件类型（如仅选 .xlsx 或 .pdf）勾选筛选，合并到一个目标文件夹。",
    mergeSourcesLabel: "源文件夹列表",
    mergeBtnAddFolders: "添加文件夹",
    mergeBtnAddSubfolders: "导入子文件夹",
    mergeBtnScan: "重新扫描",
    mergeBtnClearSources: "清空列表",
    mergeSourcesEmpty: "尚未添加源文件夹。可点击“添加文件夹”、“导入子文件夹”或直接拖放文件夹到此处。",
    mergeSourcesQuickAddPh: "输入或粘贴文件夹路径后按 Enter...",
    mergeBtnQuickAdd: "添加",
    mergeLblDestDir: "目标汇总文件夹",
    mergeLblAction: "合并方式",
    mergeActCopy: "复制 (Copy)",
    mergeActMove: "移动 (Move)",
    mergeLblConflict: "同名文件处理",
    mergeConfRename: "自动重命名 (_2, _3)",
    mergeConfSkip: "跳过",
    mergeConfOverwrite: "覆盖",
    mergeChkSubfolders: "包含源文件夹内的子目录",
    mergeChkSubfoldersHint: "递归扫描所选源文件夹下的全部子文件夹文件。",
    mergeFilterTitle: "按扫描文件类型筛选",
    mergeFilterEmpty: "添加源文件夹后，此处将自动显示扫描到的文件格式（如 .pdf、.xlsx、.txt）。",
    mergeFilterSelectAll: "全选",
    mergeFilterClearAll: "全不选",
    mergeFilterNoExt: "（无扩展名）",
    mergeFilterSelectedCount: "已选 {selected} / 共 {total} 个文件",
    mergeBtnPreview: "预览合并",
    mergeBtnRun: "开始合并",
    mergeAccordionPreview: "合并文件预览与日志",
    mergeEmptyPreview: "添加源文件夹并勾选文件格式，设置目标文件夹后点击“预览合并”。",
    mergeStatTotal: "待合并文件",
    mergeStatReady: "就绪 / 完成",
    mergeStatSkipped: "重命名 / 跳过",
    mergeStatErrors: "错误",
    mergeColSource: "来源文件夹",
    mergeColFile: "原文件名",
    mergeColExt: "格式",
    mergeColDestName: "目标文件名",
    mergeStReady: "就绪",
    mergeStAutoRename: "自动改名",
    mergeStSkip: "跳过（已存在）",
    mergeStOverwrite: "覆盖",
    mergeStSame: "路径相同",
    mergeStDone: "已完成",
    mergeStError: "失败",
    mergeDoneSummary: "合并完成：处理 {processed} 个，跳过 {skipped} 个，错误 {errors} 个。",
    mergeFilesBadge: "{count} 个文件",
    mergeMissingFolder: "目录不存在",

    epTitle: "Excel 转 PDF（打印预览与自定义纸张布局）",
    epDesc: "像系统打印 PDF 一样批量转换单个或整个文件夹的 Excel，支持纸张选择、自定义纸张布局与实时预览。",
    epLblSource: "Excel 来源",
    epPhSource: "选择 1 个 .xlsx/.xls 文件或包含 Excel 的文件夹",
    epBadgeFiles: "{count} 个 Excel 文件",
    epLblOutputDir: "PDF 输出文件夹",
    epLblPaper: "纸张规格 / 布局方案",
    epOptGroupStandard: "标准纸张",
    epOptGroupCustom: "已保存自定义布局",
    epBtnAddLayout: "+ 自定义",
    epBtnEditLayout: "编辑布局",
    epBtnDelLayout: "删除布局",
    epLblOrientation: "纸张方向",
    epPortrait: "纵向 (Portrait)",
    epLandscape: "横向 (Landscape)",
    epLblScaling: "缩放比例",
    epFitCols: "将所有列调整为一页",
    epFitPage: "将工作表调整为一页",
    epFitActual: "实际大小 (100%)",
    epFitCustom: "自定义缩放 (%)",
    epLblMargin: "页边距",
    epMarginNormal: "常规",
    epMarginNarrow: "窄边距",
    epMarginWide: "宽边距",
    epMarginCustom: "自定义边距 (mm)",
    epMarginTop: "上 (mm)",
    epMarginBottom: "下 (mm)",
    epMarginLeft: "左 (mm)",
    epMarginRight: "右 (mm)",
    epOptCenterH: "水平居中",
    epOptCenterV: "垂直居中",
    epOptGridlines: "显示网格线",
    epLblSheets: "打印工作表",
    epSheetAll: "全部工作表",
    epSheetFirst: "仅首个工作表",
    epSheetSelected: "指定工作表",
    epBtnPreview: "打印预览",
    epBtnConvert: "导出 PDF",
    epPreviewTitle: "PDF 打印预览",
    epPreviewEmpty: "选择 Excel 文件后点击“打印预览”，即可查看导出分页效果。",
    epPreviewLoading: "正在生成打印预览...",
    epZoomFit: "适合宽度",
    epDoneSummary: "转换完成：已生成 {count} 个 PDF -> {output_dir}",
    epModalTitle: "自定义纸张布局",
    epModalName: "布局名称",
    epModalNamePh: "例如：出库单 200x140mm",
    epModalWidthMm: "宽度 (mm)",
    epModalHeightMm: "高度 (mm)",
    epModalSwap: "宽高互换",
    epModalDefaultsHint: "选中此自定义布局时，将自动套用保存的方向、边距、缩放与网格线设置。",

    ceTitle: "合同 Excel 数据提取",
    ceDesc: "从批量采购订单或买卖合同（.xlsx）中按自定义列规则提取明细与单据信息，并导出汇总表。",
    ceSourceDirLabel: "合同文件夹 (.xlsx)",
    ceSourceDirPh: "拖入包含合同文件的文件夹，或点击选择...",
    ceOutputFileLabel: "输出文件名 / 路径 (.xlsx)",
    ceOutputFilePh: "默认保存在源文件夹内：Hasil_Rekap_Kontrak.xlsx",
    ceScanSubfolders: "扫描子文件夹",
    ceAllSheets: "读取全部工作表",
    ceFlattenNewlines: "去除单元格换行",
    ceIgnoreYellow: "忽略黄色标亮行",
    ceInspectSampleBtn: "检测样本结构",
    cePreviewBtn: "预览提取结果",
    ceExportBtn: "提取并导出 Excel",
    ceOpenOutputBtn: "打开输出",
    ceConfigTitle: "字段与提取规则配置",
    ceColumnsTab: "输出字段",
    ceRulesTab: "表头与去重规则",
    ceSaveConfigBtn: "保存规则",
    ceResetConfigBtn: "恢复默认",
    ceAddFieldBtn: "+ 新增字段",
    ceColActive: "启用",
    ceColName: "输出列名",
    ceColSource: "数据来源",
    ceColKeywords: "匹配关键词 / 正则",
    ceColRequired: "必填",
    ceColActions: "操作",
    ceSourceTable: "明细表列",
    ceSourceDoc: "单据抬头字段",
    ceSourceFilenameRegex: "文件名正则",
    ceSourceFilename: "文件名",
    ceHeaderDetectLabel: "表头行识别关键词（逗号分隔）",
    ceRowNumLabel: "序号列关键词（逗号分隔）",
    ceStopKeywordsLabel: "明细结束标志词（逗号分隔）",
    ceExcludePrefixLabel: "跳过文件前缀（逗号分隔）",
    ceDedupEnable: "自动去重",
    ceDedupFieldLabel: "去重依据列",
    ceDedupKeepLabel: "保留策略",
    ceDedupKeepLast: "保留最后一条",
    ceDedupKeepFirst: "保留第一条",
    ceSampleResultTitle: "样本检测结果",
    ceSampleHeaderRow: "识别到表头位于第",
    ceSampleNotFound: "按当前关键词暂未在样本首张工作表检测到表头行。",
    ceOutputTitle: "提取预览与状态日志",
    ceOutputTabData: "提取数据表",
    ceOutputTabFiles: "文件日志",
    ceOutputTabLogs: "运行日志",
    ceStatFiles: "扫描文件",
    ceStatSuccess: "成功",
    ceStatItems: "明细行数",
    ceStatDeduped: "已去重",
    ceEmptyState: "请选择合同文件夹后点击“预览提取结果”或“提取并导出 Excel”。",
    ceModalAddTitle: "新增提取字段",
    ceModalEditTitle: "编辑提取字段",
    ceModalLabel: "输出列名",
    ceModalSourceType: "数据来源类型",
    ceModalKeywords: "匹配关键词列表（逗号分隔）",
    ceModalKeywordsHint: "例如：合同号, 订单编号（命中任一关键词即匹配）",
    ceModalPattern: "正则表达式（可选，使用括号分组提取）",
    ceModalDefaultVal: "未匹配时的默认值",
    ceModalRequired: "必填字段（表头缺失该列时报错记录）",
    ceModalSave: "保存字段",
    ceModalCancel: "取消",
    ceColFile: "文件名",
    ceColStatus: "状态",
    ceColItemCount: "明细条数",
    ceColTime: "时间",
    ceColMessage: "说明",
    ceConfigSaved: "提取规则配置已保存。",
    ceConfigReset: "已恢复默认提取配置。",
    ceExportDone: "合同数据提取完成并已保存 Excel。",

    recentPathsTitle: "最近使用路径",
    moverBtnUndo: "撤销移动",
    moverUndoDone: "撤销完成。已恢复: {reverted}，错误: {errors}",
    logicBtnUndo: "撤销操作",
    logicUndoDone: "撤销完成。已还原: {reverted}，错误: {errors}",
    renameTabTable: "表格粘贴模式",
    renameTabQuick: "快捷规则模式",
    renameFindLbl: "查找内容",
    renameReplaceLbl: "替换为",
    renameCaseSensitive: "区分大小写",
    renamePrefixLbl: "添加前缀",
    renameSuffixLbl: "添加后缀",
    renameCaseLbl: "大小写转换",
    renameCaseNone: "保持原样",
    renameCaseUpper: "全部大写 (UPPER)",
    renameCaseLower: "全部小写 (lower)",
    renameCaseTitle: "首字母大写 (Title)",
    renameNumEnable: "自动序号命名",
    renameNumPos: "位置",
    renameNumPrefix: "前置 (Prefix)",
    renameNumSuffix: "后置 (Suffix)",
    renameNumStart: "起始编号",
    renameNumPad: "编号位数",
    renameNumSep: "分隔符",
    renameFilterExtLbl: "扩展名筛选（可选，逗号分隔）",
    exportTabLists: "文件与目录清单",
    exportTabAudit: "目录完整性核查",
    exportFormatExcel: "导出 Excel (.xlsx)",
    exportFormatTxt: "导出 TXT (.txt)",
    exportDropdownBtn: "导出结果",
    auditReqDocsLbl: "子目录必备文件关键词（可用 | 分隔同义词）",
    auditAddDocBtn: "添加",
    auditScanSubfolders: "深入扫描子目录",
    auditRunBtn: "开始核查",
    auditFilterAll: "全部",
    auditFilterIncomplete: "缺失",
    auditFilterComplete: "齐全",
    auditStatTotal: "目录总数",
    auditStatComplete: "文档齐全",
    auditStatIncomplete: "存在缺失",
    auditStatusComplete: "齐全",
    auditStatusIncomplete: "缺失",
    auditColFolder: "文件夹名称",
    auditColStatus: "状态",
    auditColFiles: "文件数",
    auditColMissing: "缺失文档",
    auditEmptyHint: "选择主目录并点击“开始核查”，检查每个子目录是否缺少必备文件。",
    auditRuleNameLbl: "列名标签",
    auditRuleNamePh: "例如：双签",
    auditRuleKeywordsLbl: "包含关键词（| 或 , 分隔）",
    auditRuleKeywordsPh: "例如：双签 | PO-",
    auditRuleExtLbl: "文件扩展名（可选）",
    auditRuleExtAll: "全部",
    auditRuleExcludeLbl: "排除关键词（!，| 或 , 分隔）",
    auditRuleExcludePh: "例如：销售出库",
    auditRuleSaveBtn: "保存",
    auditRuleCancelBtn: "取消",
    auditRuleResetBtn: "恢复默认",
    previewLockAspect: "锁定宽高比（按住 Shift 临时自由缩放）",
    previewNudgeHint: "支持键盘方向键微调 1 pt（Shift + 方向键 = 5 pt）。",

    updateTitle: "发现新版本",
    updateCurrent: "当前版本",
    updateLatest: "最新版本",
    updateNotes: "更新说明",
    updateNotesEmpty: "暂无更新说明。",
    updateBtnLater: "稍后",
    updateBtnOpenPage: "打开发布页",
    updateBtnNow: "立即更新",
    updateReadyTitle: "更新 {version} 已下载就绪",
    updateReadyDesc: "更新包已在后台下载完成，是否立即安装并重启应用？",
    updateBtnYesInstall: "立即安装",
    updateInstalling: "正在安装更新...",
    updateDownloadingBg: "后台下载 {version} ({pct}%)...",
    updateSidebarReady: "安装 {version}",
    updateAutoDownloadLabel: "后台自动下载更新",
    updateAutoDownloadHint: "发现新版本时自动静默下载，下载完成后一键确认安装。",
    updateUpToDate: "当前已是最新版本 (v{version})。",
    updateNoRelease: "GitHub 尚未发布正式版本。",

    navAiModel: "AI 模型",
    aiModalTitle: "AI 模型设置 (Google AI Studio)",
    aiModalDesc: "配置 Gemini API 密钥与默认模型，用于智能清洗与双语格式化。",
    aiApiKeyLabel: "Google AI Studio API 密钥",
    aiApiKeyPh: "输入新的 API Key...",
    aiApiKeyHint: "密钥仅保存在本地 AppData 目录。可在以下地址获取：",
    aiModelLabel: "选择 Gemini 模型",
    aiCustomModelLabel: "自定义模型 ID",
    aiCustomModelPh: "例如：gemini-4-hydrogen",
    aiTestBtn: "测试连接",
    aiTesting: "测试中...",
    aiTestOk: "连接成功",
    aiSaveBtn: "保存设置",
    aiSaved: "AI 设置已保存。",
    aiConfigured: "已配置",
    aiNotConfigured: "未配置",
    ceFormattingBtn: "Formatting",
    ceFormatAi: "AI Formatting",
    ceFormatOffline: "Offline Formatting",
    ceFormatReset: "还原原始数据",
    ceSaveFormattedBtn: "保存 Excel",
    ceFormatDoneAi: "AI Formatting 已完成 8 列规范整理（{model}）。点击“保存 Excel”即可导出 Hasil_Rekap_Bersih.xlsx。",
    ceFormatDoneOffline: "Offline Formatting 已完成 8 列整理。点击“保存 Excel”即可导出 Hasil_Rekap_Bersih.xlsx。",
    ceAiKeyMissing: "尚未设置 Google AI Studio API 密钥，请先在 AI 模型窗口完成配置。",
    navSettings: "应用设置",
    settingsTitle: "应用与工作台设置",
    settingsTabAppearance: "外观与语言",
    settingsTabAbout: "版本与更新",
    settingsThemeMode: "显示模式",
    settingsAccentColor: "工作台主题配色",
    settingsAccentDesc: "选择经过对比度优化的预设配色，浅色与深色模式均清晰易读。",
    settingsLanguage: "界面语言",
    settingsAboutDesc: "面向日常 PDF、Excel 与批量文件整理的桌面工作台。",
    settingsVersionLabel: "当前版本",
    settingsLinksLabel: "相关链接",
    accentAqua: "碧水薄荷",
    accentRose: "珊瑚玫瑰",
    accentSand: "暖沙琥珀",
    accentSage: "翡翠青绿",
    accentViolet: "柔和薰衣草",
    accentStone: "暖调炭灰",
    settingsFontFamily: "界面字体",
    settingsFontSize: "字体大小",
    fontSystem: "系统默认",
    fontJakarta: "现代简约",
    fontCjk: "微软雅黑 / 等线",
    fontMono: "等宽技术风",
    fontSizeCompact: "紧凑",
    fontSizeNormal: "标准",
    fontSizeLarge: "大号",
    aiRefreshModelsBtn: "刷新模型",
    aiRefreshingModels: "刷新中...",
    aiRefreshedCount: "已从 API 加载 {count} 个模型。",
    aiUsageTitle: "今日用量统计（本地）",
    aiUsageSummary: "{requests} 次请求 · {tokens} tokens",
    aiUsageNote: "Google AI Studio 未开放查询项目剩余额度的公开 API，可在控制台查看官方实时额度：",
    aiOpenQuotaBtn: "查看剩余额度",
    aiRateLimitBadge: "已触发限流",
    aiPromptLabel: "自定义 AI 提示词",
    aiPromptUsingDefault: "默认（含17类分组）",
    aiPromptUsingCustom: "已启用自定义",
    aiPromptExportDefaultTitle: "导出默认提示词 (.txt)",
    aiPromptImportBtn: "导入 .txt",
    aiPromptResetBtn: "恢复默认",
    aiPromptPlaceholder: "留空则使用默认提示词（包含 BJA-BLA 17 类自动分组）...",
    aiPromptHint: "留空即使用默认提示词；JSON 输出格式由系统自动保护。",
    aiPromptExportedOk: "默认提示词已导出至：{path}",
    aiPromptImportedOk: "已从 .txt 导入提示词，点击保存生效。",
  },
  en: {
    appTitle: "Waresuite",
    navSection: "WORKFLOWS",
    navHome: "Home",
    navGroupPdf: "PDF Tools",
    navGroupOrganizer: "File Organizer",
    navGroupUtilities: "File Utilities",
    navPdfSign: "PDF Split & Sign",
    navExcelPdf: "Excel to PDF",
    navFileMover: "Batch File Mover",
    navAuditTool: "Audit & List Export",
    navOtherTool: "Bulk Rename",
    navLogicMapper: "Mapping by Logic",
    navFolderMerger: "Merge Folders",
    navContractExtract: "Contract Data Extractor",
    tabCloseAll: "Close All",
    homeTitle: "Workspace Home",
    homeSubtitle: "Choose a tool from the collapsible menu on the left or click any card below to open a tab.",
    homeOpenBadge: "Open",
    homePinnedTitle: "Pinned Tools",
    homeRecentTitle: "Recent Workspaces",
    homeRecentEmpty: "No recent folders yet. Launch any tool below to get started.",
    homePinTool: "Pin to Favorites",
    homeUnpinTool: "Unpin from Favorites",
    homeAllToolsTitle: "All Workflows",
    homeQuickTheme: "Color Preset",
    homeQuickAi: "AI Model",

    tblPasteBtn: "Paste Excel",
    tblAddRow: "Add Row",
    tblClearAll: "Clear All",
    tblImportExcel: "Import .xlsx",
    tblFullscreen: "Fullscreen",
    tblExitFullscreen: "Exit Fullscreen",
    tblRowsCount: "{count} rows",
    tblEmptyHint: "Click any cell and press Ctrl+V to paste directly from Excel/WPS, or click Paste Excel.",
    tblHeaderDetected: "First row looks like a column header.",
    tblDropHeaderRow: "Remove Row 1",
    tblColRowNum: "#",
    tblPasteHintShort: "Ctrl+V directly from Excel",
    themeLight: "Light Mode",
    themeDark: "Dark Mode",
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
    dropHintFolder: "Drop folder here or click Browse...",

    pdfTitle: "PDF Split & Automatic Signing",
    pdfDesc: "Paste split mapping keywords right into the table and auto-sign, or enable Sign Only for a single PDF or entire folder.",
    lblPdfSourceAny: "PDF Source",
    phPdfSourceAny: "Select 1 .pdf file or 1 folder containing PDFs",
    lblExcelSplit: "Mapping Excel",
    lblOutputDir: "Output Folder",
    chkSignOnly: "Sign Only (disable PDF Split)",
    chkSignOnlyHint: "Split Mapping table disabled; signed outputs save to Output Folder\\Signed.",
    btnPreviewSign: "Preview Placement",
    btnRunSplitSign: "Run Split + Sign",
    btnRunSignOnly: "Run Sign Only",
    rulesAccordionTitle: "Signature Rules & Library",
    sigTabRules: "Signature Rules",
    sigTabLibrary: "Saved Signatures",
    sigBtnUpload: "Upload Signatures",
    sigLibraryEmpty: "No signatures stored in the app yet. Click Upload Signatures to import PNG/JPG.",
    sigSelectPlaceholder: "-- Select a stored signature --",
    sigBtnUploadInline: "Upload New",
    sigStoredHint: "Signatures are stored permanently inside the app; no folder selection needed.",
    sigMissingBadge: "Not uploaded",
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
    rulesEmpty: "No signature rules yet.",
    pdfBadgeFiles: "{count} PDF file(s) detected",
    pdfDoneSplit: "Split + Sign completed ({count} files) -> {signed_dir}",
    pdfDoneSignOnly: "Sign-only completed ({count} files) -> {signed_dir}",
    pdfMappingTitle: "PDF Split Mapping Table (Paste from Excel)",
    pdfColKeyword: "Search Keyword",
    pdfColFilename: "Output Filename",
    pdfMappingEmpty: "Enter or paste Keywords and Output Filenames in the table.",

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

    moverTitle: "Batch File & Folder Mover",
    moverDesc: "Paste 2 columns (Name + Destination) or 3 columns directly from Excel; File/Folder types are auto-detected on disk.",
    lblRootFolder: "Root Folder",
    lblMappingExcel: "Mapping File (.xlsx)",
    btnDownloadMockup: "Download Mockup",
    btnLoadPreview: "Load Preview",
    btnRunMove: "Move Items",
    moverAccordionPreview: "Mapping Preview & Process Log",
    moverEmpty: "Enter or paste items in the table, then click Load Preview.",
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
    moverTypeAuto: "Auto (Detect)",
    moverMappingTitle: "File / Folder Move Mapping Table",
    moverStReady: "Ready",
    moverStMissing: "Missing",
    moverStMoved: "Moved",
    moverStError: "Error",

    exportTitle: "Audit & File List Exporter",
    exportDesc: "Generate UTF-8 directory lists (folderlist.txt, filelist.txt, folder_file_list.txt) to audit folder contents.",
    lblScanFolder: "Target Folder",
    exportOptionsTitle: "Select Outputs",
    optFolderList: "folderlist.txt (Subfolder names)",
    optFileList: "filelist.txt (.pdf, .xls, .xlsx in root)",
    optFolderFileList: "folder_file_list.txt (Subfolders and files)",
    btnPreviewExport: "Preview Output",
    exportAccordionPreview: "Text Output Preview",
    exportEmptyPreview: "Click Preview Output or Export .txt Files to inspect results.",
    exportEmptyContent: "(empty)",
    exportCopyBtn: "Copy Text",
    exportCopied: "Copied",

    renameTitle: "Bulk File & Folder Renamer",
    renameDesc: "Batch rename files via pasted spreadsheet mapping with conflict checks, subfolder recursion, and 1-click Undo.",
    renameLblFolder: "Target Folder",
    renameChkSubfolders: "Include files in subfolders",
    renameChkSubfoldersHint: "Scan and rename files recursively across all nested subdirectories.",
    renameChkKeepExt: "Auto-keep original file extension",
    renameChkKeepExtHint: "If New Name omits an extension (.pdf/.xlsx), keep the source extension automatically.",
    renameTargetLbl: "Rename Target",
    renameTargetFiles: "Files only",
    renameTargetFolders: "Folders only",
    renameTargetBoth: "Files & Folders",
    renameColType: "Type",
    renameTypeFile: "File",
    renameTypeFolder: "Folder",
    renameMappingTitle: "Rename Mapping Table (Paste from Excel)",
    renameColOld: "Old Filename",
    renameColNew: "New Filename",
    renameColSubfolder: "Subfolder",
    renameColResolvedNew: "Resolved Name",
    renameBtnPreview: "Preview Rename",
    renameBtnRun: "Run Rename",
    renameBtnUndo: "Undo Last Batch",
    renameAccordionPreview: "Rename Preview & Log",
    renameEmpty: "Select a Target Folder, enter or paste rename pairs, then click Preview Rename.",
    renameStatTotal: "Total Rows",
    renameStatReady: "Ready / Renamed",
    renameStatMissing: "Not Found",
    renameStatConflict: "Conflicts / Invalid",
    renameStReady: "Ready",
    renameStRenamed: "Renamed",
    renameStMissing: "Missing",
    renameStSame: "Unchanged",
    renameStConflict: "Target already exists",
    renameStDuplicate: "Duplicate target in batch",
    renameStInvalid: "Invalid name",
    renameStError: "Error",
    renameDoneSummary: "Done: {renamed} renamed, {skipped} skipped, {missing} missing, {conflicts} conflicts, {errors} errors.",
    renameUndoDone: "Undo complete: {reverted} reverted, {errors} failed.",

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
    logicDlgHelpSource: "Leave Pattern empty to match {KEY} automatically (e.g. AMI -> AMI_Contract.pdf).",
    logicDlgHelpAlias: "Examples: RIM-IWIP -> RIM, LTL-IWIP -> LTL, PJI-MXZ-26001 -> TEK.",
    logicBulkDone: "Bulk upload complete: +{added} added, ~{updated} rewritten, {skipped} skipped (total {total}).",
    logicSearchAliasPh: "Search code or company name...",
    logicFilterAll: "All",
    logicFilterActive: "Active",
    logicFilterInactive: "Inactive",
    logicSortDefault: "Default Order",
    logicSortCodeAsc: "Code A -> Z",
    logicSortCodeDesc: "Code Z -> A",
    logicSortPtAsc: "Company A -> Z",
    logicSortPtDesc: "Company Z -> A",
    logicShowingCount: "Showing {shown} / {total}",
    logicNoAliasMatch: "No alias entries match the current filter.",
    logicStReady: "Ready",
    logicStDone: "Done",
    logicStSkip: "Skip (exists)",
    logicStOverwrite: "Overwrite (exists)",
    logicStNoKey: "No matching code",
    logicStNoSourceDir: "Source folder inaccessible",
    logicStNotFound: "File not found",
    logicStError: "Error",

    mergeTitle: "Merge Multiple Folders Into One",
    mergeDesc: "Pick multiple source folders, filter discovered file types (e.g. .xlsx or .pdf only), and merge them into a single folder.",
    mergeSourcesLabel: "Source Folders",
    mergeBtnAddFolders: "Add Folders",
    mergeBtnAddSubfolders: "Add Subfolders",
    mergeBtnScan: "Rescan",
    mergeBtnClearSources: "Clear",
    mergeSourcesEmpty: "No source folders added yet. Click Add Folders, Add Subfolders, or drop folders here.",
    mergeSourcesQuickAddPh: "Paste a folder path and press Enter...",
    mergeBtnQuickAdd: "Add",
    mergeLblDestDir: "Destination Folder",
    mergeLblAction: "Action",
    mergeActCopy: "Copy",
    mergeActMove: "Move",
    mergeLblConflict: "On Name Conflict",
    mergeConfRename: "Auto-Rename (_2, _3)",
    mergeConfSkip: "Skip",
    mergeConfOverwrite: "Overwrite",
    mergeChkSubfolders: "Include files inside subfolders",
    mergeChkSubfoldersHint: "Scan recursively through all nested subfolders of selected sources.",
    mergeFilterTitle: "Filter Scanned File Types",
    mergeFilterEmpty: "Add source folders to see detected file extensions (.pdf, .xlsx, .txt, etc.) here.",
    mergeFilterSelectAll: "Select All",
    mergeFilterClearAll: "Clear Selection",
    mergeFilterNoExt: "(no extension)",
    mergeFilterSelectedCount: "{selected} / {total} files selected",
    mergeBtnPreview: "Preview Merge",
    mergeBtnRun: "Merge Files",
    mergeAccordionPreview: "Merge Preview & Process Log",
    mergeEmptyPreview: "Add source folders, select file types, set Destination Folder, then click Preview Merge.",
    mergeStatTotal: "Selected Files",
    mergeStatReady: "Ready / Done",
    mergeStatSkipped: "Auto-Rename / Skipped",
    mergeStatErrors: "Errors",
    mergeColSource: "Source Folder",
    mergeColFile: "Source File",
    mergeColExt: "Type",
    mergeColDestName: "Destination Name",
    mergeStReady: "Ready",
    mergeStAutoRename: "Auto-Rename",
    mergeStSkip: "Skip (exists)",
    mergeStOverwrite: "Overwrite",
    mergeStSame: "Same path",
    mergeStDone: "Done",
    mergeStError: "Error",
    mergeDoneSummary: "Done: {processed} merged, {skipped} skipped, {errors} errors.",
    mergeFilesBadge: "{count} files",
    mergeMissingFolder: "missing",

    epTitle: "Excel to PDF (Print Preview & Custom Layouts)",
    epDesc: "Convert a single workbook or an entire folder of Excel files to PDF like a print driver, with custom paper layouts and Live Preview.",
    epLblSource: "Excel Source",
    epPhSource: "Select 1 .xlsx/.xls file or 1 folder containing Excel files",
    epBadgeFiles: "{count} Excel file(s)",
    epLblOutputDir: "PDF Output Folder",
    epLblPaper: "Paper Size / Layout",
    epOptGroupStandard: "Standard Paper Sizes",
    epOptGroupCustom: "Saved Custom Layouts",
    epBtnAddLayout: "+ Custom",
    epBtnEditLayout: "Edit Layout",
    epBtnDelLayout: "Delete Layout",
    epLblOrientation: "Orientation",
    epPortrait: "Portrait",
    epLandscape: "Landscape",
    epLblScaling: "Scaling",
    epFitCols: "Fit All Columns on One Page",
    epFitPage: "Fit Sheet on One Page",
    epFitActual: "Actual Size (100%)",
    epFitCustom: "Custom Scale (%)",
    epLblMargin: "Margins",
    epMarginNormal: "Normal",
    epMarginNarrow: "Narrow",
    epMarginWide: "Wide",
    epMarginCustom: "Custom Margins (mm)",
    epMarginTop: "Top (mm)",
    epMarginBottom: "Bottom (mm)",
    epMarginLeft: "Left (mm)",
    epMarginRight: "Right (mm)",
    epOptCenterH: "Center Horizontally",
    epOptCenterV: "Center Vertically",
    epOptGridlines: "Print Gridlines",
    epLblSheets: "Sheets",
    epSheetAll: "All Sheets",
    epSheetFirst: "First Sheet Only",
    epSheetSelected: "Select Sheets",
    epBtnPreview: "Print Preview",
    epBtnConvert: "Convert to PDF",
    epPreviewTitle: "PDF Print Preview",
    epPreviewEmpty: "Select an Excel source and click Print Preview to inspect pagination before exporting.",
    epPreviewLoading: "Rendering print preview...",
    epZoomFit: "Fit Width",
    epDoneSummary: "Done: {count} PDF file(s) created -> {output_dir}",
    epModalTitle: "Custom Paper Layout",
    epModalName: "Layout Name",
    epModalNamePh: "e.g. Shipping Slip 200x140mm",
    epModalWidthMm: "Width (mm)",
    epModalHeightMm: "Height (mm)",
    epModalSwap: "Swap W/H",
    epModalDefaultsHint: "Selecting this saved layout automatically applies its orientation, margins, scaling, and gridlines.",

    ceTitle: "Contract Excel Data Extractor",
    ceDesc: "Extract line items and document metadata from batch contract or PO (.xlsx) files with customizable column rules.",
    ceSourceDirLabel: "Contract Files Folder (.xlsx)",
    ceSourceDirPh: "Drop contract folder or click Browse...",
    ceOutputFileLabel: "Output File Name / Path (.xlsx)",
    ceOutputFilePh: "Default: Hasil_Rekap_Kontrak.xlsx in source folder",
    ceScanSubfolders: "Scan Subfolders",
    ceAllSheets: "All Sheets",
    ceFlattenNewlines: "Flatten Newlines",
    ceIgnoreYellow: "Ignore Yellow Rows",
    ceInspectSampleBtn: "Inspect Sample",
    cePreviewBtn: "Preview Extract",
    ceExportBtn: "Extract & Save Excel",
    ceOpenOutputBtn: "Open Output",
    ceConfigTitle: "Column & Extraction Rules",
    ceColumnsTab: "Output Columns",
    ceRulesTab: "Table & Dedup Rules",
    ceSaveConfigBtn: "Save Rules",
    ceResetConfigBtn: "Reset Defaults",
    ceAddFieldBtn: "+ Add Column",
    ceColActive: "Active",
    ceColName: "Output Column",
    ceColSource: "Source Type",
    ceColKeywords: "Match Keywords / Regex",
    ceColRequired: "Required",
    ceColActions: "Actions",
    ceSourceTable: "Table Column",
    ceSourceDoc: "Doc Metadata",
    ceSourceFilenameRegex: "Filename Regex",
    ceSourceFilename: "Filename",
    ceHeaderDetectLabel: "Header Detection Keywords (comma-separated)",
    ceRowNumLabel: "Row Number Column Keywords (comma-separated)",
    ceStopKeywordsLabel: "Table Stop Keywords (comma-separated)",
    ceExcludePrefixLabel: "Skip File Prefixes (comma-separated)",
    ceDedupEnable: "Auto Deduplicate Rows",
    ceDedupFieldLabel: "Dedup Key Column",
    ceDedupKeepLabel: "Keep Policy",
    ceDedupKeepLast: "Keep Last",
    ceDedupKeepFirst: "Keep First",
    ceSampleResultTitle: "Sample Inspection Result",
    ceSampleHeaderRow: "Header detected at row",
    ceSampleNotFound: "No table header matched current detection keywords on active sheet.",
    ceOutputTitle: "Extraction Preview & Status Logs",
    ceOutputTabData: "Data Table",
    ceOutputTabFiles: "File Status",
    ceOutputTabLogs: "Process Logs",
    ceStatFiles: "Files Scanned",
    ceStatSuccess: "Success",
    ceStatItems: "Item Rows",
    ceStatDeduped: "Deduped",
    ceEmptyState: "Choose a contract folder and click Preview Extract or Extract & Save Excel.",
    ceModalAddTitle: "Add Extraction Column",
    ceModalEditTitle: "Edit Extraction Column",
    ceModalLabel: "Output Column Name",
    ceModalSourceType: "Data Source Type",
    ceModalKeywords: "Match Keywords (comma-separated)",
    ceModalKeywordsHint: "e.g. Contract No, PO Number (matches if any keyword appears)",
    ceModalPattern: "Regex Pattern (optional, capture group 1)",
    ceModalDefaultVal: "Default Value when Missing",
    ceModalRequired: "Required Column (logs error if missing in table header)",
    ceModalSave: "Save Column",
    ceModalCancel: "Cancel",
    ceColFile: "File Name",
    ceColStatus: "Status",
    ceColItemCount: "Items",
    ceColTime: "Time",
    ceColMessage: "Details",
    ceConfigSaved: "Extractor rules saved.",
    ceConfigReset: "Extractor rules reset to defaults.",
    ceExportDone: "Extraction completed and Excel workbook saved.",

    recentPathsTitle: "Recent Paths",
    moverBtnUndo: "Undo Move",
    moverUndoDone: "Undo finished. Reverted: {reverted}, Errors: {errors}",
    logicBtnUndo: "Undo Batch",
    logicUndoDone: "Undo finished. Reverted: {reverted}, Errors: {errors}",
    renameTabTable: "Paste Table",
    renameTabQuick: "Quick Pattern",
    renameFindLbl: "Find Text",
    renameReplaceLbl: "Replace With",
    renameCaseSensitive: "Match Case",
    renamePrefixLbl: "Add Prefix",
    renameSuffixLbl: "Add Suffix",
    renameCaseLbl: "Letter Case",
    renameCaseNone: "Keep Original",
    renameCaseUpper: "UPPERCASE",
    renameCaseLower: "lowercase",
    renameCaseTitle: "Title Case",
    renameNumEnable: "Sequential Numbering",
    renameNumPos: "Position",
    renameNumPrefix: "Prefix",
    renameNumSuffix: "Suffix",
    renameNumStart: "Start",
    renameNumPad: "Digits",
    renameNumSep: "Separator",
    renameFilterExtLbl: "Filter Extensions (optional, comma-separated)",
    exportTabLists: "File & Folder Lists",
    exportTabAudit: "Folder Completeness Audit",
    exportFormatExcel: "Export Excel (.xlsx)",
    exportFormatTxt: "Export TXT (.txt)",
    exportDropdownBtn: "Export",
    auditReqDocsLbl: "Required Docs per Folder (use | for OR aliases)",
    auditAddDocBtn: "Add",
    auditScanSubfolders: "Scan Nested Subfolders",
    auditRunBtn: "Run Audit",
    auditFilterAll: "All",
    auditFilterIncomplete: "Incomplete",
    auditFilterComplete: "Complete",
    auditStatTotal: "Total Folders",
    auditStatComplete: "Complete",
    auditStatIncomplete: "Missing Docs",
    auditStatusComplete: "Complete",
    auditStatusIncomplete: "Incomplete",
    auditColFolder: "Folder Name",
    auditColStatus: "Status",
    auditColFiles: "Files",
    auditColMissing: "Missing Docs",
    auditEmptyHint: "Select a root folder and click Run Audit to check folder completeness.",
    auditRuleNameLbl: "Column Label",
    auditRuleNamePh: "e.g. Dual Signed PDF",
    auditRuleKeywordsLbl: "Match Keywords (| or , separated)",
    auditRuleKeywordsPh: "e.g. Signed | PO-",
    auditRuleExtLbl: "File Extension (optional)",
    auditRuleExtAll: "All",
    auditRuleExcludeLbl: "Exclude (!) (| or , separated)",
    auditRuleExcludePh: "e.g. Delivery Note",
    auditRuleSaveBtn: "Save",
    auditRuleCancelBtn: "Cancel",
    auditRuleResetBtn: "Reset Defaults",
    previewLockAspect: "Lock Aspect Ratio (hold Shift for free resize)",
    previewNudgeHint: "Use arrow keys to nudge 1 pt (Shift + Arrow = 5 pt).",

    updateTitle: "Update Available",
    updateCurrent: "Current version",
    updateLatest: "Latest version",
    updateNotes: "Release Notes",
    updateNotesEmpty: "No additional release notes.",
    updateBtnLater: "Later",
    updateBtnOpenPage: "Open Release Page",
    updateBtnNow: "Update Now",
    updateReadyTitle: "Update {version} is ready to install",
    updateReadyDesc: "Downloaded in the background. Install and restart now?",
    updateBtnYesInstall: "Yes, Install",
    updateInstalling: "Installing update...",
    updateDownloadingBg: "Downloading {version} ({pct}%)...",
    updateSidebarReady: "Install {version}",
    updateAutoDownloadLabel: "Auto-download updates in background",
    updateAutoDownloadHint: "Downloads new releases silently so you only click Yes to install.",
    updateUpToDate: "You are already on the latest version (v{version}).",
    updateNoRelease: "No release has been published on GitHub yet.",

    navAiModel: "AI Model",
    aiModalTitle: "AI Model Settings (Google AI Studio)",
    aiModalDesc: "Configure your Gemini API Key and preferred model for automated formatting.",
    aiApiKeyLabel: "Google AI Studio API Key",
    aiApiKeyPh: "Enter new API key...",
    aiApiKeyHint: "Stored locally in AppData only. Get your key at",
    aiModelLabel: "Select Gemini Model",
    aiCustomModelLabel: "Custom Model ID",
    aiCustomModelPh: "e.g. gemini-4-hydrogen",
    aiTestBtn: "Test Connection",
    aiTesting: "Testing...",
    aiTestOk: "Connection verified",
    aiSaveBtn: "Save Settings",
    aiSaved: "AI settings saved.",
    aiConfigured: "Configured",
    aiNotConfigured: "Not set",
    ceFormattingBtn: "Formatting",
    ceFormatAi: "AI Formatting",
    ceFormatOffline: "Offline Formatting",
    ceFormatReset: "Original Data",
    ceSaveFormattedBtn: "Save Excel",
    ceFormatDoneAi: "AI Formatting complete ({model}). Click Save Excel to export Hasil_Rekap_Bersih.xlsx.",
    ceFormatDoneOffline: "Offline Formatting complete. Click Save Excel to export Hasil_Rekap_Bersih.xlsx.",
    ceAiKeyMissing: "Google AI Studio API Key is not set yet. Please configure it in AI Model settings.",
    navSettings: "Settings",
    settingsTitle: "Application Settings",
    settingsTabAppearance: "Appearance & Language",
    settingsTabAbout: "About & Updates",
    settingsThemeMode: "Theme Mode",
    settingsAccentColor: "Dashboard Accent Color",
    settingsAccentDesc: "Pick a contrast-checked color preset across light and dark surfaces.",
    settingsLanguage: "Interface Language",
    settingsAboutDesc: "Desktop utility workbench for daily PDF, Excel, and batch file workflows.",
    settingsVersionLabel: "Installed Version",
    settingsLinksLabel: "Links",
    accentAqua: "Aqua Mint",
    accentRose: "Rose Coral",
    accentSand: "Warm Amber",
    accentSage: "Emerald Sage",
    accentViolet: "Soft Lavender",
    accentStone: "Warm Charcoal",
    settingsFontFamily: "Font Family",
    settingsFontSize: "Text Size",
    fontSystem: "System Default",
    fontJakarta: "Modern Clean",
    fontCjk: "Classic CJK",
    fontMono: "Technical Mono",
    fontSizeCompact: "Compact",
    fontSizeNormal: "Normal",
    fontSizeLarge: "Large",
    aiRefreshModelsBtn: "Refresh Models",
    aiRefreshingModels: "Refreshing...",
    aiRefreshedCount: "Loaded {count} models from API.",
    aiUsageTitle: "Today's Usage (Local)",
    aiUsageSummary: "{requests} requests · {tokens} tokens",
    aiUsageNote: "Google AI Studio has no public API for remaining project quota. Check live quota in dashboard:",
    aiOpenQuotaBtn: "Check Quota",
    aiRateLimitBadge: "Rate limited",
    aiPromptLabel: "Custom AI Prompt",
    aiPromptUsingDefault: "Default (17 Categories)",
    aiPromptUsingCustom: "Custom Active",
    aiPromptExportDefaultTitle: "Export Default Prompt (.txt)",
    aiPromptImportBtn: "Import .txt",
    aiPromptResetBtn: "Reset Default",
    aiPromptPlaceholder: "Leave empty to use the default prompt (includes BJA-BLA 17-category grouping)...",
    aiPromptHint: "Empty = default prompt. Strict JSON output schema is preserved automatically.",
    aiPromptExportedOk: "Default prompt exported to: {path}",
    aiPromptImportedOk: "Prompt loaded from .txt. Click Save to apply.",
  },
};

export function fmt(template: string, vars: Record<string, string | number>): string {
  let out = template;
  for (const [k, v] of Object.entries(vars)) {
    out = out.split(`{${k}}`).join(String(v));
  }
  return out;
}
