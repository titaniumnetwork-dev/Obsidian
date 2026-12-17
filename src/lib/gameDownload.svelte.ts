import { t } from "#lib/i18n.svelte.ts";
import {
  Ban,
  Check,
  HardDrive,
  Refresh,
  Warning,
  WifiOff,
} from "#lib/components/icons/index.ts";
import { emulators } from "#lib/emulators.ts";
import { storage } from "#lib/storage.svelte.ts";
import type { CatalogItem } from "#lib/types.ts";
import { getGameVersions, resolveGameVersion } from "#lib/versions.ts";
import { toast } from "svelte-sonner";

const CONCURRENCY = 6;

export interface DownloadTask {
  id: string;
  versionKey: string;
  status: "preparing" | "downloading";
  downloadingRuntime: boolean;
  canceling: boolean;
  loadedBytes: number;
  totalBytes: number;
  completedFiles: number;
  totalFiles: number;
  controller: AbortController;
}

interface DownloadManifest {
  files?: { url: string; size?: number }[];
  version?: string;
  totalBytes?: number;
}

interface FetchTask {
  url: string;
  size: number;
  cache: Cache;
  isGameFile: boolean;
}

type Game = CatalogItem | null | undefined;

class GameDownloadManager {
  active = $state<Record<string, DownloadTask>>({});
  #pending = new Map<string, Promise<void>>();

  constructor() {
    storage.registerDownloadCanceler((id) => this.cancelDownload(id));
  }

  getTaskKey(id: string, versionKey: string | null = null) {
    return versionKey ? `${id}:${versionKey}` : id;
  }

  getActive(id: string, versionKey: string | null = null) {
    if (versionKey) {
      return this.active[this.getTaskKey(id, versionKey)] || null;
    }
    return Object.values(this.active).find((entry) => entry.id === id) || null;
  }

  getGameActives(id: string) {
    return Object.values(this.active).filter((entry) => entry.id === id);
  }

  setActiveEntry(taskKey: string, entry: DownloadTask) {
    this.active = {
      ...this.active,
      [taskKey]: entry,
    };
  }

  clearActiveEntry(taskKey: string) {
    if (!this.active[taskKey]) return;
    const next = { ...this.active };
    delete next[taskKey];
    this.active = next;
  }

  isDownloaded(game: Game, versionKey: string | null = null) {
    const versions = game?.id ? storage.downloaded[game.id] : null;
    if (!versions) return false;
    if (versionKey) return Boolean(versions[versionKey]);
    return Object.keys(versions).length > 0;
  }

  needsUpdate(game: Game, versionKey: string | null = null) {
    const versionsMap = game?.id ? storage.downloaded[game.id] : null;
    if (!game || !versionsMap) return false;

    const versions = getGameVersions(game);
    const targetKey = versionKey || storage.selectedVersions[game.id];
    let entry = null;

    if (versions.length > 0) {
      if (!targetKey) return false;
      entry = versionsMap[targetKey] || null;
    } else {
      entry =
        (targetKey ? versionsMap[targetKey] : null) ||
        Object.values(versionsMap)[0] ||
        null;
    }

    if (!entry) return false;

    const resolved = resolveGameVersion(game, targetKey);
    const version = resolved?.assetVer;
    return Boolean(version && entry.version !== version);
  }

  cancelDownload(id: string, versionKey: string | null = null) {
    if (versionKey) {
      const current = this.active[this.getTaskKey(id, versionKey)];
      if (!current || current.canceling) return;
      current.canceling = true;
      current.controller.abort();
      return;
    }

    for (const current of Object.values(this.active)) {
      if (current.id !== id || current.canceling) continue;
      current.canceling = true;
      current.controller.abort();
    }
  }

  async deleteVersionFromCache(
    cache: Cache | null,
    id: string,
    assetVer: string | undefined,
  ) {
    if (!cache || !assetVer) return;
    const requests = await cache.keys();
    const segment = `/${id}/${assetVer}/`;
    await Promise.all(
      requests
        .filter((req) => {
          const pathname = new URL(req.url).pathname;
          let decoded = pathname;
          try {
            decoded = decodeURIComponent(pathname);
          } catch {}
          return decoded.includes(segment);
        })
        .map((req) => cache.delete(req)),
    );
  }

