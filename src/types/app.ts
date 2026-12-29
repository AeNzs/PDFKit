export type LanguageCode = "id" | "zh" | "en";
export type ThemeMode = "light" | "dark";
export type AccentThemeId = "aqua" | "rose" | "sand" | "sage" | "violet" | "stone";
export type FontPresetId = "system" | "jakarta" | "cjk" | "mono";
export type FontSizeId = "compact" | "normal" | "large";
export type SettingsTabId = "appearance" | "ai" | "about";
export type ToolId =
  | "home"
  | "pdf_sign"
  | "excel_to_pdf"
  | "file_mover"
  | "logic_mapper"
  | "folder_merger"
  | "list_export"
  | "bulk_rename"
  | "contract_extractor";
export type OpenableToolId = Exclude<ToolId, "home">;
export type NavGroupId = "pdf_tools" | "file_organizer" | "file_utilities";

export interface SplitMappingRow {
  id: string;
  keyword: string;
  filename: string;
}

export interface MoveMappingRow {
  id: string;
  item_name: string;
  folder_name: string;
  item_type: "auto" | "file" | "folder";
}

export type RenameTargetType = "files" | "folders" | "both";

export interface RenameMappingRow {
  id: string;
  old_name: string;
  new_name: string;
}

export interface RenameEntry {
  row: number;
  old_name: string;
  new_name: string;
  matched_path: string;
  rel_dir: string;
  target_path: string;
  resolved_old_name: string;
  resolved_new_name: string;
  status: string;
  error_message: string;
  item_type?: "file" | "folder" | string;
}

export interface UndoRenameRecord {
  from: string;
  to: string;
  item_type?: "file" | "folder" | string;
}

export interface MergeExtensionStat {
  ext: string;
  count: number;
}

export interface MergeFolderStat {
  path: string;
  name: string;
  exists: boolean;
  file_count: number;
}

export interface MergeScanResult {
  extensions: MergeExtensionStat[];
  folder_stats: MergeFolderStat[];
  total_files: number;
}

export interface MergeFileEntry {
  source_folder: string;
  source_path: string;
  rel_path: string;
  file_name: string;
  extension: string;
  size_bytes: number;
  dest_name: string;
  dest_path: string;
  status: string;
  error_message: string;
}

export interface ExcelPaperPreset {
  id: string;
  name: string;
  width_mm: number;
  height_mm: number;
}

export interface CustomPaperLayout {
  id: string;
  name: string;
  width_mm: number;
  height_mm: number;
  orientation: "portrait" | "landscape";
  margin_preset: "normal" | "narrow" | "wide" | "custom";
  margin_top_mm: number;
  margin_bottom_mm: number;
  margin_left_mm: number;
  margin_right_mm: number;
  fit_mode: "fit_cols" | "fit_page" | "actual" | "custom_scale";
  scale_percent: number;
  center_h: boolean;
  center_v: boolean;
  gridlines: boolean;
}

export interface ExcelPdfOptions {
  paper_id: string;
  orientation: "portrait" | "landscape";
  margin_preset: "normal" | "narrow" | "wide" | "custom";
  margin_top_mm: number;
  margin_bottom_mm: number;
  margin_left_mm: number;
  margin_right_mm: number;
  fit_mode: "fit_cols" | "fit_page" | "actual" | "custom_scale";
  scale_percent: number;
  center_h: boolean;
  center_v: boolean;
  gridlines: boolean;
  sheet_mode: "all" | "active" | "selected";
  selected_sheets: string[];
}

export interface ExcelPreviewPageData {
  file_name: string;
  page_index: number;
  page_count: number;
  page_width_mm: number;
  page_height_mm: number;
  zoom: number;
  engine_label: string;
  image_data_url: string;
}

export interface AppInfo {
  version: string;
  repo: string;
  signature_config_path: string;
  signature_settings_path: string;
  logic_config_path: string;
}

export interface SignatureRule {
  enabled: boolean;
  base: "text" | "coordinate" | string;
  anchor: string;
  image: string;
  offset_x: number;
  offset_y: number;
  width: number;
  height: number;
  page: string;
}

export interface StoredSignature {
  name: string;
  path: string;
  size_bytes: number;
  data_url: string;
}

export interface PdfOverlayRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PdfPreviewOverlay {
  index: number;
  enabled: boolean;
  base: string;
  anchor: string;
  image: string;
  offset_x: number;
  offset_y: number;
  width: number;
  height: number;
  page_matches: boolean;
  status: "disabled" | "page_skip" | "coord" | "matched" | "unmatched";
  anchor_rect: PdfOverlayRect | null;
  pdf_rect: PdfOverlayRect | null;
}

export interface PdfPreviewPageData {
  pdf_path: string;
  pdf_name: string;
  page_index: number;
  page_count: number;
  page_width_pt: number;
  page_height_pt: number;
  zoom: number;
  image_data_url: string;
  overlays: PdfPreviewOverlay[];
  sig_images: Record<string, string>;
}

export interface MoveEntry {
  row: number;
  item_name: string;
  item_type: "file" | "folder" | string;
  folder_name: string;
  source_path: string;
  dest_folder: string;
  exists: boolean;
  status: "ready" | "missing" | "moved" | "error" | string;
  error_message: string;
}

