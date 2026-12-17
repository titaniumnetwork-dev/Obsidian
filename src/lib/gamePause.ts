const FREEZER = Symbol.for("obsidian.freezer");

export type GameWindow = Window &
  typeof globalThis & { [key: string | symbol]: any };

interface Freezer {
  pause(): void;
  resume(): void;
}

function knownAudioContexts(win: GameWindow): AudioContext[] {
  return [
    win.Howler?.ctx,
    win.WEBAudio?.audioContext,
    win.createjs?.WebAudioPlugin?.context,
    win.game?.sound?.context,
    win.cc?.sys?.__audioSupport?.context,
  ].filter(Boolean);
}

function createFreezer(win: GameWindow): Freezer {
  const raf = win.requestAnimationFrame.bind(win);
  const caf = win.cancelAnimationFrame.bind(win);
  const setTimeout = win.setTimeout.bind(win);
  const setInterval = win.setInterval.bind(win);
  const perfNow = win.performance.now.bind(win.performance);
  const dateNow = win.Date.now.bind(win.Date);

  let paused = false;
  let pausedAt = 0;
  let pausedAtDate = 0;
  let offset = 0;
  let queuedFrames = new Map<number, FrameRequestCallback>();
  let queuedTimers: (() => void)[] = [];
  const contexts = new Set<AudioContext>();
  const media = new Set<HTMLMediaElement>();

  win.requestAnimationFrame = (callback) => {
    const id = raf((time) => {
      if (paused) queuedFrames.set(id, callback);
      else callback(time - offset);
    });
    return id;
  };

  win.cancelAnimationFrame = (id) => {
    queuedFrames.delete(id);
    caf(id);
  };

  win.setTimeout = ((handler: TimerHandler, delay?: number, ...args: any[]) => {
    if (typeof handler !== "function") return setTimeout(handler, delay);
    return setTimeout(() => {
      if (paused) queuedTimers.push(() => handler(...args));
      else handler(...args);
    }, delay);
  }) as typeof win.setTimeout;

  win.setInterval = ((
    handler: TimerHandler,
    delay?: number,
    ...args: any[]
  ) => {
    if (typeof handler !== "function") return setInterval(handler, delay);
    return setInterval(() => {
      if (!paused) handler(...args);
    }, delay);
  }) as typeof win.setInterval;

  win.performance.now = () => (paused ? pausedAt : perfNow()) - offset;
  win.Date.now = () => (paused ? pausedAtDate : dateNow()) - offset;

  for (const name of ["AudioContext", "webkitAudioContext"]) {
    const Original = win[name];
    if (typeof Original !== "function") continue;
    const Tracked = class extends Original {
      constructor(...args: any[]) {
        super(...args);
        contexts.add(this as unknown as AudioContext);
      }
    };
    Object.defineProperty(Tracked, "name", { value: Original.name });
    win[name] = Tracked;
  }

  const mediaProto = win.HTMLMediaElement?.prototype;
  const play = mediaProto?.play;
  if (play) {
    mediaProto.play = function (this: HTMLMediaElement, ...args: []) {
      media.add(this);
      return play.apply(this, args);
    };
  }

  let suspended: AudioContext[] = [];
  let stopped: HTMLMediaElement[] = [];

  return {
    pause() {
      if (paused) return;
      paused = true;
      pausedAt = perfNow();
      pausedAtDate = dateNow();

      const allContexts = new Set([...contexts, ...knownAudioContexts(win)]);
      suspended = [...allContexts].filter((ctx) => ctx.state === "running");
      for (const ctx of suspended) ctx.suspend().catch(() => {});

      const elements = new Set([
        ...media,
        ...win.document.querySelectorAll<HTMLMediaElement>("audio, video"),
      ]);
      stopped = [...elements].filter((el) => !el.paused);
      for (const el of stopped) el.pause();
    },
    resume() {
      if (!paused) return;
      offset += perfNow() - pausedAt;
      paused = false;

      for (const ctx of suspended) ctx.resume().catch(() => {});
      for (const el of stopped) el.play().catch(() => {});
      suspended = [];
      stopped = [];

      const frames = queuedFrames;
      queuedFrames = new Map();
      for (const callback of frames.values()) {
        raf((time) => callback(time - offset));
      }

      const timers = queuedTimers;
      queuedTimers = [];
      for (const run of timers) run();
    },
  };
}

export function prepareFrame(frameWindow: Window | null | undefined) {
  const win = frameWindow as GameWindow | null | undefined;
  try {
    if (!win || win[FREEZER] || win.location.href === "about:blank") return;
    win[FREEZER] = createFreezer(win);
  } catch {}
}

function pauseEmulator(win: GameWindow) {
  const emu = win.EJS_emulator;
  if (!emu?.pause || emu.paused) return null;
  emu.pause();
  return () => emu.play?.();
}

function pauseRuffle(win: GameWindow) {
  const player: any = win.document.querySelector("ruffle-player");
  if (!player) return null;
  const api = player.ruffle?.(1);
  if (api?.suspend) {
    if (api.suspended) return null;
    api.suspend();
    return () => api.resume();
  }
  if (player.pause && player.isPlaying !== false) {
    player.pause();
    return () => player.play();
  }
  return null;
}

export function pauseGame(
  frameWindow: Window | null | undefined,
  type: string | undefined,
): () => void {
  const win = frameWindow as GameWindow | null | undefined;
  try {
    if (!win) return () => {};
    const resume =
      (type === "Emulation" && pauseEmulator(win)) ||
      (type === "Flash" && pauseRuffle(win));
    if (resume) return resume;

    prepareFrame(win);
    const freezer: Freezer | undefined = win[FREEZER];
    if (!freezer) return () => {};
    freezer.pause();
    return () => {
      try {
        freezer.resume();
      } catch {}
    };
  } catch {
    return () => {};
  }
}
