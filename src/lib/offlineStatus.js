export const OFFLINE_STATUS_KEY = "obsidian:offline-status";

const EMPTY = { ready: false, cached: 0, total: 0, bytes: 0 };

export function normalize(entry) {
  return {
    checking: false,
    ready: Boolean(entry.ready),
    cached: Number(entry.cached) || 0,
    total: Number(entry.total) || 0,
    bytes: Number(entry.bytes) || 0,
  };
}

export function readOfflineStatus(kind) {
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

export function writeOfflineStatus(kind, value) {
  if (typeof window === "undefined") return;
  try {
    const raw = localStorage.getItem(OFFLINE_STATUS_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    const next = parsed && typeof parsed === "object" ? { ...parsed } : {};
    const { checking, ...stored } = normalize(value);
    next[kind] = stored;
    localStorage.setItem(OFFLINE_STATUS_KEY, JSON.stringify(next));
  } catch {}
}

async function getActiveWorker() {
  const worker = navigator.serviceWorker.controller;
  if (worker) return worker;
  try {
    const reg = await Promise.race([
      navigator.serviceWorker.ready,
      new Promise((resolve) => setTimeout(() => resolve(null), 1500)),
    ]);
    return reg?.active || null;
  } catch {
    return null;
  }
}

export async function querySiteStatus() {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
    return null;
  }

  const worker = await getActiveWorker();
  if (!worker) return null;

  const res = await new Promise((resolve) => {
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