  async removeDownload(id: string, versionKey: string | null = null) {
    if (versionKey) {
      this.cancelDownload(id, versionKey);
      const taskKey = this.getTaskKey(id, versionKey);
      const pending = this.#pending.get(taskKey);
      if (pending) {
        await pending.catch(() => {});
      }

      const versions = storage.downloaded[id] || {};
      const targetMeta = versions[versionKey];
      const remaining = Object.entries(versions)
        .filter(([key]) => key !== versionKey)
        .map(([, meta]) => meta);

      storage.removeDownloaded(id, versionKey);

      if (typeof caches !== "undefined") {
        const gameCacheName = `game-${id}`;
        const otherActives = this.getGameActives(id).filter(
          (entry) => entry.versionKey !== versionKey,
        );
        if (remaining.length === 0 && otherActives.length === 0) {
          await caches.delete(gameCacheName).catch(() => {});
        } else if (
          targetMeta?.version &&
          !remaining.some((meta) => meta.version === targetMeta.version) &&
          (await caches.has(gameCacheName))
        ) {
          const cache = await caches.open(gameCacheName);
          await this.deleteVersionFromCache(
            cache,
            id,
            targetMeta.version,
          ).catch(() => {});
        }
      }
      return;
    }

    this.cancelDownload(id);
    const pendingList = [...this.#pending.entries()]
      .filter(([key]) => key === id || key.startsWith(`${id}:`))
      .map(([, promise]) => promise);
    if (pendingList.length > 0) {
      await Promise.all(pendingList.map((p) => p.catch(() => {})));
    }
    if (typeof caches !== "undefined") {
      await caches.delete(`game-${id}`).catch(() => {});
    }
    storage.removeDownloaded(id);
  }

  async getRuntimeFiles(
    runtime: string,
    core: string | null,
  ): Promise<string[]> {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
      return [];
    }

    let worker = navigator.serviceWorker.controller;
    if (!worker) {
      try {
        const reg = await Promise.race([
          navigator.serviceWorker.ready,
          new Promise<null>((resolve) => setTimeout(() => resolve(null), 2500)),
        ]);
        worker = reg?.active || null;
      } catch {
        worker = null;
      }
    }

    if (!worker) return [];

    const active = worker;
    return new Promise((resolve) => {
      const channel = new MessageChannel();
      const timeout = setTimeout(() => {
        channel.port1.close();
        resolve([]);
      }, 3000);

      channel.port1.onmessage = (event) => {
        clearTimeout(timeout);
        channel.port1.close();
        resolve(Array.isArray(event.data) ? event.data : []);
      };

      active.postMessage({ type: "GET_RUNTIME_FILES", runtime, core }, [
        channel.port2,
      ]);
    });
  }

  async cacheResponseWithProgress(
    cache: Cache,
    url: string,
    res: Response,
    signal: AbortSignal,
    onBytes: (bytes: number) => void,
  ) {
    if (!res.body) {
      await cache.put(url, res);
    } else {
      const stream = res.body.pipeThrough(
        new TransformStream<Uint8Array, Uint8Array>({
          transform(chunk, controller) {
            if (signal.aborted) {
              controller.error(new DOMException("Aborted", "AbortError"));
              return;
            }
            if (chunk?.byteLength) {
              onBytes(chunk.byteLength);
            }
            controller.enqueue(chunk);
          },
        }),
      );

      const headers = new Headers(res.headers);
      headers.delete("content-encoding");
      headers.delete("content-length");

      const wrapped = new Response(stream, {
        status: res.status,
        statusText: res.statusText,
        headers,
      });

      await cache.put(url, wrapped);
    }

    if (url.endsWith("/index.html")) {
      const matched = await cache.match(url);
      if (matched) {
        await cache.put(url.slice(0, -"index.html".length), matched);
      }
    }
  }

