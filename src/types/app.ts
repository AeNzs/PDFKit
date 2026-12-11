export type LanguageCode = "id" | "zh" | "en";
export type ThemeMode = "light" | "dark";
export type ModuleId = "pdf_sign" | "file_mover" | "list_export" | "logic_mapper";

export interface AppInfo {
  version: string;
  repo: string;
  watermark: string;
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
