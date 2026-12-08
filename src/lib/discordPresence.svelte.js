const HEARTBEAT_MS = 10 * 60 * 1000;
const STATUS_STORAGE_KEY = "discordStatus";

function readStoredStatus() {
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

function writeStoredStatus(status) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STATUS_STORAGE_KEY, JSON.stringify(status));
  } catch {}
}

class DiscordPresenceController {
  #initial = readStoredStatus();
  configured = $state(this.#initial?.configured ?? false);
  connected = $state(this.#initial?.connected ?? false);
  user = $state(this.#initial?.user ?? null);
  hasStoredStatus = Boolean(this.#initial);
  loading = $state(false);
  #statusPromise = null;

  applyStatus(data) {
    if (!data) return;
    this.configured = Boolean(data.configured);
    this.connected = Boolean(data.connected);
    this.user = data.user ?? null;
    this.hasStoredStatus = true;
    writeStoredStatus({
      configured: this.configured,
      connected: this.connected,
      user: this.user,
    });
  }

  async refreshStatus(force = false) {
    if (typeof window === "undefined") return false;
    if (this.#statusPromise && !force) return this.#statusPromise;

    this.loading = true;
    this.#statusPromise = (async () => {
      try {
        const res = await fetch("/api/discord/status");
        if (!res.ok) return false;
        const data = await res.json();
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
    this.connected = false;
    this.user = null;
    writeStoredStatus({
      configured: this.configured,
      connected: false,
      user: null,
    });
  }

  async sendPresence(game, startTimestamp) {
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
      if (res.ok && res.status === 200) {
        const data = await res.json();
        if (data?.connected === false) {
          this.connected = false;
          this.user = null;
          writeStoredStatus({
            configured: this.configured,
            connected: false,
            user: null,
          });
        }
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
