import { useEffect, useState } from "react";
import {
  Activity,
  Check,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Info,
  KeyRound,
  Loader2,
  Moon,
  Palette,
  RefreshCw,
  RotateCcw,
  Settings,
  Sparkles,
  Sun,
  Upload,
  X,
} from "lucide-react";
import { ACCENT_PRESETS, FONT_PRESETS, FONT_SIZE_OPTIONS } from "../lib/appPrefs";
import { backendCall, isTauriRuntime, pickFileDialog, saveFileDialog } from "../lib/backend";
import { fmt, type UiDictionary } from "../lib/i18n";
import { ToggleSwitch } from "./ToggleSwitch";
import type {
  AccentThemeId,
  AiModelOption,
  AiSettings,
  FontPresetId,
  FontSizeId,
  LanguageCode,
  SettingsTabId,
  ThemeMode,
} from "../types/app";

interface SettingsModalProps {
  t: UiDictionary;
  open: boolean;
  initialTab: SettingsTabId;
  lang: LanguageCode;
  onLangChange: (lang: LanguageCode) => void;
  theme: ThemeMode;
  onThemeChange: (theme: ThemeMode) => void;
  accent: AccentThemeId;
  onAccentChange: (accent: AccentThemeId) => void;
  font: FontPresetId;
  onFontChange: (font: FontPresetId) => void;
  fontSize: FontSizeId;
  onFontSizeChange: (size: FontSizeId) => void;
  aiSettings: AiSettings;
  onAiSaved: (next: AiSettings) => void;
  version: string;
  repo: string;
  checkingUpdate: boolean;
  onCheckUpdate: () => void;
  autoDownloadUpdate: boolean;
  onAutoDownloadUpdateChange: (val: boolean) => void;
  updateStage: "idle" | "downloading" | "ready" | "installing";
  updateDownloadPct: number;
  readyUpdateVersion: string | null;
  onInstallReadyUpdate: () => void;
  onClose: () => void;
}

const LANG_OPTIONS: { code: LanguageCode; label: string }[] = [
  { code: "id", label: "Indonesia (ID)" },
  { code: "zh", label: "简体中文 (ZH)" },
  { code: "en", label: "English (EN)" },
];

const INSTAGRAM_URL = "https://www.instagram.com/anenz2/";

function getAccentLabel(t: UiDictionary, id: AccentThemeId): string {
  switch (id) {
    case "aqua":
      return t.accentAqua;
    case "rose":
      return t.accentRose;
    case "sand":
      return t.accentSand;
    case "sage":
      return t.accentSage;
    case "violet":
      return t.accentViolet;
    case "stone":
      return t.accentStone;
  }
}

function getFontLabel(t: UiDictionary, id: FontPresetId): string {
  switch (id) {
    case "system":
      return t.fontSystem;
    case "jakarta":
      return t.fontJakarta;
    case "cjk":
      return t.fontCjk;
    case "mono":
      return t.fontMono;
  }
}

function getFontSizeLabel(t: UiDictionary, id: FontSizeId): string {
  switch (id) {
    case "compact":
      return t.fontSizeCompact;
    case "normal":
      return t.fontSizeNormal;
    case "large":
      return t.fontSizeLarge;
  }
}

