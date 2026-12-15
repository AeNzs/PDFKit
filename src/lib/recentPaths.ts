import { useCallback, useState } from "react";

const RECENT_STORAGE_KEY = "pdfkit_recent_paths_v1";
const LAST_STORAGE_KEY = "pdfkit_last_paths_v1";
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

export function getLastPath(key: string): string {
  if (!key) return "";
  const map = readMap(LAST_STORAGE_KEY);
  const val = map[key];
  return typeof val === "string" ? val : "";
}

export function setLastPath(key: string, value: string): void {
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

/** Persist the last selected folder/file path per tool key in localStorage. */
export function usePersistedPath(
  key: string,
  fallback = ""
): [string, (next: string) => void] {
  const [value, setValueState] = useState<string>(() => getLastPath(key) || fallback);

  const setValue = useCallback(
    (next: string) => {
      setValueState(next);
      setLastPath(key, next);
    },
    [key]
  );

  return [value, setValue];
}
