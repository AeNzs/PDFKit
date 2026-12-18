import { useCallback, useEffect, useState } from "react";

const RECENT_STORAGE_KEY = "pdfkit_recent_paths_v1";
const LAST_STORAGE_KEY = "pdfkit_last_paths_v1";
const SELECT_PATH_EVENT = "waresuite:select-path";
const MAX_RECENT = 5;

function readMap(storageKey: string): Record<string, unknown> {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

function writeMap(storageKey: string, map: Record<string, unknown>): void {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(map));
  } catch {
    // Ignore storage quota or private-mode failures
  }
}

export function getRecentPaths(key: string): string[] {
  if (!key) return [];
  const map = readMap(RECENT_STORAGE_KEY);
  const val = map[key];
  if (!Array.isArray(val)) return [];
  return val.filter((item): item is string => typeof item === "string" && item.trim() !== "");
}

function getLastPath(key: string): string {
  if (!key) return "";
  const map = readMap(LAST_STORAGE_KEY);
  const val = map[key];
  return typeof val === "string" ? val : "";
}

function setLastPath(key: string, value: string): void {
  if (!key) return;
  const map = readMap(LAST_STORAGE_KEY);
  const trimmed = value.trim();
  if (trimmed) {
    map[key] = trimmed;
  } else {
    delete map[key];
  }
  writeMap(LAST_STORAGE_KEY, map);
}

export function pushRecentPath(key: string, path: string): string[] {
  if (!key) return [];
  const trimmed = path.trim();
  if (!trimmed) return getRecentPaths(key);

  const map = readMap(RECENT_STORAGE_KEY);
  const prev = Array.isArray(map[key]) ? (map[key] as unknown[]) : [];
  const deduped = [
    trimmed,
    ...prev.filter(
      (item): item is string =>
        typeof item === "string" &&
        item.trim() !== "" &&
        item.trim().toLowerCase() !== trimmed.toLowerCase()
    ),
  ].slice(0, MAX_RECENT);

  map[key] = deduped;
  writeMap(RECENT_STORAGE_KEY, map);
  setLastPath(key, trimmed);
  return deduped;
}

export function clearRecentPaths(key: string): void {
  if (!key) return;
  const map = readMap(RECENT_STORAGE_KEY);
  delete map[key];
  writeMap(RECENT_STORAGE_KEY, map);
}

export function listAllRecentEntries(): { key: string; path: string }[] {
  const recentMap = readMap(RECENT_STORAGE_KEY);
  const lastMap = readMap(LAST_STORAGE_KEY);
  const seen = new Set<string>();
  const entries: { key: string; path: string }[] = [];

  for (const [key, rawList] of Object.entries(recentMap)) {
    if (!Array.isArray(rawList)) continue;
    for (const item of rawList) {
      if (typeof item !== "string") continue;
      const trimmed = item.trim();
      if (!trimmed) continue;
      const sig = `${key}::${trimmed.toLowerCase()}`;
      if (seen.has(sig)) continue;
      seen.add(sig);
      entries.push({ key, path: trimmed });
    }
  }

  for (const [key, rawVal] of Object.entries(lastMap)) {
    if (typeof rawVal !== "string") continue;
    const trimmed = rawVal.trim();
    if (!trimmed) continue;
    const sig = `${key}::${trimmed.toLowerCase()}`;
    if (seen.has(sig)) continue;
    seen.add(sig);
    entries.push({ key, path: trimmed });
  }

  return entries;
}

export function selectRecentPath(key: string, path: string): void {
  if (!key || !path.trim()) return;
  const trimmed = path.trim();
  pushRecentPath(key, trimmed);
  window.dispatchEvent(
    new CustomEvent(SELECT_PATH_EVENT, { detail: { key, path: trimmed } })
  );
}

/** Persist the last selected folder/file path per tool key in localStorage. */
export function usePersistedPath(
  key: string,
  fallback = ""
): [string, (next: string) => void] {
  const [value, setValueState] = useState<string>(() => getLastPath(key) || fallback);

  useEffect(() => {
    const onSelectPath = (ev: Event) => {
      const detail = (ev as CustomEvent<{ key?: string; path?: string }>).detail;
      if (detail?.key === key && typeof detail.path === "string") {
        setValueState(detail.path);
      }
    };
    window.addEventListener(SELECT_PATH_EVENT, onSelectPath);
    return () => window.removeEventListener(SELECT_PATH_EVENT, onSelectPath);
  }, [key]);

  const setValue = useCallback(
    (next: string) => {
      setValueState(next);
      setLastPath(key, next);
    },
    [key]
  );

  return [value, setValue];
}
