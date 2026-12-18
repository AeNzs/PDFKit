import { useCallback, useEffect, useState } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { check, type Update } from "@tauri-apps/plugin-updater";
import { SettingsModal } from "./components/SettingsModal";
import { Sidebar } from "./components/Sidebar";
import { TabBar } from "./components/TabBar";
import { TitleBar } from "./components/TitleBar";
import { UpdateModal } from "./components/UpdateModal";
import { loadAppPrefs, saveAppPrefs } from "./lib/appPrefs";
import { backendCall, isTauriRuntime } from "./lib/backend";
import { fmt, UI_STRINGS } from "./lib/i18n";
import { getGroupForTool, NAV_TOOLS } from "./lib/navigation";
import { selectRecentPath } from "./lib/recentPaths";
import type {
  AccentThemeId,
  AiSettings,
  AppInfo,
  FontPresetId,
  FontSizeId,
  LanguageCode,
  OpenableToolId,
  ReleaseInfo,
  SettingsTabId,
  ThemeMode,
  ToolId,
} from "./types/app";
import { BulkRenameView } from "./views/BulkRenameView";
import { ContractExtractorView } from "./views/ContractExtractorView";
import { ExcelToPdfView } from "./views/ExcelToPdfView";
import { FileMoverView } from "./views/FileMoverView";
import { FolderMergerView } from "./views/FolderMergerView";
import { HomeView } from "./views/HomeView";
import { ListExporterView } from "./views/ListExporterView";
import { LogicMapperView } from "./views/LogicMapperView";
import { PdfSignView } from "./views/PdfSignView";

const DEFAULT_AI_SETTINGS: AiSettings = {
  has_api_key: false,
  model: "gemini-3.5-flash-lite",
  available_models: [
    {
      id: "gemini-3.5-flash-lite",
      label: "Gemini 3.5 Flash-Lite",
      description: "Fastest & lowest cost for batch formatting",
    },
    {
      id: "gemini-4-hydrogen",
      label: "Gemini 4 Hydrogen",
      description: "Balanced speed & bilingual accuracy",
    },
    {
      id: "gemini-4-argon",
      label: "Gemini 4 Argon",
      description: "High reasoning accuracy for complex specs",
    },
    {
      id: "gemini-4-neon",
      label: "Gemini 4 Neon",
      description: "Frontier intelligence for difficult layouts",
    },
    {
      id: "gemma-4-31b-it",
      label: "Gemma 4 31B",
      description: "Open-weight Gemma 4 instruction model",
    },
  ],
};

