export const OFFLINE_STATUS_KEY = "obsidian:offline-status";

export type OfflineKind = "site" | "games";

export interface OfflineStatus {
  checking: boolean;
  ready: boolean;
  cached: number;
  total: number;
  bytes: number;
}

type RawStatus = Partial<Record<keyof OfflineStatus, unknown>>;

const EMPTY = { ready: false, cached: 0, total: 0, bytes: 0 };

export function normalize(entry: RawStatus): OfflineStatus {
  return {
    checking: false,
    ready: Boolean(entry.ready),
    cached: Number(entry.cached) || 0,
    total: Number(entry.total) || 0,
    bytes: Number(entry.bytes) || 0,
  };
}

export function readOfflineStatus(kind: string): OfflineStatus {
  const fallback = { ...EMPTY, checking: true };
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(OFFLINE_STATUS_KEY);
    if (!raw) return fallback;
    const entry = JSON.parse(raw)?.[kind];
    if (!entry || typeof entry !== "object") return fallback;
    return normalize(entry);
  } catch {
    return fallback;
  }
}

export function writeOfflineStatus(kind: string, value: RawStatus) {
  if (typeof window === "undefined") return;
  try {
    const raw = localStorage.getItem(OFFLINE_STATUS_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    const next: Record<string, unknown> =
      parsed && typeof parsed === "object" ? { ...parsed } : {};
    const { checking: _, ...stored } = normalize(value);
    next[kind] = stored;
    localStorage.setItem(OFFLINE_STATUS_KEY, JSON.stringify(next));
  } catch {}
}

async function getActiveWorker(): Promise<ServiceWorker | null> {
  const worker = navigator.serviceWorker.controller;
  if (worker) return worker;
  try {
    const reg = await Promise.race([
      navigator.serviceWorker.ready,
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 1500)),
    ]);
    return reg?.active || null;
  } catch {
    return null;
  }
}

export async function querySiteStatus(): Promise<OfflineStatus | null> {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
    return null;
  }

  const worker = await getActiveWorker();
  if (!worker) return null;

  const res = await new Promise<RawStatus>((resolve) => {
    const channel = new MessageChannel();
    const timeout = setTimeout(() => {
      channel.port1.close();
      resolve(EMPTY);
    }, 2500);

    channel.port1.onmessage = (event) => {
      clearTimeout(timeout);
      channel.port1.close();
      resolve(event.data || EMPTY);
    };

    worker.postMessage({ type: "GET_OFFLINE_STATUS" }, [channel.port2]);
  });

  return normalize(res);
}
