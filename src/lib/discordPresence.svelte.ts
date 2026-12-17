import type { CatalogItem } from "#lib/types.ts";

const HEARTBEAT_MS = 10 * 60 * 1000;
const STATUS_STORAGE_KEY = "discordStatus";

export interface DiscordUser {
  id: string;
  username: string;
  displayName?: string | null;
  avatar?: string | null;
}

export interface DiscordStatus {
  configured: boolean;
  connected: boolean;
  user: DiscordUser | null;
}

function readStoredStatus(): DiscordStatus | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STATUS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    return {
      configured: Boolean(parsed.configured),
      connected: Boolean(parsed.connected),
      user: parsed.user ?? null,
    };
  } catch {
    return null;
  }
}

function writeStoredStatus(status: DiscordStatus) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STATUS_STORAGE_KEY, JSON.stringify(status));
  } catch {}
}

class DiscordPresenceController {
  #initial = readStoredStatus();
  configured = $state(this.#initial?.configured ?? false);
  connected = $state(this.#initial?.connected ?? false);
  user = $state<DiscordUser | null>(this.#initial?.user ?? null);
  hasStoredStatus = Boolean(this.#initial);
  loading = $state(false);
  #statusPromise: Promise<boolean> | null = null;

  applyStatus(data: Partial<DiscordStatus> | null) {
    if (!data) return;
    this.configured = Boolean(data.configured);
    this.connected = Boolean(data.connected);
    this.user = data.user ?? null;
    this.hasStoredStatus = true;
    this.#persist();
  }

  #markDisconnected() {
    this.connected = false;
    this.user = null;
    this.#persist();
  }

  #persist() {
    writeStoredStatus({
      configured: this.configured,
      connected: this.connected,
      user: this.user,
    });
  }

  async refreshStatus(force = false): Promise<boolean> {
    if (typeof window === "undefined") return false;
    if (this.#statusPromise && !force) return this.#statusPromise;

    this.loading = true;
    this.#statusPromise = (async () => {
      try {
        const res = await fetch("/api/discord/status");
        if (!res.ok) return false;
        const data: Partial<DiscordStatus> = await res.json();
        this.applyStatus(data);
        return this.connected;
      } catch {
        return false;
      } finally {
        this.loading = false;
        this.#statusPromise = null;
      }
    })();

    return this.#statusPromise;
  }

  async disconnect() {
    try {
      await fetch("/api/discord/logout", { method: "POST" });
    } catch {}
    this.#markDisconnected();
  }

  async sendPresence(
    game: Pick<CatalogItem, "id" | "title" | "developer"> | null,
    startTimestamp: number,
  ) {
    if (!this.connected || !game) return;
    try {
      const res = await fetch("/api/discord/presence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: game.id,
          name: game.title,
          details: game.developer || undefined,
          startTimestamp,
        }),
      });
      if (res.status === 200) {
        const data: { connected?: boolean } | null = await res.json();
        if (data?.connected === false) this.#markDisconnected();
      }
    } catch {}
  }

  clearPresence() {
    if (typeof window === "undefined" || !this.connected) return;
    try {
      fetch("/api/discord/presence/clear", {
        method: "POST",
        keepalive: true,
      }).catch(() => {});
    } catch {}
  }

  clearOnPageHide() {
    if (typeof navigator === "undefined" || !this.connected) return;
    try {
      navigator.sendBeacon("/api/discord/presence/clear");
    } catch {}
  }

  get heartbeatIntervalMs() {
    return HEARTBEAT_MS;
  }
}

export const discordPresence = new DiscordPresenceController();