export function App() {
  const [initialPrefs] = useState(() => loadAppPrefs());
  const [lang, setLang] = useState<LanguageCode>(initialPrefs.lang);
  const [theme, setTheme] = useState<ThemeMode>(initialPrefs.theme);
  const [accent, setAccent] = useState<AccentThemeId>(initialPrefs.accent);
  const [font, setFont] = useState<FontPresetId>(initialPrefs.font);
  const [fontSize, setFontSize] = useState<FontSizeId>(initialPrefs.fontSize);
  const [openTabs, setOpenTabs] = useState<OpenableToolId[]>(initialPrefs.openTabs);
  const [activeTab, setActiveTab] = useState<ToolId>(initialPrefs.activeTab);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(initialPrefs.sidebarCollapsed);
  const [pinnedTools, setPinnedTools] = useState<OpenableToolId[]>(initialPrefs.pinnedTools);

  const [aiSettings, setAiSettings] = useState<AiSettings>(DEFAULT_AI_SETTINGS);
  const [settingsModal, setSettingsModal] = useState<{ open: boolean; tab: SettingsTabId }>({
    open: false,
    tab: "appearance",
  });

  const [appInfo, setAppInfo] = useState<AppInfo>({
    version: "1.2.4",
    repo: "AeNzs/PDFKit",
    signature_config_path: "",
    signature_settings_path: "",
    logic_config_path: "",
  });

  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateToast, setUpdateToast] = useState("");
  const [nativeUpdate, setNativeUpdate] = useState<Update | null>(null);
  const [availableRelease, setAvailableRelease] = useState<ReleaseInfo | null>(null);

  const t = UI_STRINGS[lang];

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.dataset.accent = accent;
  }, [accent]);

  useEffect(() => {
    document.documentElement.dataset.font = font;
  }, [font]);

  useEffect(() => {
    document.documentElement.dataset.fontSize = fontSize;
  }, [fontSize]);

  useEffect(() => {
    saveAppPrefs({
      lang,
      theme,
      accent,
      font,
      fontSize,
      sidebarCollapsed,
      openTabs,
      activeTab,
      pinnedTools,
    });
  }, [lang, theme, accent, font, fontSize, sidebarCollapsed, openTabs, activeTab, pinnedTools]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = t.appTitle;
    if (isTauriRuntime()) {
      getCurrentWindow().setTitle(t.appTitle).catch(() => {});
    }
  }, [lang, t.appTitle]);

  const checkUpdates = useCallback(
    async (manual: boolean) => {
      if (!isTauriRuntime()) return;
      setCheckingUpdate(true);
      try {
        try {
          const update = await check();
          if (update) {
            setNativeUpdate(update);
            setAvailableRelease(null);
            return;
          }
          if (manual) {
            setUpdateToast(fmt(t.updateUpToDate, { version: appInfo.version }));
            setTimeout(() => setUpdateToast(""), 3500);
          }
          return;
        } catch {
          // Fall back to Python GitHub Releases checker when latest.json is missing or TLS proxy fails
        }

        const res = await backendCall<{
          status: "ok" | "no_release";
          release?: ReleaseInfo;
          version?: string;
        }>("updater.check");
        if (res.status === "ok" && res.release?.has_update) {
          setAvailableRelease(res.release);
          setNativeUpdate(null);
        } else if (manual) {
          setUpdateToast(
            res.status === "no_release"
              ? t.updateNoRelease
              : fmt(t.updateUpToDate, { version: appInfo.version })
          );
          setTimeout(() => setUpdateToast(""), 3500);
        }
      } catch (err) {
        if (manual) {
          setUpdateToast(err instanceof Error ? err.message : String(err));
          setTimeout(() => setUpdateToast(""), 4500);
        }
      } finally {
        setCheckingUpdate(false);
      }
    },
    [appInfo.version, t.updateNoRelease, t.updateUpToDate]
  );

  useEffect(() => {
    if (!isTauriRuntime()) return;
    backendCall<AppInfo>("app.info")
      .then((info) => setAppInfo(info))
      .catch(() => {});
    backendCall<AiSettings>("ai.load_settings")
      .then((cfg) => {
        if (cfg && cfg.model) setAiSettings(cfg);
      })
      .catch(() => {});
    const timer = setTimeout(() => {
      void checkUpdates(false);
    }, 1800);
    return () => clearTimeout(timer);
    // Run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleOpenTool = useCallback((toolId: OpenableToolId) => {
    setOpenTabs((prev) => (prev.includes(toolId) ? prev : [...prev, toolId]));
    setActiveTab(toolId);
  }, []);

  const handleCloseTab = useCallback(
    (toolId: OpenableToolId) => {
      setOpenTabs((prev) => {
        const idx = prev.indexOf(toolId);
        if (idx === -1) return prev;
        const next = prev.filter((item) => item !== toolId);
        if (activeTab === toolId) {
          const fallback = next[Math.min(idx, next.length - 1)] ?? "home";
          setActiveTab(fallback);
        }
        return next;
      });
    },
    [activeTab]
  );

  const handleCloseAllTabs = useCallback(() => {
    setOpenTabs([]);
    setActiveTab("home");
  }, []);

  const handleTogglePin = useCallback((toolId: OpenableToolId) => {
    setPinnedTools((prev) =>
      prev.includes(toolId) ? prev.filter((id) => id !== toolId) : [...prev, toolId]
    );
  }, []);

  const handleOpenRecent = useCallback(
    (historyKey: string, toolId: OpenableToolId, path: string) => {
      selectRecentPath(historyKey, path);
      handleOpenTool(toolId);
    },
    [handleOpenTool]
  );

  const openSettings = useCallback((tab: SettingsTabId = "appearance") => {
    setSettingsModal({ open: true, tab });
  }, []);

  const activeGroup = activeTab === "home" ? undefined : getGroupForTool(activeTab);
  const breadcrumbGroup = activeGroup ? activeGroup.getLabel(t) : undefined;
  const breadcrumb = activeTab === "home" ? t.navHome : NAV_TOOLS[activeTab].getLabel(t);

  return (
    <div className="h-screen w-screen flex flex-col bg-[#F8FAFC] dark:bg-[#0B1114] text-[#0F172A] dark:text-[#F1F8FA] overflow-hidden">
      <TitleBar
        t={t}
        breadcrumbGroup={breadcrumbGroup}
        breadcrumb={breadcrumb}
      />

      <div className="flex-1 min-h-0 flex">
        <Sidebar
          t={t}
          activeTab={activeTab}
          openTabs={openTabs}
          onOpenTool={handleOpenTool}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
          version={appInfo.version}
          accent={accent}
          aiSettings={aiSettings}
          onOpenSettings={openSettings}
        />

        <div className="flex-1 min-w-0 flex flex-col">
          <TabBar
            t={t}
            openTabs={openTabs}
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            onCloseTab={handleCloseTab}
            onCloseAll={handleCloseAllTabs}
          />

          <main className="flex-1 min-w-0 overflow-y-auto p-5 md:p-6">
            <div className="max-w-5xl mx-auto">
              {activeTab === "home" && (
                <HomeView
                  t={t}
                  openTabs={openTabs}
                  pinnedTools={pinnedTools}
                  accent={accent}
                  aiSettings={aiSettings}
                  onTogglePin={handleTogglePin}
                  onOpenTool={handleOpenTool}
                  onOpenRecent={handleOpenRecent}
                  onOpenSettings={openSettings}
                />
              )}

              {openTabs.map((tabId) => (
                <div key={tabId} className={activeTab === tabId ? "block" : "hidden"}>
                  {tabId === "pdf_sign" && <PdfSignView t={t} />}
                  {tabId === "excel_to_pdf" && <ExcelToPdfView t={t} />}
                  {tabId === "file_mover" && <FileMoverView t={t} />}
                  {tabId === "logic_mapper" && <LogicMapperView t={t} />}
                  {tabId === "folder_merger" && <FolderMergerView t={t} />}
                  {tabId === "list_export" && <ListExporterView t={t} />}
                  {tabId === "bulk_rename" && <BulkRenameView t={t} />}
                  {tabId === "contract_extractor" && (
                    <ContractExtractorView
                      t={t}
                      aiSettings={aiSettings}
                      onOpenAiModal={() => openSettings("ai")}
                    />
                  )}
                </div>
              ))}
            </div>
          </main>
        </div>
      </div>

      {updateToast && (
        <div className="fixed bottom-4 right-4 z-40 px-4 py-2.5 rounded-2xl border border-brand-primary/60 bg-white dark:bg-[#111A1E] shadow-lg text-xs font-medium text-[#0F172A] dark:text-[#F1F8FA]">
          {updateToast}
        </div>
      )}

      <UpdateModal
        t={t}
        open={nativeUpdate !== null || availableRelease !== null}
        currentVersion={appInfo.version}
        repo={appInfo.repo}
        nativeUpdate={nativeUpdate}
        release={availableRelease}
        onClose={() => {
          setNativeUpdate(null);
          setAvailableRelease(null);
        }}
      />

      <SettingsModal
        t={t}
        open={settingsModal.open}
        initialTab={settingsModal.tab}
        lang={lang}
        onLangChange={setLang}
        theme={theme}
        onThemeChange={setTheme}
        accent={accent}
        onAccentChange={setAccent}
        font={font}
        onFontChange={setFont}
        fontSize={fontSize}
        onFontSizeChange={setFontSize}
        aiSettings={aiSettings}
        onAiSaved={(next) => setAiSettings(next)}
        version={appInfo.version}
        repo={appInfo.repo}
        checkingUpdate={checkingUpdate}
        onCheckUpdate={() => void checkUpdates(true)}
        onClose={() => setSettingsModal((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
}

export default App;
