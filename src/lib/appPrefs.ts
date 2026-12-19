import { NAV_TOOLS } from "./navigation";
import type {
  AccentThemeId,
  FontPresetId,
  FontSizeId,
  LanguageCode,
  OpenableToolId,
  ThemeMode,
  ToolId,
} from "../types/app";

const APP_PREFS_STORAGE_KEY = "waresuite_prefs_v1";

export interface AccentPreset {
  id: AccentThemeId;
  primary: string;
  soft: string;
  tint: string;
  ink: string;
}

export const ACCENT_PRESETS: AccentPreset[] = [
  { id: "aqua", primary: "#85D1DB", soft: "#B3EBF2", tint: "#C9FDF2", ink: "#0F766E" },
  { id: "rose", primary: "#F5A3B7", soft: "#FBCFE8", tint: "#FCE7F3", ink: "#BE185D" },
  { id: "sand", primary: "#F2C078", soft: "#FDE6B8", tint: "#FEF3C7", ink: "#B45309" },
  { id: "sage", primary: "#82D4A6", soft: "#BBF7D0", tint: "#DCFCE7", ink: "#15803D" },
  { id: "violet", primary: "#C4B5FD", soft: "#DDD6FE", tint: "#EDE9FE", ink: "#6D28D9" },
  { id: "stone", primary: "#D6D3D1", soft: "#E7E5E4", tint: "#F5F5F4", ink: "#44403C" },
];

export interface FontPreset {
  id: FontPresetId;
  family: string;
}

export const FONT_PRESETS: FontPreset[] = [
  {
    id: "system",
    family: '"Segoe UI Variable Text", "Segoe UI", "Microsoft YaHei UI", system-ui, sans-serif',
  },
  {
    id: "jakarta",
    family: '"Plus Jakarta Sans", "Microsoft YaHei UI", "PingFang SC", system-ui, sans-serif',
  },
  {
    id: "cjk",
    family: '"Microsoft YaHei UI", "Microsoft YaHei", "DengXian", "Segoe UI", sans-serif',
  },
  {
    id: "mono",
    family: '"Cascadia Mono", "Cascadia Code", "Consolas", "Microsoft YaHei UI", monospace',
  },
];

export const FONT_SIZE_OPTIONS: FontSizeId[] = ["compact", "normal", "large"];

const VALID_ACCENTS = new Set<AccentThemeId>(ACCENT_PRESETS.map((p) => p.id));
const VALID_FONTS = new Set<FontPresetId>(FONT_PRESETS.map((p) => p.id));
const VALID_FONT_SIZES = new Set<FontSizeId>(FONT_SIZE_OPTIONS);
const VALID_LANGS = new Set<LanguageCode>(["id", "zh", "en"]);
const VALID_THEMES = new Set<ThemeMode>(["light", "dark"]);

export interface AppPreferences {
  lang: LanguageCode;
  theme: ThemeMode;
  accent: AccentThemeId;
  font: FontPresetId;
  fontSize: FontSizeId;
  sidebarCollapsed: boolean;
  openTabs: OpenableToolId[];
  activeTab: ToolId;
  pinnedTools: OpenableToolId[];
  autoDownloadUpdate: boolean;
}

export const DEFAULT_APP_PREFS: AppPreferences = {
  lang: "id",
  theme: "light",
  accent: "aqua",
  font: "system",
  fontSize: "normal",
  sidebarCollapsed: false,
  openTabs: ["pdf_sign"],
  activeTab: "pdf_sign",
  pinnedTools: [],
  autoDownloadUpdate: true,
};

function isValidOpenableTool(val: unknown): val is OpenableToolId {
  return typeof val === "string" && Object.prototype.hasOwnProperty.call(NAV_TOOLS, val);
}

export function loadAppPrefs(): AppPreferences {
  try {
    const raw = window.localStorage.getItem(APP_PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_APP_PREFS;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object") return DEFAULT_APP_PREFS;

    const lang = VALID_LANGS.has(parsed.lang as LanguageCode)
      ? (parsed.lang as LanguageCode)
      : DEFAULT_APP_PREFS.lang;
    const theme = VALID_THEMES.has(parsed.theme as ThemeMode)
      ? (parsed.theme as ThemeMode)
      : DEFAULT_APP_PREFS.theme;
    const rawAccent = parsed.accent === "ocean" ? "aqua" : parsed.accent === "graphite" ? "stone" : parsed.accent;
    const accent = VALID_ACCENTS.has(rawAccent as AccentThemeId)
      ? (rawAccent as AccentThemeId)
      : DEFAULT_APP_PREFS.accent;
    const font = VALID_FONTS.has(parsed.font as FontPresetId)
      ? (parsed.font as FontPresetId)
      : DEFAULT_APP_PREFS.font;
    const fontSize = VALID_FONT_SIZES.has(parsed.fontSize as FontSizeId)
      ? (parsed.fontSize as FontSizeId)
      : DEFAULT_APP_PREFS.fontSize;
    const sidebarCollapsed =
      typeof parsed.sidebarCollapsed === "boolean"
        ? parsed.sidebarCollapsed
        : DEFAULT_APP_PREFS.sidebarCollapsed;

    const openTabs = Array.isArray(parsed.openTabs)
      ? Array.from(new Set(parsed.openTabs.filter(isValidOpenableTool)))
      : DEFAULT_APP_PREFS.openTabs;

    const pinnedTools = Array.isArray(parsed.pinnedTools)
      ? Array.from(new Set(parsed.pinnedTools.filter(isValidOpenableTool)))
      : DEFAULT_APP_PREFS.pinnedTools;

    const autoDownloadUpdate =
      typeof parsed.autoDownloadUpdate === "boolean"
        ? parsed.autoDownloadUpdate
        : DEFAULT_APP_PREFS.autoDownloadUpdate;

    let activeTab: ToolId = DEFAULT_APP_PREFS.activeTab;
    if (parsed.activeTab === "home") {
      activeTab = "home";
    } else if (isValidOpenableTool(parsed.activeTab)) {
      activeTab = parsed.activeTab;
      if (!openTabs.includes(activeTab)) {
        openTabs.push(activeTab);
      }
    } else if (openTabs.length > 0) {
      activeTab = openTabs[0];
    } else {
      activeTab = "home";
    }

    return {
      lang,
      theme,
      accent,
      font,
      fontSize,
      sidebarCollapsed,
      openTabs,
      activeTab,
      pinnedTools,
      autoDownloadUpdate,
    };
  } catch {
    return DEFAULT_APP_PREFS;
  }
}

export function saveAppPrefs(prefs: AppPreferences): void {
  try {
    window.localStorage.setItem(APP_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}