  async downloadGame(game: Game, versionKey: string | null = null) {
    if (!game?.id || typeof window === "undefined") return;
    const id = game.id;

    const resolvedVersion = resolveGameVersion(
      game,
      versionKey || storage.selectedVersions[game.id],
    );
    const resolvedKey = resolvedVersion?.key || versionKey || "";
    const taskKey = this.getTaskKey(game.id, resolvedKey);

    if (this.active[taskKey] || this.#pending.has(taskKey)) return;

    if (!navigator.onLine) {
      toast(t("toasts.offline"), {
        description: t("toasts.offlineDescription"),
        icon: WifiOff,
      });
      return;
    }

    if (!("caches" in window)) {
      toast(t("toasts.downloadUnavailable"), {
        description: t("toasts.browserUnsupported"),
        icon: Ban,
      });
      return;
    }

    const controller = new AbortController();
    this.setActiveEntry(taskKey, {
      id: game.id,
      versionKey: resolvedKey,
      status: "preparing",
      downloadingRuntime: false,
      canceling: false,
      loadedBytes: 0,
      totalBytes: 0,
      completedFiles: 0,
      totalFiles: 0,
      controller,
    });

    const isCurrent = () => this.active[taskKey]?.controller === controller;

    let work: Promise<void> | undefined;
    work = (async () => {
      let handledError = false;
      let cacheTouched = false;
      let targetAssetVer = resolvedVersion?.assetVer || "";

      try {
        const manifestUrl = resolvedVersion?.key
          ? `/api/download/${game.id}?version=${encodeURIComponent(resolvedVersion.key)}`
          : `/api/download/${game.id}`;
        const manifestRes = await fetch(manifestUrl, {
          signal: controller.signal,
        });
        if (!manifestRes.ok) {
          throw new Error(`Manifest request failed (${manifestRes.status})`);
        }

        const manifest: DownloadManifest = await manifestRes.json();
        const files = Array.isArray(manifest?.files) ? manifest.files : [];
        if (files.length === 0) {
          throw new Error("No files returned for download");
        }

        targetAssetVer = manifest.version || targetAssetVer;
        const manifestVersion = manifest.version;
        const totalBytes = Number(manifest.totalBytes) || 0;

        if (navigator.storage?.estimate) {
          try {
            const { quota, usage } = await navigator.storage.estimate();
            if (
              typeof quota === "number" &&
              typeof usage === "number" &&
              quota - usage < totalBytes * 1.15
            ) {
              handledError = true;
              toast(t("toasts.notEnoughStorage"), {
                description: t("toasts.notEnoughStorageDescription"),
                icon: HardDrive,
              });
              return;
            }
          } catch {}
        }

        navigator.storage?.persist?.().catch(() => {});

        let runtime: string | null = null;
        let core: string | null = null;
        const gameType = resolvedVersion?.type || game.type;
        const gameEmulator = resolvedVersion?.emulator || game.emulator;
        if (gameType === "Flash") {
          runtime = "ruffle";
        } else if (gameType === "Emulation") {
          const emu = emulators.find((item) => item.id === gameEmulator);
          if (!emu?.core) {
            handledError = true;
            toast(t("toasts.downloadUnavailable"), {
              description: t("toasts.coreUnsupported"),
              icon: Ban,
            });
            return;
          }
          runtime = "emulatorjs";
          core = emu.core;
        }

        let missingRuntimeFiles: string[] = [];
        let runtimeCache: Cache | null = null;

        if (runtime) {
          const runtimeFiles = await this.getRuntimeFiles(runtime, core);
          if (runtimeFiles.length === 0) {
            handledError = true;
            toast(t("toasts.serviceNotReady"), {
              description: t("toasts.serviceNotReadyDescription"),
              icon: Refresh,
              action: {
                label: t("common.reload"),
                onClick: () => window.location.reload(),
              },
            });
            return;
          }

          const cache = await caches.open("app-runtimes");
          runtimeCache = cache;
          const checks = await Promise.all(
            runtimeFiles.map(async (url) => {
              const cached = await cache.match(url, {
                ignoreVary: true,
              });
              return cached ? null : url;
            }),
          );
          missingRuntimeFiles = checks.filter((url): url is string =>
            Boolean(url),
          );
        }

        if (controller.signal.aborted) {
          throw new DOMException("Aborted", "AbortError");
        }

        const gameCacheName = `game-${game.id}`;
        cacheTouched = true;
        const gameCache = await caches.open(gameCacheName);
        await this.deleteVersionFromCache(gameCache, game.id, targetAssetVer);

        const tasks: FetchTask[] = [
          ...files.map((file) => ({
            url: file.url,
            size: Number(file.size) || 0,
            cache: gameCache,
            isGameFile: true,
          })),
          ...missingRuntimeFiles.map((url) => ({
            url,
            size: 0,
            cache: runtimeCache!,
            isGameFile: false,
          })),
        ];

        const entry = this.active[taskKey];
        if (!entry || !isCurrent()) return;
        entry.status = "downloading";
        entry.totalBytes = totalBytes;
        entry.totalFiles = tasks.length;

        let cursor = 0;
        let completedGameFiles = 0;

        const worker = async () => {
          while (cursor < tasks.length) {
            if (controller.signal.aborted) {
              throw new DOMException("Aborted", "AbortError");
            }

            const task = tasks[cursor++];
            const res = await fetch(task.url, { signal: controller.signal });
            if (res.status !== 200) {
              throw new Error(`Failed to fetch ${task.url} (${res.status})`);
            }

            let countedForFile = 0;
            await this.cacheResponseWithProgress(
              task.cache,
              task.url,
              res,
              controller.signal,
              (chunkBytes) => {
                if (!task.isGameFile || !isCurrent()) return;
                if (task.size > 0) {
                  const remaining = Math.max(0, task.size - countedForFile);
                  const add = Math.min(chunkBytes, remaining);
                  countedForFile += add;
                  this.active[taskKey].loadedBytes += add;
                } else {
                  countedForFile += chunkBytes;
                  this.active[taskKey].loadedBytes += chunkBytes;
                }
              },
            );

            if (isCurrent()) {
              if (task.isGameFile) {
                if (task.size > countedForFile) {
                  this.active[taskKey].loadedBytes +=
                    task.size - countedForFile;
                }
                completedGameFiles += 1;
              }
              this.active[taskKey].completedFiles += 1;
              if (
                missingRuntimeFiles.length > 0 &&
                completedGameFiles === files.length &&
                this.active[taskKey].completedFiles < tasks.length
              ) {
                this.active[taskKey].downloadingRuntime = true;
              }
            }
          }
        };

        const workerCount = Math.min(CONCURRENCY, tasks.length);
        await Promise.all(Array.from({ length: workerCount }, () => worker()));

        if (controller.signal.aborted) {
          throw new DOMException("Aborted", "AbortError");
        }

        const storedKey = resolvedKey || manifestVersion || "default";
        storage.setDownloaded(id, storedKey, {
          version: manifestVersion,
          versionKey: storedKey,
          size: totalBytes,
          fileCount: files.length,
          downloadedAt: Date.now(),
        });

        const titleText =
          game.versions && resolvedVersion?.label
            ? `${game.title} (${resolvedVersion.label})`
            : game.title;

        toast(t("toasts.downloaded"), {
          description: titleText
            ? t("toasts.readyOffline", { title: titleText })
            : t("toasts.readyOfflineGeneric"),
          icon: Check,
        });
      } catch (err) {
        if (cacheTouched && isCurrent()) {
          const cleanupKey = resolvedKey || targetAssetVer;
          if (cleanupKey) {
            storage.removeDownloaded(game.id, cleanupKey);
          }
          const existingVersions = Object.values(
            storage.downloaded[game.id] || {},
          );
          const otherActives = this.getGameActives(game.id).filter(
            (item) => item.controller !== controller,
          );
          const gameCacheName = `game-${game.id}`;
          if (existingVersions.length === 0 && otherActives.length === 0) {
            await caches.delete(gameCacheName).catch(() => {});
          } else if (
            targetAssetVer &&
            !existingVersions.some((meta) => meta.version === targetAssetVer) &&
            (await caches.has(gameCacheName))
          ) {
            const gameCache = await caches.open(gameCacheName);
            await this.deleteVersionFromCache(
              gameCache,
              game.id,
              targetAssetVer,
            ).catch(() => {});
          }
        }
        if (
          !controller.signal.aborted &&
          (err as Error)?.name !== "AbortError" &&
          !handledError
        ) {
          toast(t("toasts.downloadFailed"), {
            description: t("toasts.downloadFailedDescription"),
            icon: Warning,
          });
        }
      } finally {
        if (this.#pending.get(taskKey) === work) {
          this.#pending.delete(taskKey);
        }
        if (isCurrent()) {
          this.clearActiveEntry(taskKey);
        }
      }
    })();

    this.#pending.set(taskKey, work);
    await work;
  }
}

export const gameDownload = new GameDownloadManager();
