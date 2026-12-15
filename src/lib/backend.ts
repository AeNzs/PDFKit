import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import { open, save } from "@tauri-apps/plugin-dialog";

export function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

export async function backendCall<T = unknown>(
  method: string,
  params: Record<string, unknown> = {}
): Promise<T> {
  if (!isTauriRuntime()) {
    throw new Error("Tauri desktop runtime is required to call Python sidecar.");
  }
  return invoke<T>("backend_call", { method, params });
}

export async function exitApp(): Promise<void> {
  if (isTauriRuntime()) {
    await invoke("exit_app");
  }
}

export async function pickFileDialog(
  title: string,
  extensions: string[],
  defaultPath?: string
): Promise<string | null> {
  if (!isTauriRuntime()) return null;
  const selected = await open({
    title,
    multiple: false,
    directory: false,
    defaultPath: defaultPath || undefined,
    filters: extensions.length
      ? [{ name: extensions.map((e) => `*.${e}`).join(", "), extensions }]
      : undefined,
  });
  return typeof selected === "string" ? selected : null;
}

export async function pickFolderDialog(
  title: string,
  defaultPath?: string
): Promise<string | null> {
  if (!isTauriRuntime()) return null;
  const selected = await open({
    title,
    multiple: false,
    directory: true,
    defaultPath: defaultPath || undefined,
  });
  return typeof selected === "string" ? selected : null;
}

export async function pickMultipleFoldersDialog(
  title: string,
  defaultPath?: string
): Promise<string[]> {
  if (!isTauriRuntime()) return [];
  const selected = await open({
    title,
    multiple: true,
    directory: true,
    defaultPath: defaultPath || undefined,
  });
  if (Array.isArray(selected)) return selected;
  if (typeof selected === "string" && selected) return [selected];
  return [];
}

export async function pickMultipleImagesDialog(title: string): Promise<string[]> {
  if (!isTauriRuntime()) return [];
  const selected = await open({
    title,
    multiple: true,
    directory: false,
    filters: [{ name: "Images", extensions: ["png", "jpg", "jpeg", "webp", "bmp"] }],
  });
  if (Array.isArray(selected)) return selected;
  if (typeof selected === "string" && selected) return [selected];
  return [];
}

export async function saveFileDialog(
  title: string,
  defaultPath: string,
  extensions: string[]
): Promise<string | null> {
  if (!isTauriRuntime()) return null;
  const selected = await save({
    title,
    defaultPath,
    filters: extensions.length
      ? [{ name: extensions.map((e) => `*.${e}`).join(", "), extensions }]
      : undefined,
  });
  return typeof selected === "string" ? selected : null;
}

export async function subscribeLogEvents(
  handler: (payload: { jobId: number; channel?: string; line: string }) => void
): Promise<UnlistenFn> {
  if (!isTauriRuntime()) return () => {};
  return listen<{ jobId: number; channel?: string; line: string }>("backend-log", (e) =>
    handler(e.payload)
  );
}

export async function subscribeProgressEvents(
  handler: (payload: { jobId: number; channel?: string; current: number; total: number }) => void
): Promise<UnlistenFn> {
  if (!isTauriRuntime()) return () => {};
  return listen<{ jobId: number; channel?: string; current: number; total: number }>(
    "backend-progress",
    (e) => handler(e.payload)
  );
}