export function SettingsModal({
  t,
  open,
  initialTab,
  lang,
  onLangChange,
  theme,
  onThemeChange,
  accent,
  onAccentChange,
  font,
  onFontChange,
  fontSize,
  onFontSizeChange,
  aiSettings,
  onAiSaved,
  version,
  repo,
  checkingUpdate,
  onCheckUpdate,
  autoDownloadUpdate,
  onAutoDownloadUpdateChange,
  updateStage,
  updateDownloadPct,
  readyUpdateVersion,
  onInstallReadyUpdate,
  onClose,
}: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<SettingsTabId>(initialTab);
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [models, setModels] = useState<AiModelOption[]>(aiSettings.available_models || []);
  const [selectedModel, setSelectedModel] = useState(aiSettings.model || "gemini-3.5-flash-lite");
  const [customModel, setCustomModel] = useState("");
  const [customPromptInput, setCustomPromptInput] = useState(aiSettings.custom_prompt || "");
  const [liveSettings, setLiveSettings] = useState<AiSettings>(aiSettings);
  const [refreshing, setRefreshing] = useState(false);
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ kind: "idle" | "ok" | "err"; text: string }>({
    kind: "idle",
    text: "",
  });

  useEffect(() => {
    if (!open) return;
    setActiveTab(initialTab);
    setApiKeyInput("");
    setShowKey(false);
    setLiveSettings(aiSettings);
    setModels(aiSettings.available_models || []);
    setCustomPromptInput(aiSettings.custom_prompt || "");
    const presetIds = new Set((aiSettings.available_models || []).map((m) => m.id));
    if (aiSettings.model && !presetIds.has(aiSettings.model)) {
      setSelectedModel("__custom__");
      setCustomModel(aiSettings.model);
    } else {
      setSelectedModel(aiSettings.model || "gemini-3.5-flash-lite");
      setCustomModel("");
    }
    setStatus({ kind: "idle", text: "" });

    if (isTauriRuntime()) {
      backendCall<AiSettings>("ai.load_settings")
        .then((fresh) => {
          if (!fresh) return;
          setLiveSettings(fresh);
          setModels(fresh.available_models || []);
          setCustomPromptInput(fresh.custom_prompt || "");
          onAiSaved(fresh);
        })
        .catch(() => {});
    }
  }, [open, initialTab]);

  useEffect(() => {
    if (!open) return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const effectiveModel =
    selectedModel === "__custom__"
      ? customModel.trim() || "gemini-3.5-flash-lite"
      : selectedModel;

  const openExternal = (url: string) => {
    if (isTauriRuntime()) {
      backendCall("fs.open_path", { path: url }).catch(() => {
        window.open(url, "_blank", "noopener,noreferrer");
      });
      return;
    }
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleRefreshModels = async () => {
    if (!isTauriRuntime()) {
      setStatus({
        kind: "ok",
        text: fmt(t.aiRefreshedCount || "Loaded {count} models.", { count: models.length }),
      });
      return;
    }
    setRefreshing(true);
    setStatus({ kind: "idle", text: "" });
    try {
      const next = await backendCall<AiSettings & { fetched_count?: number }>(
        "ai.refresh_models",
        { api_key: apiKeyInput.trim() || undefined }
      );
      const nextModels = next.available_models || [];
      setModels(nextModels);
      setLiveSettings(next);
      onAiSaved(next);
      if (selectedModel !== "__custom__") {
        const ids = new Set(nextModels.map((m) => m.id));
        if (!ids.has(selectedModel) && nextModels.length > 0) {
          setSelectedModel(nextModels[0].id);
        }
      }
      setStatus({
        kind: "ok",
        text: fmt(t.aiRefreshedCount || "Loaded {count} models.", {
          count: next.fetched_count ?? nextModels.length,
        }),
      });
    } catch (err) {
      setStatus({ kind: "err", text: err instanceof Error ? err.message : String(err) });
    } finally {
      setRefreshing(false);
    }
  };

  const handleTest = async () => {
    if (!isTauriRuntime()) {
      setStatus({ kind: "ok", text: `${t.aiTestOk} (${effectiveModel})` });
      return;
    }
    setTesting(true);
    setStatus({ kind: "idle", text: "" });
    try {
      const res = await backendCall<{ ok: boolean; model: string; reply: string }>(
        "ai.test_connection",
        { api_key: apiKeyInput.trim() || undefined, model: effectiveModel }
      );
      setStatus({ kind: "ok", text: `${t.aiTestOk} (${res.model})` });
    } catch (err) {
      setStatus({ kind: "err", text: err instanceof Error ? err.message : String(err) });
    } finally {
      setTesting(false);
    }
  };

  const handleExportDefaultPrompt = async () => {
    setStatus({ kind: "idle", text: "" });
    if (!isTauriRuntime()) {
      const content = liveSettings.default_prompt || "";
      const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "waresuite_default_ai_prompt.txt";
      a.click();
      URL.revokeObjectURL(url);
      setStatus({
        kind: "ok",
        text: fmt(t.aiPromptExportedOk, { path: "waresuite_default_ai_prompt.txt" }),
      });
      return;
    }
    try {
      const targetPath = await saveFileDialog(
        t.aiPromptExportDefaultTitle,
        "waresuite_default_ai_prompt.txt",
        ["txt"]
      );
      if (!targetPath) return;
      const res = await backendCall<{ path: string }>("ai.export_default_prompt_txt", {
        output_path: targetPath,
      });
      setStatus({
        kind: "ok",
        text: fmt(t.aiPromptExportedOk, { path: res.path }),
      });
    } catch (err) {
      setStatus({ kind: "err", text: err instanceof Error ? err.message : String(err) });
    }
  };

  const handleImportPromptTxt = async () => {
    setStatus({ kind: "idle", text: "" });
    if (!isTauriRuntime()) return;
    try {
      const filePath = await pickFileDialog(t.aiPromptImportBtn, ["txt"]);
      if (!filePath) return;
      const res = await backendCall<{ text: string }>("ai.import_prompt_txt", {
        path: filePath,
      });
      setCustomPromptInput(res.text || "");
      setStatus({ kind: "ok", text: t.aiPromptImportedOk });
    } catch (err) {
      setStatus({ kind: "err", text: err instanceof Error ? err.message : String(err) });
    }
  };

  const handleSaveAi = async () => {
    const cleanedPrompt = customPromptInput.trim();
    if (!isTauriRuntime()) {
      onAiSaved({
        ...aiSettings,
        has_api_key: Boolean(apiKeyInput.trim() || aiSettings.has_api_key),
        model: effectiveModel,
        custom_prompt: cleanedPrompt,
        has_custom_prompt: Boolean(cleanedPrompt),
      });
      setStatus({ kind: "ok", text: t.aiSaved });
      setTimeout(() => onClose(), 350);
      return;
    }
    setSaving(true);
    setStatus({ kind: "idle", text: "" });
    try {
      const params: Record<string, unknown> = {
        model: effectiveModel,
        custom_prompt: cleanedPrompt,
      };
      if (apiKeyInput.trim()) params.api_key = apiKeyInput.trim();
      const next = await backendCall<AiSettings>("ai.save_settings", params);
      setLiveSettings(next);
      setCustomPromptInput(next.custom_prompt || "");
      onAiSaved(next);
      setStatus({ kind: "ok", text: t.aiSaved });
      setTimeout(() => onClose(), 450);
    } catch (err) {
      setStatus({ kind: "err", text: err instanceof Error ? err.message : String(err) });
    } finally {
      setSaving(false);
    }
  };

  const usage = liveSettings.usage;
  const reqCount = usage?.requests ?? 0;
  const tokCount = usage?.total_tokens ?? 0;
  const githubOwner = (repo || "AeNzs/PDFKit").split("/")[0] || "AeNzs";
  const githubUrl = `https://github.com/${githubOwner}`;

  const tabs: { id: SettingsTabId; label: string; icon: typeof Palette }[] = [
    { id: "appearance", label: t.settingsTabAppearance, icon: Palette },
    { id: "ai", label: t.navAiModel, icon: Sparkles },
    { id: "about", label: t.settingsTabAbout, icon: Info },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t.settingsTitle}
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-white dark:bg-[#111A1E] shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#142025] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-brand-soft dark:bg-brand-dark-soft text-brand-ink dark:text-brand-primary flex items-center justify-center shrink-0">
              <Settings className="w-4 h-4" />
            </div>
            <h2 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F8FA] truncate">
              {t.settingsTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-xl text-[#475569] dark:text-[#94B4BC] hover:bg-[#E2E8F0] dark:hover:bg-[#1E2D33]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 pt-3 pb-2 border-b border-[#E2E8F0] dark:border-[#1E2D33] flex items-center gap-1.5 overflow-x-auto">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                  active
                    ? "bg-brand-soft text-[#0F172A] dark:bg-brand-dark-soft dark:text-brand-primary shadow-xs"
                    : "text-[#475569] dark:text-[#94B4BC] hover:bg-brand-tint/45 dark:hover:bg-brand-dark-hover"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="p-5 space-y-5 text-xs overflow-y-auto flex-1">
          {activeTab === "appearance" && (
            <>
              <div className="space-y-2">
                <div className="font-semibold text-[#0F172A] dark:text-[#F1F8FA]">
                  {t.settingsAccentColor}
                </div>
                <p className="text-[11px] text-[#475569] dark:text-[#94B4BC]">
                  {t.settingsAccentDesc}
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {ACCENT_PRESETS.map((preset) => {
                    const selected = accent === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => onAccentChange(preset.id)}
                        className={`p-2.5 rounded-xl border text-left transition-all flex flex-col gap-2 ${
                          selected
                            ? "border-brand-primary bg-brand-tint/40 dark:bg-brand-dark-soft ring-1 ring-brand-primary/60"
                            : "border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] hover:border-brand-primary/60"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <div className="flex items-center gap-1">
                            <span
                              className="w-4 h-4 rounded-full border border-black/10"
                              style={{ backgroundColor: preset.primary }}
                            />
                            <span
                              className="w-3 h-3 rounded-full border border-black/10"
                              style={{ backgroundColor: preset.soft }}
                            />
                          </div>
                          {selected && (
                            <Check className="w-3.5 h-3.5 text-brand-ink dark:text-brand-primary shrink-0" />
                          )}
                        </div>
                        <span className="text-[11px] font-semibold text-[#0F172A] dark:text-[#F1F8FA] truncate">
                          {getAccentLabel(t, preset.id)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <div className="font-semibold text-[#0F172A] dark:text-[#F1F8FA]">
                  {t.settingsThemeMode}
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => onThemeChange("light")}
                    className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border text-left transition-all ${
                      theme === "light"
                        ? "border-brand-primary bg-brand-tint/45 dark:bg-brand-dark-soft text-[#0F172A] dark:text-[#F1F8FA] ring-1 ring-brand-primary/60 font-semibold"
                        : "border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] text-[#475569] dark:text-[#94B4BC]"
                    }`}
                  >
                    <Sun className="w-4 h-4 shrink-0 text-amber-500" />
                    <span>{t.themeLight}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onThemeChange("dark")}
                    className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border text-left transition-all ${
                      theme === "dark"
                        ? "border-brand-primary bg-brand-tint/45 dark:bg-brand-dark-soft text-[#0F172A] dark:text-[#F1F8FA] ring-1 ring-brand-primary/60 font-semibold"
                        : "border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] text-[#475569] dark:text-[#94B4BC]"
                    }`}
                  >
                    <Moon className="w-4 h-4 shrink-0 text-brand-ink dark:text-brand-primary" />
                    <span>{t.themeDark}</span>
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <div className="font-semibold text-[#0F172A] dark:text-[#F1F8FA]">
                  {t.settingsFontFamily}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {FONT_PRESETS.map((preset) => {
                    const selected = font === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => onFontChange(preset.id)}
                        className={`px-3 py-2.5 rounded-xl border text-left transition-all flex items-center justify-between gap-2 ${
                          selected
                            ? "border-brand-primary bg-brand-tint/40 dark:bg-brand-dark-soft ring-1 ring-brand-primary/60"
                            : "border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] hover:border-brand-primary/60"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F8FA] truncate">
                            {getFontLabel(t, preset.id)}
                          </div>
                          <div
                            className="text-[11px] text-[#475569] dark:text-[#94B4BC] truncate mt-0.5"
                            style={{ fontFamily: preset.family }}
                          >
                            Aa 仓套件 123
                          </div>
                        </div>
                        {selected && (
                          <Check className="w-3.5 h-3.5 text-brand-ink dark:text-brand-primary shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <div className="font-semibold text-[#0F172A] dark:text-[#F1F8FA]">
                  {t.settingsFontSize}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {FONT_SIZE_OPTIONS.map((sizeId) => {
                    const active = fontSize === sizeId;
                    return (
                      <button
                        key={sizeId}
                        type="button"
                        onClick={() => onFontSizeChange(sizeId)}
                        className={`px-3 py-2 rounded-xl border text-center font-semibold transition-all ${
                          active
                            ? "border-brand-primary bg-brand-soft text-[#0F172A] dark:bg-brand-dark-soft dark:text-brand-primary"
                            : "border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] text-[#475569] dark:text-[#94B4BC] hover:border-brand-primary/60"
                        }`}
                      >
                        {getFontSizeLabel(t, sizeId)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <div className="font-semibold text-[#0F172A] dark:text-[#F1F8FA]">
                  {t.settingsLanguage}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {LANG_OPTIONS.map((item) => {
                    const active = lang === item.code;
                    return (
                      <button
                        key={item.code}
                        type="button"
                        onClick={() => onLangChange(item.code)}
                        className={`px-3 py-2 rounded-xl border text-center font-semibold transition-all ${
                          active
                            ? "border-brand-primary bg-brand-soft text-[#0F172A] dark:bg-brand-dark-soft dark:text-brand-primary"
                            : "border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] text-[#475569] dark:text-[#94B4BC] hover:border-brand-primary/60"
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {activeTab === "ai" && (
            <>
              <div>
                <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F8FA]">
                  {t.aiModalTitle}
                </h3>
                <p className="text-[11px] text-[#475569] dark:text-[#94B4BC] mt-0.5">
                  {t.aiModalDesc}
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="font-semibold text-[#0F172A] dark:text-[#F1F8FA] flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-brand-ink dark:text-brand-primary" />
                    <span>{t.aiApiKeyLabel}</span>
                  </label>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${
                      liveSettings.has_api_key
                        ? "bg-[#B6F2D1] text-[#064E3B]"
                        : "bg-[#F1F5F9] text-[#475569] dark:bg-brand-dark-hover dark:text-[#94B4BC]"
                    }`}
                  >
                    {liveSettings.has_api_key
                      ? `${t.aiConfigured}${liveSettings.api_key_masked ? ` (${liveSettings.api_key_masked})` : ""}`
                      : t.aiNotConfigured}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type={showKey ? "text" : "password"}
                    value={apiKeyInput}
                    onChange={(e) => setApiKeyInput(e.target.value)}
                    placeholder={
                      liveSettings.has_api_key
                        ? `${liveSettings.api_key_masked || "••••••••"} (${t.aiApiKeyPh})`
                        : t.aiApiKeyPh
                    }
                    className="flex-1 min-w-0 px-3 py-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] text-xs font-mono text-[#0F172A] dark:text-[#F1F8FA] focus:outline-none focus:ring-2 focus:ring-brand-primary"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey((v) => !v)}
                    aria-label={showKey ? "Hide API key" : "Show API key"}
                    className="p-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#162228] text-[#475569] dark:text-[#94B4BC] hover:border-brand-primary"
                  >
                    {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                <p className="text-[11px] text-[#475569] dark:text-[#94B4BC]">
                  {t.aiApiKeyHint}{" "}
                  <button
                    type="button"
                    onClick={() => openExternal("https://aistudio.google.com/apikey")}
                    className="font-semibold text-brand-ink dark:text-brand-primary hover:underline"
                  >
                    aistudio.google.com/apikey
                  </button>
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="font-semibold text-[#0F172A] dark:text-[#F1F8FA]">
                    {t.aiModelLabel}
                  </label>
                  <button
                    type="button"
                    disabled={refreshing || testing || saving}
                    onClick={() => void handleRefreshModels()}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#162228] text-[#0F172A] dark:text-brand-primary hover:border-brand-primary disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3 h-3 ${refreshing ? "animate-spin" : ""}`} />
                    <span>{refreshing ? t.aiRefreshingModels : t.aiRefreshModelsBtn}</span>
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-2 max-h-52 overflow-y-auto pr-0.5">
                  {models.map((m) => {
                    const active = selectedModel === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setSelectedModel(m.id)}
                        className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-left transition-all ${
                          active
                            ? "border-brand-primary bg-brand-tint/45 dark:bg-brand-dark-soft text-[#0F172A] dark:text-[#F1F8FA] ring-1 ring-brand-primary/60"
                            : "border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] hover:border-brand-primary/70"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="font-semibold flex items-center gap-2 flex-wrap">
                            <span>{m.label}</span>
                            <span className="font-mono text-[10.5px] opacity-70">{m.id}</span>
                          </div>
                          <div className="text-[11px] text-[#475569] dark:text-[#94B4BC] truncate">
                            {m.description}
                          </div>
                        </div>
                        {active && (
                          <CheckCircle2 className="w-4 h-4 text-brand-ink dark:text-brand-primary shrink-0" />
                        )}
                      </button>
                    );
                  })}

                  <div
                    onClick={() => setSelectedModel("__custom__")}
                    className={`px-3 py-2.5 rounded-xl border cursor-pointer transition-all space-y-2 ${
                      selectedModel === "__custom__"
                        ? "border-brand-primary bg-brand-tint/35 dark:bg-brand-dark-soft"
                        : "border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619]"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#0F172A] dark:text-[#F1F8FA]">
                        {t.aiCustomModelLabel}
                      </span>
                      {selectedModel === "__custom__" && (
                        <CheckCircle2 className="w-4 h-4 text-brand-ink dark:text-brand-primary" />
                      )}
                    </div>
                    {selectedModel === "__custom__" && (
                      <input
                        type="text"
                        value={customModel}
                        onChange={(e) => setCustomModel(e.target.value)}
                        placeholder={t.aiCustomModelPh}
                        className="w-full px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#1E2D33] bg-white dark:bg-[#111A1E] font-mono text-xs"
                      />
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 min-w-0">
                    <label className="font-semibold text-[#0F172A] dark:text-[#F1F8FA] flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-brand-ink dark:text-brand-primary" />
                      <span>{t.aiPromptLabel}</span>
                    </label>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${
                        customPromptInput.trim()
                          ? "bg-brand-soft text-[#0F172A] dark:bg-brand-dark-soft dark:text-brand-primary"
                          : "bg-[#F1F5F9] text-[#475569] dark:bg-brand-dark-hover dark:text-[#94B4BC]"
                      }`}
                    >
                      {customPromptInput.trim() ? t.aiPromptUsingCustom : t.aiPromptUsingDefault}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={saving || testing}
                      onClick={() => void handleExportDefaultPrompt()}
                      title={t.aiPromptExportDefaultTitle}
                      aria-label={t.aiPromptExportDefaultTitle}
                      className="w-7 h-7 inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#162228] text-[#0F172A] dark:text-brand-primary hover:border-brand-primary disabled:opacity-50"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={saving || testing}
                      onClick={() => void handleImportPromptTxt()}
                      className="inline-flex items-center gap-1.5 px-2.5 h-7 rounded-lg text-[11px] font-semibold border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#162228] text-[#0F172A] dark:text-brand-primary hover:border-brand-primary disabled:opacity-50"
                    >
                      <Upload className="w-3 h-3" />
                      <span>{t.aiPromptImportBtn}</span>
                    </button>
                    {customPromptInput.trim() && (
                      <button
                        type="button"
                        disabled={saving || testing}
                        onClick={() => setCustomPromptInput("")}
                        title={t.aiPromptResetBtn}
                        aria-label={t.aiPromptResetBtn}
                        className="w-7 h-7 inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#162228] text-[#475569] dark:text-[#94B4BC] hover:border-brand-primary hover:text-[#0F172A] dark:hover:text-[#F1F8FA] disabled:opacity-50"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <textarea
                  rows={4}
                  value={customPromptInput}
                  onChange={(e) => setCustomPromptInput(e.target.value)}
                  placeholder={t.aiPromptPlaceholder}
                  className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] text-[11.5px] leading-relaxed text-[#0F172A] dark:text-[#F1F8FA] focus:outline-none focus:ring-2 focus:ring-brand-primary resize-y"
                />
                <p className="text-[11px] text-[#475569] dark:text-[#94B4BC]">
                  {t.aiPromptHint}
                </p>
              </div>

              <div className="rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] p-3 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-semibold text-[#0F172A] dark:text-[#F1F8FA]">
                    <Activity className="w-3.5 h-3.5 text-brand-ink dark:text-brand-primary" />
                    <span>{t.aiUsageTitle}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {usage?.last_rate_limit && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200">
                        {t.aiRateLimitBadge}
                      </span>
                    )}
                    <span className="font-mono text-[11px] font-semibold text-brand-ink dark:text-brand-primary">
                      {fmt(t.aiUsageSummary, {
                        requests: reqCount,
                        tokens: tokCount.toLocaleString(),
                      })}
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 text-[11px] text-[#475569] dark:text-[#94B4BC]">
                  <span className="leading-snug">{t.aiUsageNote}</span>
                  <button
                    type="button"
                    onClick={() => openExternal("https://aistudio.google.com/usage")}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-brand-soft/75 dark:bg-brand-dark-soft text-[#0F172A] dark:text-brand-primary hover:bg-brand-soft shrink-0 whitespace-nowrap"
                  >
                    <span>{t.aiOpenQuotaBtn}</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {status.text && (
                <div
                  className={`px-3 py-2 rounded-xl border text-xs font-medium ${
                    status.kind === "ok"
                      ? "bg-[#B6F2D1]/70 border-[#86E3B4] text-[#064E3B] dark:bg-[#10382C] dark:border-[#1B5744] dark:text-[#B6F2D1]"
                      : "bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-200"
                  }`}
                >
                  {status.text}
                </div>
              )}
            </>
          )}

          {activeTab === "about" && (
            <div className="space-y-4">
              <div className="flex items-center gap-3.5 p-4 rounded-2xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619]">
                <img
                  src="/applogo.png"
                  alt={t.appTitle}
                  width={44}
                  height={44}
                  className="w-11 h-11 rounded-xl object-contain shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-[#0F172A] dark:text-[#F1F8FA]">
                    {t.appTitle}
                  </div>
                  <p className="text-[11px] text-[#475569] dark:text-[#94B4BC] mt-0.5 leading-relaxed">
                    {t.settingsAboutDesc}
                  </p>
                </div>
              </div>

              <div className="space-y-2.5 px-4 py-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619]">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] text-[#475569] dark:text-[#94B4BC]">
                      {t.settingsVersionLabel}
                    </div>
                    <div className="text-xs font-bold font-mono text-[#0F172A] dark:text-[#F1F8FA]">
                      v{version}
                    </div>
                  </div>
                  {updateStage === "ready" && readyUpdateVersion ? (
                    <button
                      type="button"
                      onClick={onInstallReadyUpdate}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#B6F2D1] text-[#064E3B] dark:bg-[#10382C] dark:text-[#B6F2D1] border border-[#86E3B4] dark:border-[#1D6B52] hover:brightness-95"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{t.updateBtnYesInstall}</span>
                    </button>
                  ) : updateStage === "installing" ? (
                    <button
                      type="button"
                      disabled
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-brand-primary text-[#0F172A] opacity-60"
                    >
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>{t.updateInstalling}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={checkingUpdate || updateStage === "downloading"}
                      onClick={onCheckUpdate}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-brand-primary hover:bg-brand-primary-hover text-[#0F172A] disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${checkingUpdate ? "animate-spin" : ""}`}
                      />
                      <span>{checkingUpdate ? t.btnCheckingUpdate : t.btnCheckUpdate}</span>
                    </button>
                  )}
                </div>

                {updateStage === "downloading" && (
                  <div className="space-y-1">
                    <div className="text-[11px] text-[#475569] dark:text-[#94B4BC]">
                      {fmt(t.updateDownloadingBg, {
                        version: readyUpdateVersion || "",
                        pct: updateDownloadPct,
                      })}
                    </div>
                    <div className="h-1.5 rounded-full bg-[#E2E8F0] dark:bg-[#1E2D33] overflow-hidden">
                      <div
                        className="h-full bg-brand-primary transition-all duration-200"
                        style={{ width: `${updateDownloadPct}%` }}
                      />
                    </div>
                  </div>
                )}

                <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#1E2D33]">
                  <ToggleSwitch
                    checked={autoDownloadUpdate}
                    onChange={onAutoDownloadUpdateChange}
                    label={t.updateAutoDownloadLabel}
                    description={t.updateAutoDownloadHint}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="font-semibold text-[#0F172A] dark:text-[#F1F8FA]">
                  {t.settingsLinksLabel}
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => openExternal(githubUrl)}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl font-semibold border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] hover:border-brand-primary"
                  >
                    <span>GitHub ({githubOwner})</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openExternal(INSTAGRAM_URL)}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl font-semibold border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] hover:border-brand-primary"
                  >
                    <span>Instagram (@anenz2)</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#142025] flex items-center justify-between gap-2">
          {activeTab === "ai" ? (
            <>
              <button
                type="button"
                disabled={testing || saving}
                onClick={() => void handleTest()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-[#E2E8F0] dark:border-[#1E2D33] bg-white dark:bg-[#111A1E] hover:border-brand-primary disabled:opacity-50"
              >
                {testing ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5 text-brand-ink dark:text-brand-primary" />
                )}
                <span>{testing ? t.aiTesting : t.aiTestBtn}</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-[#E2E8F0] dark:border-[#1E2D33] hover:bg-[#E2E8F0]/50 dark:hover:bg-[#1E2D33]"
                >
                  {t.ceModalCancel}
                </button>
                <button
                  type="button"
                  disabled={saving || testing}
                  onClick={() => void handleSaveAi()}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-brand-primary hover:bg-brand-primary-hover text-[#0F172A] disabled:opacity-50"
                >
                  {t.aiSaveBtn}
                </button>
              </div>
            </>
          ) : (
            <div className="ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-brand-primary hover:bg-brand-primary-hover text-[#0F172A]"
              >
                {t.ceModalCancel}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
