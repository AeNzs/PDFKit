import { useCallback, useEffect, useState } from "react";
import { Sidebar } from "./components/Sidebar";
import { TitleBar } from "./components/TitleBar";
import { UpdateModal } from "./components/UpdateModal";
import { backendCall, isTauriRuntime } from "./lib/backend";
import { fmt, UI_STRINGS } from "./lib/i18n";
import type { AppInfo, LanguageCode, ModuleId, ReleaseInfo, ThemeMode } from "./types/app";
import { FileMoverView } from "./views/FileMoverView";
import { ListExporterView } from "./views/ListExporterView";
import { LogicMapperView } from "./views/LogicMapperView";
import { PdfSignView } from "./views/PdfSignView";

export function App() {
  const [lang, setLang] = useState<LanguageCode>("id");
  const [theme, setTheme] = useState<ThemeMode>("light");
  const [activeModule, setActiveModule] = useState<ModuleId>("pdf_sign");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const [appInfo, setAppInfo] = useState<AppInfo>({
    version: "1.2.2",
    repo: "AeNzs/PDFKit",
    watermark: "by 许开能",
    signature_config_path: "",
    signature_settings_path: "",
    logic_config_path: "",
  });

  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateToast, setUpdateToast] = useState("");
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
    document.documentElement.lang = lang;
  }, [lang]);

  const checkUpdates = useCallback(
    async (manual: boolean) => {
      if (!isTauriRuntime()) return;
      setCheckingUpdate(true);
      try {
        const res = await backendCall<{
          status: "ok" | "no_release";
          release?: ReleaseInfo;
          version?: string;
        }>("updater.check");
        if (res.status === "ok" && res.release?.has_update) {
          setAvailableRelease(res.release);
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
    const timer = setTimeout(() => {
      void checkUpdates(false);
    }, 1800);
    return () => clearTimeout(timer);
    // Run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const breadcrumbMap: Record<ModuleId, string> = {
    pdf_sign: t.navPdfSign,
    file_mover: t.navFileMover,
    list_export: t.navListExport,
    logic_mapper: t.navLogicMapper,
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-[#F8FAFC] dark:bg-[#0B1114] text-[#0F172A] dark:text-[#F1F8FA] overflow-hidden">
      <TitleBar
        t={t}
        breadcrumb={breadcrumbMap[activeModule]}
        lang={lang}
        onLangChange={setLang}
        theme={theme}
        onThemeToggle={() => setTheme((prev) => (prev === "light" ? "dark" : "light"))}
        checkingUpdate={checkingUpdate}
        onCheckUpdate={() => void checkUpdates(true)}
      />

      <div className="flex-1 min-h-0 flex">
        <Sidebar
          t={t}
          activeModule={activeModule}
          onSelectModule={setActiveModule}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
          version={appInfo.version}
          watermark={appInfo.watermark}
        />

        <main className="flex-1 min-w-0 overflow-y-auto p-5 md:p-6">
          <div className="max-w-5xl mx-auto">
            {activeModule === "pdf_sign" && (
              <PdfSignView t={t} watermark={appInfo.watermark} />
            )}
            {activeModule === "file_mover" && (
              <FileMoverView t={t} watermark={appInfo.watermark} />
            )}
            {activeModule === "list_export" && <ListExporterView t={t} />}
            {activeModule === "logic_mapper" && (
              <LogicMapperView t={t} watermark={appInfo.watermark} />
            )}
          </div>
        </main>
      </div>

      {updateToast && (
        <div className="fixed bottom-4 right-4 z-40 px-4 py-2.5 rounded-2xl border border-[#85D1DB]/60 bg-white/95 dark:bg-[#111A1E]/95 backdrop-blur-md shadow-lg text-xs font-medium text-[#0F172A] dark:text-[#F1F8FA]">
          {updateToast}
        </div>
      )}

      <UpdateModal
        t={t}
        open={availableRelease !== null}
        currentVersion={appInfo.version}
        release={availableRelease}
        onClose={() => setAvailableRelease(null)}
      />
    </div>
  );
}

export default App;