export interface LogicAliasRule {
  enabled: boolean;
  match_code: string;
  pt_name: string;
}

export interface LogicSourceRule {
  enabled: boolean;
  name: string;
  source_dir: string;
  action: "copy" | "move" | string;
  match_mode: "token" | "contains" | "regex" | string;
  file_pattern: string;
  include_subfolders: boolean;
  conflict: "skip" | "overwrite" | string;
}

export interface LogicConfig {
  work_mode: "create_from_files" | "existing_folders" | string;
  month_label: string;
  folder_template: string;
  file_fallback_regex: string;
  ignore_keys: string;
  target_regex: string;
  target_scan: "folder" | "files" | "both" | string;
  aliases: LogicAliasRule[];
  rules: LogicSourceRule[];
}

export interface LogicMatchEntry {
  folder_name: string;
  folder_path: string;
  key: string;
  rule_name: string;
  action: string;
  conflict: string;
  source_path: string;
  file_name: string;
  status: string;
  error_message: string;
}

export interface ReleaseInfo {
  version: string;
  tag_name: string;
  title: string;
  notes: string;
  html_url: string;
  download_url: string | null;
  asset_name: string;
  asset_size: number;
  has_update: boolean;
}

export type ContractFieldSourceType =
  | "table_col"
  | "doc_field"
  | "filename_regex"
  | "filename";

export interface ContractFieldRule {
  id: string;
  label: string;
  enabled: boolean;
  required: boolean;
  source_type: ContractFieldSourceType;
  keywords: string[];
  pattern: string;
  default_value: string;
}

export interface ContractExtractorConfig {
  header_detect_keywords: string[];
  row_number_keywords: string[];
  stop_keywords: string[];
  dedup_enabled: boolean;
  dedup_field_label: string;
  dedup_keep: "first" | "last";
  scan_subfolders: boolean;
  all_sheets: boolean;
  flatten_newlines: boolean;
  ignore_yellow_rows: boolean;
  exclude_prefixes: string[];
  output_filename: string;
  fields: ContractFieldRule[];
}

export interface ContractFileLog {
  time: string;
  file: string;
  status: "SUKSES" | "WARNING" | "ERROR" | string;
  item_count: number;
  error_message: string;
}

export interface ContractExtractSummary {
  total_files: number;
  success_files: number;
  warning_files: number;
  error_files: number;
  raw_items: number;
  final_items: number;
  duplicates_removed: number;
  yellow_skipped?: number;
}

export interface ContractExtractResult {
  columns: string[];
  rows: Record<string, string>[];
  logs: ContractFileLog[];
  summary: ContractExtractSummary;
  output_path: string | null;
}

export interface ContractSampleHeaderInfo {
  col_index: number;
  col_letter: string;
  text: string;
}

export interface ContractSampleInspectResult {
  ok: boolean;
  file_name: string;
  sheet_name: string;
  sheet_names: string[];
  header_row: number | null;
  detected_headers: ContractSampleHeaderInfo[];
  top_lines: string[];
}

export interface UndoMoveRecord {
  from: string;
  to: string;
  item_type?: string;
  created_dir?: string;
}

export interface UndoLogicRecord {
  action: "move" | "copy" | string;
  from: string;
  to?: string;
  created_dir?: string;
}

export interface RenamePatternRules {
  find_text: string;
  replace_text: string;
  case_sensitive: boolean;
  prefix: string;
  suffix: string;
  case_mode: "none" | "upper" | "lower" | "title";
  numbering_enabled: boolean;
  numbering_position: "prefix" | "suffix";
  numbering_start: number;
  numbering_pad: number;
  numbering_sep: string;
  filter_ext: string;
}

export interface AuditDocRule {
  label: string;
  keywords: string[];
  extensions: string[];
  exclude_keywords: string[];
}

export interface AuditDocCheck {
  found: boolean;
  matches: string[];
}

export interface AuditFolderRow {
  folder_name: string;
  folder_path: string;
  file_count: number;
  status: "complete" | "incomplete" | string;
  checks: Record<string, AuditDocCheck>;
  missing_docs: string[];
}

export interface AuditCompletenessResult {
  required_docs: string[];
  rules?: AuditDocRule[];
  folders: AuditFolderRow[];
  summary: {
    total_folders: number;
    complete_folders: number;
    incomplete_folders: number;
  };
}

export interface AiModelOption {
  id: string;
  label: string;
  description: string;
}

export interface AiDailyUsage {
  date: string;
  requests: number;
  input_tokens: number;
  output_tokens: number;
  total_tokens: number;
  last_rate_limit?: string;
}

export interface AiSettings {
  api_key?: string;
  api_key_masked?: string;
  has_api_key: boolean;
  model: string;
  available_models: AiModelOption[];
  models_refreshed_at?: string;
  custom_prompt?: string;
  has_custom_prompt?: boolean;
  default_prompt?: string;
  usage?: AiDailyUsage;
}

export type ContractFormatMode = "raw" | "offline" | "ai";

export interface ContractFormatResult {
  columns: string[];
  rows: Record<string, string>[];
  mode: "offline" | "ai" | string;
  model: string;
}
