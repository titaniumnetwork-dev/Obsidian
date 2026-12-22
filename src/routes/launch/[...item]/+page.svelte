<script lang="ts">
  import { i18n, t, type MessageKey } from "#lib/i18n.svelte.ts";
  import MenuItem from "#lib/components/ui/MenuItem.svelte";
  import { artFallback } from "#lib/art.ts";
  import Head from "#lib/components/Head.svelte";
  import NativeBanner from "#lib/components/NativeBanner.svelte";
  import { shouldShowAds } from "#lib/ads.ts";
  import {
    Check,
    ChevronRight,
    Clock,
    Disc,
    Download,
    FolderOpen,
    Gamepad,
    Gamepad2,
    Keyboard,
    Maximize,
    Menu,
    Pause,
    Plus,
    RotateCw,
    Save,
    SwatchBook,
    Trash,
    Video,
    X,
  } from "#lib/components/icons/index.ts";
  import KenneyGamepadIcon from "#lib/components/KenneyGamepadIcon.svelte";
  import KenneyKeyboardIcon from "#lib/components/KenneyKeyboardIcon.svelte";
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import Offline from "#lib/components/Offline.svelte";
  import ShortcutKeys from "#lib/components/ShortcutKeys.svelte";
  import Button from "#lib/components/ui/Button.svelte";
  import { discordPresence } from "#lib/discordPresence.svelte.ts";
  import { getGameCdn } from "#lib/gameCdn.ts";
  import { emulators } from "#lib/emulators.ts";
  import { pauseGame, prepareFrame } from "#lib/gamePause.ts";
  import {
    emuPlayerUrl,
    flashPlayerUrl,
    libraryItemUrl,
    storeItemUrl,
  } from "#lib/routes.ts";
  import { storage, type BindType } from "#lib/storage.svelte.ts";
  import { matchesShortcut, type Shortcut } from "#lib/shortcut.ts";
  import type { GamepadTrigger } from "#lib/types.ts";
  import { resolveGameVersion } from "#lib/versions.ts";
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import { onMount, tick, untrack } from "svelte";
  import { fade } from "svelte/transition";

  let { data } = $props();

  type BindTarget = Exclude<BindType, "all">;

  interface BindingModal {
    type: BindTarget;
    step: "trigger" | "target";
    id?: string;
    from?: string;
    to?: string;
    toKeyCode?: number;
    toKey?: string;
    trigger?: GamepadTrigger;
  }

  const game = $derived(data.currentData);
  const aspectRatio = $derived(storage.settings.aspect || "h-full w-full");
  const launchStart = Date.now();

  onMount(() => {
    online = navigator.onLine;
    if (discordPresence.connected) discordPresence.refreshStatus();
  });

  $effect(() => {
    if (
      !discordPresence.connected ||
      !storage.settings.discordPresence ||
      !game
    ) {
      return;
    }

    const activeGame = game;
    discordPresence.sendPresence(activeGame, launchStart);
    const intervalId = setInterval(() => {
      discordPresence.sendPresence(activeGame, launchStart);
    }, discordPresence.heartbeatIntervalMs);

    return () => {
      clearInterval(intervalId);
      discordPresence.clearPresence();
    };
  });

  const SHADERS = $derived([
    ["disabled", t("launch.shaderNone")],
    ["4xScaleHQ.glslp", t("launch.shaderSmooth")],
    ["crt-aperture.glslp", "CRT"],
    ["crt-geom.glslp", "CRT TV"],
  ]);

  let frame = $state<HTMLIFrameElement | null>(null);
  let activeControllerType = $state("xbox");
  let isGamepadConnected = $state(false);

  let keybindsMenu = $state<HTMLDivElement>();
  let emulationMenu = $state<HTMLDivElement>();
  let shadersMenu = $state<HTMLDivElement>();
  let recordingMenu = $state<HTMLDivElement>();

  let isKeybindsOpen = $state(false);
  let isEmulationOpen = $state(false);
  let isShadersOpen = $state(false);
  let isRecordingOpen = $state(false);
  let shader = $state("disabled");

  let controlsTab = $state<BindTarget>("keyboard");
  let bindingModal = $state<BindingModal | null>(null);

  const overlayMode = $derived(storage.settings.overlay === "overlay");
  const canQuit = window.opener || storage.settings.launch === "currentTab";
  let overlayOpen = $state(false);
  let overlayPanel = $state<HTMLDivElement>();
  let resumeGame: (() => void) | null = null;
  let sessionSeconds = $state(0);

  const sessionLabel = $derived.by(() => {
    const hours = Math.floor(sessionSeconds / 3600);
    const minutes = Math.floor((sessionSeconds % 3600) / 60);
    const seconds = sessionSeconds % 60;
    const unit = (value: number, name: string) =>
      new Intl.NumberFormat(i18n.locale, {
        style: "unit",
        unit: name,
        unitDisplay: "short",
      }).format(value);
    const parts = [
      hours && unit(hours, "hour"),
      (hours || minutes) && unit(minutes, "minute"),
      unit(seconds, "second"),
    ].filter(Boolean);
    return t("launch.thisSession", { time: parts.join(" ") });
  });

  $effect(() => {
    if (!overlayOpen) return;
    const update = () =>
      (sessionSeconds = Math.floor((Date.now() - launchStart) / 1000));
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  });
  let showHint = $state(false);
  let frameReady = $state(false);
  let hintShown = false;

  const launchAdSrc = import.meta.env.PUBLIC_ADSTERRA_LAUNCH_SRC?.trim();
  const launchAdId =
    import.meta.env.PUBLIC_ADSTERRA_LAUNCH_CONTAINER_ID?.trim();
  const launchAdViewMs =
    Number(import.meta.env.PUBLIC_ADSTERRA_LAUNCH_VIEW_MS) || 1000;
  const launchAdTimeoutMs =
    Number(import.meta.env.PUBLIC_ADSTERRA_LAUNCH_TIMEOUT_MS) || 3000;
  const hasLaunchAd = Boolean(
    launchAdSrc && launchAdId && shouldShowAds(storage.settings.ads),
  );
  let launchAdFilled = $state(false);
  let launchAdDone = $state(!hasLaunchAd);

  if (hasLaunchAd) {
    setTimeout(() => {
      if (!launchAdFilled) launchAdDone = true;
    }, launchAdTimeoutMs);
  }

  let loadingInfo = $state<HTMLDivElement>();
  let launchAdSlot = $state<HTMLDivElement>();

  async function launchAdFill() {
    const before = loadingInfo?.getBoundingClientRect().top ?? 0;
    launchAdFilled = true;
    await tick();
    const shift = before - (loadingInfo?.getBoundingClientRect().top ?? 0);
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const options = {
        duration: 500,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
      };
      loadingInfo?.animate(
        [{ transform: `translateY(${shift}px)` }, { transform: "none" }],
        options,
      );
      launchAdSlot?.animate(
        [
          { transform: `translateY(${shift}px)`, opacity: 0 },
          { transform: "none", opacity: 1 },
        ],
        options,
      );
    }
    setTimeout(() => (launchAdDone = true), launchAdViewMs + 500);
  }

  const toolbarClass = {
    default:
      "top-0 right-0 left-0 h-[calc(4.25rem+var(--spacing-safe-top))] pt-safe-top px-4 bg-background border-b border-border justify-between",
    compact:
      "top-[calc(0.75rem+var(--spacing-safe-top))] right-3 p-1.5 bg-card/90 backdrop-blur-md border border-border rounded-xl shadow-lg justify-end",
    overlay:
      "right-3 bottom-3 left-3 sm:top-[calc(0.75rem+var(--spacing-safe-top))] sm:left-auto sm:w-80 max-h-[calc(100dvh-1.5rem-var(--spacing-safe-top))] flex-col items-stretch gap-3 p-3 bg-card border border-border rounded-xl shadow-lg overflow-y-auto transition-[opacity,translate,display] transition-discrete starting:opacity-0 starting:translate-y-2 sm:starting:translate-y-0 sm:starting:translate-x-2",
  };

  const toolbarButton =
    "justify-center group-data-[overlay-style=compact]:w-9 group-data-[overlay-style=default]:w-9 md:group-data-[overlay-style=default]:w-auto md:group-data-[overlay-style=default]:px-2.5 group-data-[overlay-style=overlay]:justify-start group-data-[overlay-style=overlay]:px-3";
  const toolbarLabel =
    "hidden md:inline group-data-[overlay-style=compact]:hidden group-data-[overlay-style=overlay]:inline";
  const overlayPopover =
    "group-data-[overlay-style=overlay]:[position-area:top_span-right] sm:group-data-[overlay-style=overlay]:[position-area:left_span-bottom] group-data-[overlay-style=overlay]:mt-0 max-sm:group-data-[overlay-style=overlay]:mb-2.5 sm:group-data-[overlay-style=overlay]:mr-6";

  const MODIFIER_KEYS: [keyof Shortcut, string, number, string][] = [
    ["shift", "ShiftLeft", 16, "Shift"],
    ["ctrl", "ControlLeft", 17, "Control"],
    ["alt", "AltLeft", 18, "Alt"],
    ["meta", "MetaLeft", 91, "Meta"],
  ];

  function releaseShortcutModifiers() {
    const shortcut = storage.settings.overlayShortcut;
    for (const [flag, code, keyCode, key] of MODIFIER_KEYS) {
      if (shortcut?.[flag]) dispatchGameEvent("keyup", code, keyCode, key);
    }
  }

  function openOverlay() {
    if (overlayOpen || !canPlay) return;
    if (
      document.fullscreenElement &&
      document.fullscreenElement !== document.documentElement
    ) {
      document
        .exitFullscreen()
        .then(() => document.documentElement.requestFullscreen())
        .catch(() => {});
    }
    releaseShortcutModifiers();
    resumeGame = pauseGame(frame?.contentWindow, gameType);
    showHint = false;
    overlayOpen = true;
    requestAnimationFrame(() => overlayPanel?.focus());
  }

  function closeOverlay() {
    if (!overlayOpen) return;
    for (const menu of [
      shadersMenu,
      emulationMenu,
      keybindsMenu,
      recordingMenu,
    ]) {
      if (menu?.matches(":popover-open")) menu.hidePopover();
    }
    overlayOpen = false;
    resumeGame?.();
    resumeGame = null;
    releaseShortcutModifiers();
    frame?.focus();
    frame?.contentWindow?.focus();
  }

  function toggleOverlay() {
    if (overlayOpen) closeOverlay();
    else openOverlay();
  }

  function quitGame() {
    if (window.opener) window.close();
    else quitCurrent();
  }

  const urlVersion = $derived(page.url.searchParams.get("version"));

  const activeVersion = $derived.by(() => {
    if (!game) return null;
    const downloadedMap = storage.downloaded[game.id] || {};
    const downloadedEntries = Object.values(downloadedMap);
    if (!online && downloadedEntries.length > 0) {
      if (urlVersion && downloadedMap[urlVersion]) {
        return resolveGameVersion(game, urlVersion);
      }
      const selectedKey = storage.selectedVersions[game.id];
      if (selectedKey && downloadedMap[selectedKey]) {
        return resolveGameVersion(game, selectedKey);
      }
      const first = downloadedEntries[0];
      return resolveGameVersion(game, first.versionKey || first.version);
    }
    return resolveGameVersion(
      game,
      urlVersion || storage.selectedVersions[game.id],
    );
  });

  const gameType = $derived(activeVersion?.type || game?.type);

  let framePath = $derived.by(() => {
    if (!game || !activeVersion) return "";
    const { id } = game;
    const { type, assetVer: ver, path, emulator, rom } = activeVersion;

    if (type === "HTML") return `/cdn/m/h/${id}/${ver}${path}`;
    if (type === "Flash")
      return flashPlayerUrl(`/cdn/m/f/${id}/${ver}/${id}.bin`);
    if (type === "Emulation") {
      const core = emulators.find((emu) => emu.id === emulator)?.core;
      if (!core) return "";
      return emuPlayerUrl(core, `/cdn/m/e/${id}/${ver}${rom}`);
    }
    return "";
  });

  untrack(() => {
    if (data.currentData && !storage.installed.includes(data.currentData.id)) {
      goto(storeItemUrl(data.currentData.id));
    }
  });

  $effect(() => {
    const romPath = activeVersion?.rom || game?.rom;
    if (
      !game ||
      (activeVersion?.type || game.type) !== "Emulation" ||
      !romPath
    ) {
      return;
    }
    try {
      const suffix = `${romPath.split(".")[0]}-settings`;
      const raw = Object.entries(localStorage).find(([k]) =>
        k.endsWith(suffix),
      )?.[1];
      shader = (raw && JSON.parse(raw).settings?.shader) || "disabled";
    } catch {
      shader = "disabled";
    }
  });

  const keybinds = $derived(game ? (storage.keybinds[game.id] ?? []) : []);
  const gamepadBinds = $derived(
    game ? (storage.gamepadBinds[game.id] ?? []) : [],
  );
  const activeBinds = $derived(
    controlsTab === "keyboard" ? keybinds : gamepadBinds,
  );

  function blurActive() {
    if (document.activeElement instanceof HTMLElement)
      document.activeElement.blur();
  }

  function startBinding(modal: BindingModal) {
    bindingModal = modal;
    blurActive();
    keybindsMenu?.focus();
  }

  function removeBind(bindId: string) {
    if (!game) return;
    if (controlsTab === "keyboard") storage.removeKeybind(game.id, bindId);
    else storage.removeGamepadBind(game.id, bindId);
  }

  function clearBinds() {
    if (game) storage.clearGameKeybinds(game.id, controlsTab);
  }

  function handleKeydown(e: KeyboardEvent) {
    if (!bindingModal || !game) return;

    e.preventDefault();
    e.stopPropagation();
    blurActive();

    if (e.code === "Escape") {
      bindingModal = null;
      return;
    }

    const { type, step, id, from, to, toKeyCode, toKey, trigger } =
      bindingModal;

    if (type === "keyboard" && step === "trigger") {
      if (id && to) {
        storage.setKeybind(game.id, e.code, to, toKeyCode ?? 0, toKey, id);
        bindingModal = null;
      } else {
        bindingModal.from = e.code;
        bindingModal.step = "target";
      }
    } else if (step === "target") {
      bindingModal = null;
      if (type === "keyboard" && from) {
        storage.setKeybind(game.id, from, e.code, e.keyCode, e.key, id);
      } else if (type === "controller" && trigger) {
        storage.setGamepadBind(game.id, trigger, e.code, e.keyCode, e.key, id);
      }
    }
  }

  function handleGameKey(e: KeyboardEvent) {
    if (!e.isTrusted) return;
    if (bindingModal) {
      if (e.type === "keydown") handleKeydown(e);
      return;
    }
    if (
      overlayMode &&
      e.type === "keydown" &&
      matchesShortcut(e, storage.settings.overlayShortcut)
    ) {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!e.repeat) toggleOverlay();
      return;
    }
    if (overlayOpen) {
      if (
        e.type === "keydown" &&
        e.code === "Escape" &&
        !document.querySelector(":popover-open")
      ) {
        closeOverlay();
      }
      return;
    }
    const bind = keybinds.find((b) => b.from === e.code);
    if (bind) {
      e.stopPropagation();
      e.stopImmediatePropagation();
      e.preventDefault();
      dispatchGameEvent(e.type, bind.to, bind.toKeyCode, bind.toKey);
    }
  }

  function dispatchGameEvent(
    type: string,
    code: string,
    keyCode = 0,
    keyName = "",
  ) {
    const doc = frame?.contentWindow?.document;
    if (!doc) return;

    const key =
      keyName ||
      (code.length === 1
        ? code
        : code.startsWith("Key")
          ? code.slice(3).toLowerCase()
          : code);

    const event = new KeyboardEvent(type, {
      bubbles: true,
      cancelable: true,
      composed: true,
      key,
      code,
    });

    Object.defineProperty(event, "keyCode", { get: () => keyCode });
    Object.defineProperty(event, "which", { get: () => keyCode });

    try {
      (doc.querySelector("canvas") || doc).dispatchEvent(event);
    } catch {}
  }

  const DEADZONE = 0.4;
  const previousTriggerState: Record<string, boolean> = {};
  const previousGamepadButtons: Record<number, boolean[]> = {};
  const previousGamepadAxes: Record<number, number[]> = {};

  function isTriggerActive(gp: Gamepad, trigger: GamepadTrigger | undefined) {
    if (!trigger) return false;
    if (trigger.buttons) {
      return trigger.buttons.some((b) => gp.buttons?.[b]?.pressed);
    }
    if (trigger.axes) {
      return trigger.axes.some(({ index, direction }) => {
        const val = gp.axes?.[index];
        return (
          val !== undefined &&
          (direction > 0 ? val > DEADZONE : val < -DEADZONE)
        );
      });
    }
    return false;
  }

  function detectControllerType(id = "") {
    const lower = id.toLowerCase();
    if (
      lower.includes("playstation") ||
      lower.includes("dualshock") ||
      lower.includes("dualsense")
    ) {
      return "playstation";
    }
    if (
      lower.includes("nintendo") ||
      lower.includes("joy-con") ||
      lower.includes("pro controller")
    ) {
      return "nintendo";
    }
    return "xbox";
  }

  $effect(() => {
    let rafId: number;

    function poll() {
      const gamepads = navigator.getGamepads?.() ?? [];
      let connected = false;

      for (let i = 0; i < gamepads.length; i++) {
        const gp = gamepads[i];
        if (!gp) continue;

        connected = true;
        activeControllerType = detectControllerType(gp.id);

        const prevBtns = (previousGamepadButtons[i] ??= []);
        const prevAxes = (previousGamepadAxes[i] ??= []);

        if (
          overlayMode &&
          !bindingModal &&
          gp.buttons?.[8]?.pressed &&
          gp.buttons?.[9]?.pressed &&
          !(prevBtns[8] && prevBtns[9])
        ) {
          toggleOverlay();
        }

        if (
          bindingModal?.type === "controller" &&
          bindingModal.step === "trigger"
        ) {
          let detected: GamepadTrigger | null = null;

          const btnIdx = gp.buttons?.findIndex(
            (btn, b) => btn?.pressed && !prevBtns[b],
          );
          if (btnIdx !== undefined && btnIdx >= 0) {
            detected = { buttons: [btnIdx] };
          } else if (gp.axes) {
            for (let a = 0; a < gp.axes.length; a++) {
              const val = gp.axes[a];
              const dir = val > DEADZONE ? 1 : val < -DEADZONE ? -1 : 0;
              if (dir !== 0 && dir !== (prevAxes[a] || 0)) {
                detected = { axes: [{ index: a, direction: dir }] };
                break;
              }
            }
          }

          if (detected) {
            if (bindingModal.id && bindingModal.to && game) {
              const { id, to, toKeyCode = 0, toKey } = bindingModal;
              previousTriggerState[id] = true;
              bindingModal = null;
              storage.setGamepadBind(
                game.id,
                detected,
                to,
                toKeyCode,
                toKey,
                id,
              );
            } else {
              bindingModal.trigger = detected;
              bindingModal.step = "target";
            }
          }
        } else if (!bindingModal && !overlayOpen && gamepadBinds.length > 0) {
          for (const bind of gamepadBinds) {
            const active = isTriggerActive(gp, bind.trigger);
            const wasActive = previousTriggerState[bind.id] || false;

            if (active !== wasActive) {
              dispatchGameEvent(
                active ? "keydown" : "keyup",
                bind.to,
                bind.toKeyCode,
                bind.toKey,
              );
              previousTriggerState[bind.id] = active;
            }
          }
        }

        gp.buttons?.forEach((btn, b) => (prevBtns[b] = btn?.pressed || false));
        gp.axes?.forEach(
          (val, a) =>
            (prevAxes[a] = val > DEADZONE ? 1 : val < -DEADZONE ? -1 : 0),
        );
      }

      isGamepadConnected = connected;
      if (overlayMode && gameType === "HTML")
        prepareFrame(frame?.contentWindow);
      rafId = requestAnimationFrame(poll);
    }

    rafId = requestAnimationFrame(poll);
    return () => cancelAnimationFrame(rafId);
  });

  function frameLoaded() {
    const win = frame?.contentWindow;
    if (!win) return;

    if (!frameReady) {
      setTimeout(
        () => (frameReady = true),
        Math.max(0, 700 - (Date.now() - launchStart)),
      );
    }

    if (overlayMode && !hintShown) {
      hintShown = true;
      showHint = true;
      setTimeout(() => (showHint = false), 5000);
    }

    try {
      win.addEventListener("click", () => {
        if (isKeybindsOpen) keybindsMenu?.hidePopover();
        if (isRecordingOpen) recordingMenu?.hidePopover();
        if (isEmulationOpen) emulationMenu?.hidePopover();
        if (isShadersOpen) shadersMenu?.hidePopover();
        win.focus();
      });

      for (const type of ["keydown", "keyup"] as const) {
        win.addEventListener(type, handleGameKey, true);
      }
    } catch {}
  }

  let mediaRecorder = $state<MediaRecorder | null>(null);
  let videoBlob = $state<Blob | null>(null);
  let recordedChunks: Blob[] = [];
  let fileExtension = $state("webm");

  function generateFilename() {
    const fmt = Object.fromEntries(
      new Intl.DateTimeFormat("en-US", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      })
        .formatToParts(new Date())
        .map(({ type, value }) => [type, value]),
    );

    return `Screen Recording ${fmt.year}-${fmt.month}-${fmt.day} at ${fmt.hour}-${fmt.minute} ${fmt.dayPeriod}`;
  }

  function getSupportedMimeType() {
    return (
      ["video/webm; codecs=vp9", "video/webm", "video/mp4"].find((t) =>
        MediaRecorder.isTypeSupported(t),
      ) || ""
    );
  }

  async function startRecording() {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { displaySurface: "browser" },
        audio: true,
        preferCurrentTab: true,
      });

      const [videoTrack] = stream.getVideoTracks();
      if (window.RestrictionTarget && videoTrack?.restrictTo && frame) {
        const target = await window.RestrictionTarget.fromElement(frame);
        await videoTrack.restrictTo(target);
      }

      const mimeType = getSupportedMimeType();
      const recorder = new MediaRecorder(
        stream,
        mimeType ? { mimeType } : undefined,
      );
      const actualMimeType = recorder.mimeType || "video/mp4";
      fileExtension = actualMimeType.includes("webm") ? "webm" : "mp4";

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) recordedChunks.push(e.data);
      };

      recorder.onstop = () => {
        videoBlob = new Blob(recordedChunks, { type: actualMimeType });
        recordedChunks = [];
        mediaRecorder = null;
        stream.getTracks().forEach((t) => t.stop());
        recordingMenu?.showPopover();
      };

      recorder.start();
      mediaRecorder = recorder;
      videoBlob = null;
    } catch (err) {
      console.error("Recording failed:", err);
    }
  }

  async function downloadVideo() {
    const blob = videoBlob;
    if (!blob) return;
    const filename = `${generateFilename()}.${fileExtension}`;

    const fallbackDownload = () => {
      const url = URL.createObjectURL(blob);
      const a = Object.assign(document.createElement("a"), {
        style: "display:none",
        href: url,
        download: filename,
      });
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        a.remove();
        URL.revokeObjectURL(url);
      }, 100);
    };

    if (window.showSaveFilePicker) {
      try {
        const mimeKey = fileExtension === "mp4" ? "video/mp4" : "video/webm";
        const handle = await window.showSaveFilePicker({
          startIn: "downloads",
          suggestedName: filename,
          types: [{ accept: { [mimeKey]: [`.${fileExtension}`] } }],
        });
        const writable = await handle.createWritable();
        await writable.write(blob);
        await writable.close();
      } catch (err) {
        if (!(err instanceof DOMException && err.name === "AbortError"))
          fallbackDownload();
      }
    } else {
      fallbackDownload();
    }
  }

  function emulationLoadSave() {
    const emu = frame?.contentWindow?.EJS_emulator;
    if (!emu) return;
    emu.storage.states.get(`${emu.getBaseFileName()}.state`).then((state) => {
      if (!state) return;
      emu.gameManager.loadState(state);
      emu.displayMessage(emu.localization("Save loaded"));
    });
  }

  function emulationSave() {
    const emu = frame?.contentWindow?.EJS_emulator;
    if (!emu) return;
    emu.storage.states.put(
      `${emu.getBaseFileName()}.state`,
      emu.gameManager.getState(),
    );
    emu.displayMessage(emu.localization("Saved"));
  }

  function emulationShader(newShader = "disabled") {
    const emu = frame?.contentWindow?.EJS_emulator;
    emu?.changeSettingOption("shader", newShader);
    shader = newShader;
    if (emu?.paused) {
      emu.play?.();
      requestAnimationFrame(() => requestAnimationFrame(() => emu.pause?.()));
    }
  }

  function quitCurrent() {
    if (game) {
      storage.quitActive(game.id);
      window.location.href = libraryItemUrl(game.id);
    } else {
      window.location.href = "/library";
    }
  }

  let online = $state(
    typeof navigator !== "undefined" ? navigator.onLine : true,
  );
  let isCachePresent = $state(false);
  let cacheChecked = $state(false);
  let scopeReady = $state(false);

  function waitForActive(registration: ServiceWorkerRegistration) {
    const worker = registration.installing ?? registration.waiting;
    if (!worker) return;
    return new Promise<void>((resolve) => {
      const timer = setTimeout(resolve, 3000);
      worker.addEventListener("statechange", () => {
        if (worker.state !== "activated" && worker.state !== "redundant") {
          return;
        }
        clearTimeout(timer);
        resolve();
      });
    });
  }

  const canPlay = $derived(
    Boolean(game && scopeReady && (online || isCachePresent)),
  );
  const showOffline = $derived(
    !canPlay && (!game || (scopeReady && !online && cacheChecked)),
  );

  $effect(() => {
    const id = game?.id;
    let cancelled = false;
    scopeReady = false;

    const syncGameWorker =
      typeof navigator !== "undefined" && "serviceWorker" in navigator
        ? navigator.serviceWorker
            .getRegistrations()
            .then(async (regs) => {
              await Promise.all(
                regs
                  .filter((reg) => {
                    try {
                      const scopePath = new URL(reg.scope).pathname;
                      const scriptUrl =
                        reg.active?.scriptURL ||
                        reg.waiting?.scriptURL ||
                        reg.installing?.scriptURL ||
                        "";
                      return (
                        (scopePath.startsWith("/cdn/assets/") ||
                          scopePath.startsWith("/cdn/m/")) &&
                        new URL(scriptUrl).pathname !== "/sw-cache.js"
                      );
                    } catch {
                      return false;
                    }
                  })
                  .map((reg) => reg.unregister()),
              );

              if (id && (activeVersion?.type || game?.type) === "HTML") {
                const gameCdn = getGameCdn(window.location.hostname);
                const registration = await navigator.serviceWorker
                  .register(
                    gameCdn
                      ? `/sw-cache.js?cdn=${encodeURIComponent(gameCdn)}`
                      : "/sw-cache.js",
                    { scope: `/cdn/m/h/${id}/` },
                  )
                  .catch(() => null);
                if (gameCdn && registration) await waitForActive(registration);
              }
            })
            .catch(() => {})
        : Promise.resolve();

    syncGameWorker.finally(() => {
      if (!cancelled) scopeReady = true;
    });

    if (!id || typeof caches === "undefined") {
      isCachePresent = false;
      cacheChecked = true;
      return () => {
        cancelled = true;
      };
    }

    const targetVer = activeVersion?.assetVer || "";
    cacheChecked = false;

    caches
      .has(`game-${id}`)
      .then(async (has) => {
        if (cancelled) return;
        if (!has) {
          isCachePresent = false;
          cacheChecked = true;
          if (storage.downloaded[id]) {
            storage.removeDownloaded(id);
          }
          return;
        }
        if (!targetVer) {
          isCachePresent = true;
          cacheChecked = true;
          return;
        }
        const cache = await caches.open(`game-${id}`);
        const requests = await cache.keys();
        if (cancelled) return;
        const segment = `/${id}/${targetVer}/`;
        isCachePresent = requests.some((req) => {
          const pathname = new URL(req.url).pathname;
          let decoded = pathname;
          try {
            decoded = decodeURIComponent(pathname);
          } catch {}
          return decoded.includes(segment);
        });
        cacheChecked = true;
      })
      .catch(() => {
        if (cancelled) return;
        isCachePresent = false;
        cacheChecked = true;
      });

    return () => {
      cancelled = true;
    };
  });

  $effect(() => {
    if (!canPlay) closeOverlay();
  });

  $effect(() => {
    if (!overlayMode) closeOverlay();
  });

  $effect(() => {
    if (!canPlay) {
      if (isEmulationOpen) emulationMenu?.hidePopover();
      if (isShadersOpen) shadersMenu?.hidePopover();
      if (isKeybindsOpen) keybindsMenu?.hidePopover();
      if (isRecordingOpen) recordingMenu?.hidePopover();
    }
  });
</script>

{#snippet gamepadIcons(trigger: GamepadTrigger | undefined)}
  {#if trigger?.buttons}
    {#each trigger.buttons as btn}
      <KenneyGamepadIcon button={btn} type={activeControllerType} />
    {/each}
  {/if}
  {#if trigger?.axes}
    {#each trigger.axes as axis}
      <KenneyGamepadIcon {axis} type={activeControllerType} />
    {/each}
  {/if}
{/snippet}

<Head ads={false} />

<svelte:window
  bind:online
  onkeydown={handleGameKey}
  onkeyup={handleGameKey}
  onpagehide={() => discordPresence.clearOnPageHide()}
/>

{#snippet shortcutHint(key: MessageKey)}
  {@const [before, after] = t(key).split("{keys}")}
  {#if before?.trim()}<span>{before.trim()}</span>{/if}
  <ShortcutKeys shortcut={storage.settings.overlayShortcut} size="size-7" />
  {#if after?.trim()}<span>{after.trim()}</span>{/if}
{/snippet}

{#if overlayOpen}
  <button
    type="button"
    tabindex="-1"
    aria-label={t("common.resume")}
    onclick={closeOverlay}
    out:fade={{ duration: 120 }}
    class="fixed inset-0 z-10 cursor-default bg-background/30 backdrop-blur-md transition-opacity duration-200 starting:opacity-0"
  ></button>
{/if}

{#if overlayMode && !overlayOpen && canPlay}
  <Button
    variant="overlay"
    size="icon"
    aria-label={t("launch.showControls")}
    onclick={openOverlay}
    class="fixed top-[calc(0.75rem+var(--spacing-safe-top))] right-3 z-20 hidden pointer-coarse:flex"
  >
    <Menu size="16" />
  </Button>
{/if}

{#if showHint}
  <div
    role="status"
    transition:fade={{ duration: 200 }}
    class="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 px-3 py-2 rounded-xl bg-card border border-border shadow-lg text-sm whitespace-nowrap pointer-coarse:hidden"
  >
    {@render shortcutHint("launch.controlsHint")}
  </div>
{/if}

<div
  bind:this={overlayPanel}
  tabindex="-1"
  data-overlay-style={storage.settings.overlay}
  class="group fixed z-20 items-center outline-none {toolbarClass[
    storage.settings.overlay
  ] ?? toolbarClass.default} {overlayMode && !overlayOpen
    ? 'hidden opacity-0 duration-120'
    : 'flex duration-200'}"
  inert={overlayMode && !overlayOpen}
>
  {#if overlayMode}
    <div class="flex items-center gap-3 min-w-0">
      {#if game}
        <img
          {@attach artFallback}
          draggable="false"
          class="size-12 rounded-lg shrink-0"
          src={`/cdn/assets/assets/${game.id}/icon.webp`}
          alt=""
        />
      {/if}
      <div class="min-w-0 flex flex-col gap-0.5">
        <p class="font-medium truncate">
          <Obfuscate text={game?.title ?? t("common.offline")} />
        </p>
        <p class="text-xs text-muted flex items-center gap-1">
          <Clock size="12" />
          <span class="tabular-nums">{sessionLabel}</span>
        </p>
      </div>
    </div>
    <div class="flex gap-2">
      <Button class="flex-1 justify-center" onclick={closeOverlay}>
        <Pause size="16" />
        <span><Obfuscate text={t("common.resume")} /></span>
      </Button>
      {#if canQuit}
        <Button
          variant="overlay"
          class="flex-1 justify-center"
          onclick={quitGame}
        >
          <X size="16" />
          <span><Obfuscate text={t("common.quit")} /></span>
        </Button>
      {/if}
    </div>
  {:else}
    <div
      class="group-data-[overlay-style=compact]:hidden flex items-center gap-2 text-sm min-w-0 flex-1 pr-2"
    >
      {#if game}
        <img
          {@attach artFallback}
          draggable="false"
          class="size-8 rounded-lg shrink-0"
          src={`/cdn/assets/assets/${game.id}/icon.webp`}
          alt=""
        />
        <p class="truncate"><Obfuscate text={game.title} /></p>
      {:else}
        <p class="truncate"><Obfuscate text={t("common.offline")} /></p>
      {/if}
    </div>
  {/if}
  <div
    class="flex items-center gap-1.5 sm:gap-2 shrink-0 group-data-[overlay-style=overlay]:flex-col group-data-[overlay-style=overlay]:items-stretch"
  >
    {#if (activeVersion?.type || game?.type) === "Emulation"}
      <Button
        variant="overlay"
        popovertarget="emulation"
        disabled={!canPlay}
        aria-label={t("launch.systemOptions")}
        data-active={isEmulationOpen}
        class="[anchor-name:--emulation-button] {toolbarButton}"
      >
        <Gamepad size="16" />
        <span class={toolbarLabel}>
          <Obfuscate text={t("common.emulation")} />
        </span>
      </Button>
      <div
        popover="auto"
        id="emulation"
        bind:this={emulationMenu}
        ontoggle={(e) => (isEmulationOpen = e.newState === "open")}
        class="[&:popover-open]:flex flex-col bg-card rounded-lg text-inherit [position-anchor:--emulation-button] [position-area:bottom_span-left] md:group-data-[overlay-style=default]:[position-area:bottom_span-right] group-data-[overlay-style=compact]:[position-area:bottom_span-left] {overlayPopover} mt-2.5 z-20 p-1 overflow-visible border border-input"
      >
        <MenuItem
          onclick={() => {
            emulationMenu?.hidePopover();
            emulationSave();
          }}
        >
          <Save size="16" />
          <span><Obfuscate text={t("common.save")} /></span>
        </MenuItem>
        <MenuItem
          onclick={() => {
            emulationMenu?.hidePopover();
            emulationLoadSave();
          }}
        >
          <FolderOpen size="16" />
          <span><Obfuscate text={t("launch.loadSave")} /></span>
        </MenuItem>
        <MenuItem
          popovertarget="shaders"
          data-active={isShadersOpen}
          class="[anchor-name:--shaders-button] justify-between"
        >
          <span class="flex items-center gap-2">
            <SwatchBook size="16" />
            <span><Obfuscate text={t("launch.shaders")} /></span>
          </span>
          <ChevronRight size="16" />
        </MenuItem>
        <div
          popover="auto"
          id="shaders"
          bind:this={shadersMenu}
          ontoggle={(e) => (isShadersOpen = e.newState === "open")}
          class="[&:popover-open]:flex flex-col bg-card rounded-lg text-inherit [position-anchor:--shaders-button] [position-area:left_span-bottom] md:group-data-[overlay-style=default]:[position-area:right_span-bottom] group-data-[overlay-style=compact]:[position-area:left_span-bottom] group-data-[overlay-style=overlay]:[position-area:left_span-bottom] z-20 p-1 overflow-visible border border-input min-w-36"
        >
          {#each SHADERS as [id, label]}
            <MenuItem
              onclick={() => {
                emulationShader(id);
              }}
              class="justify-between"
            >
              <span><Obfuscate text={label} /></span>
              {#if shader === id}
                <Check size="16" />
              {/if}
            </MenuItem>
          {/each}
        </div>
      </div>
    {/if}
    <Button
      variant="overlay"
      popovertarget="keybinds"
      disabled={!canPlay}
      aria-label={t("launch.inputMapping")}
      data-active={isKeybindsOpen}
      class="[anchor-name:--keybinds-button] {toolbarButton} {isGamepadConnected
        ? 'group-data-[overlay-style=compact]:w-auto group-data-[overlay-style=compact]:px-2'
        : ''} outline-none"
    >
      <Keyboard size="16" />
      {#if isGamepadConnected}
        <Gamepad2 size="16" />
      {/if}
      <span class={toolbarLabel}>
        <Obfuscate text={t("common.keybinds")} />
      </span>
    </Button>
    <div
      ontoggle={(e) => {
        isKeybindsOpen = e.newState === "open";
        if (e.newState === "closed") {
          bindingModal = null;
          frame?.contentWindow?.focus();
        }
      }}
      popover="auto"
      id="keybinds"
      tabindex="-1"
      bind:this={keybindsMenu}
      class="[&:popover-open]:flex flex-col bg-card rounded-xl text-foreground [position-anchor:--keybinds-button] [position-area:bottom_span-left] md:group-data-[overlay-style=default]:[position-area:bottom_center] md:group-data-[overlay-style=compact]:[position-area:bottom_span-right] mt-2.5 group-data-[overlay-style=compact]:mr-2.5 group-data-[overlay-style=compact]:mt-4 {overlayPopover} z-20 p-3 border border-input w-80 max-w-[calc(100vw-2rem)] gap-2 max-h-[calc(100dvh-5rem)] overflow-y-auto outline-none"
    >
      {#if bindingModal}
        <div class="flex flex-col items-center justify-center gap-2.5 py-3">
          <p class="text-sm font-medium">
            <Obfuscate
              text={bindingModal.step === "trigger"
                ? bindingModal.type === "keyboard"
                  ? t("launch.pressKey")
                  : t("launch.pressControllerInput")
                : t("launch.pressTargetKey")}
            />
          </p>
          <div class="flex items-center gap-2.5">
            <div
              data-listening={bindingModal.step === "trigger"}
              class="flex size-10 shrink-0 items-center justify-center rounded-lg border border-input bg-secondary/40 transition-colors data-[listening=true]:border-foreground/50 data-[listening=true]:bg-secondary"
            >
              {#if bindingModal.step === "trigger"}
                {#if bindingModal.type === "keyboard"}
                  <Keyboard size="18" />
                {:else}
                  <Gamepad2 size="18" />
                {/if}
              {:else if bindingModal.type === "keyboard"}
                <KenneyKeyboardIcon key={bindingModal.from} />
              {:else}
                {@render gamepadIcons(bindingModal.trigger)}
              {/if}
            </div>
            <ChevronRight size="16" class="text-muted shrink-0" />
            <div
              data-listening={bindingModal.step === "target"}
              class="flex size-10 shrink-0 items-center justify-center rounded-lg border border-input bg-secondary/40 transition-colors data-[listening=true]:border-foreground/50 data-[listening=true]:bg-secondary"
            >
              {#if bindingModal.step === "trigger" && bindingModal.to}
                <KenneyKeyboardIcon key={bindingModal.to} />
              {:else}
                <Keyboard
                  size="18"
                  class={bindingModal.step === "target" ? "" : "text-muted"}
                />
              {/if}
            </div>
          </div>
          <p class="text-xs text-muted">
            <Obfuscate text={t("launch.pressEscToCancel")} />
          </p>
        </div>
      {:else}
        <div class="flex gap-2">
          <Button
            variant="outline"
            onclick={() => (controlsTab = "keyboard")}
            aria-pressed={controlsTab === "keyboard"}
            class="flex-1 justify-center"
          >
            <Keyboard size="16" />
            <span><Obfuscate text={t("launch.keyboard")} /></span>
            {#if keybinds.length > 0}
              <span
                class="text-xs size-5 flex items-center justify-center rounded-full bg-current/15"
              >
                {keybinds.length}
              </span>
            {/if}
          </Button>
          <Button
            variant="outline"
            onclick={() => (controlsTab = "controller")}
            aria-pressed={controlsTab === "controller"}
            class="flex-1 justify-center"
          >
            <Gamepad2 size="16" />
            <span><Obfuscate text={t("launch.controller")} /></span>
            {#if gamepadBinds.length > 0}
              <span
                class="text-xs size-5 flex items-center justify-center rounded-full bg-current/15"
              >
                {gamepadBinds.length}
              </span>
            {/if}
          </Button>
        </div>
        {#if controlsTab === "controller" && !isGamepadConnected}
          <div
            class="flex flex-col items-center justify-center p-4 text-center gap-1.5"
          >
            <Gamepad2 size="24" />
            <p class="text-sm">
              <Obfuscate text={t("launch.noControllerDetected")} />
            </p>
          </div>
        {:else if activeBinds.length === 0}
          <div
            class="flex flex-col items-center justify-center p-4 text-center gap-1.5"
          >
            {#if controlsTab === "keyboard"}
              <Keyboard size="24" />
              <p class="text-sm">
                <Obfuscate text={t("launch.noCustomKeybinds")} />
              </p>
            {:else}
              <Gamepad2 size="24" />
              <p class="text-sm">
                <Obfuscate text={t("launch.noControllerKeybinds")} />
              </p>
            {/if}
          </div>
        {:else}
          <div class="flex flex-col gap-1.5 max-h-56 overflow-y-auto pr-0.5">
            {#each activeBinds as bind (bind.id)}
              <div
                class="flex items-center justify-between gap-2 p-1.5 rounded-lg bg-secondary/50 border border-border"
              >
                <div class="flex items-center gap-1.5">
                  <button
                    onclick={() =>
                      startBinding({
                        ...bind,
                        type: controlsTab,
                        step: "trigger",
                      })}
                    class="flex items-center justify-center p-0.5 rounded-md cursor-pointer outline-none bg-card border border-input hover:bg-secondary transition-colors"
                  >
                    {#if "from" in bind}
                      <KenneyKeyboardIcon key={bind.from} />
                    {:else}
                      {@render gamepadIcons(bind.trigger)}
                    {/if}
                  </button>
                  <ChevronRight size="14" class="text-muted shrink-0" />
                  <button
                    onclick={() =>
                      startBinding({
                        ...bind,
                        type: controlsTab,
                        step: "target",
                      })}
                    class="flex items-center justify-center p-0.5 rounded-md cursor-pointer outline-none bg-card border border-input hover:bg-secondary transition-colors"
                  >
                    <KenneyKeyboardIcon key={bind.to} />
                  </button>
                </div>
                <Button
                  variant="outline"
                  size="icon-sm"
                  class="shrink-0"
                  onclick={() => removeBind(bind.id)}
                  aria-label={t("launch.removeEntry")}
                >
                  <Trash size="14" />
                </Button>
              </div>
            {/each}
          </div>
        {/if}
        <div class="flex gap-2">
          <Button
            variant="outline"
            disabled={controlsTab === "controller" && !isGamepadConnected}
            class="flex-1 justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            onclick={() => startBinding({ type: controlsTab, step: "trigger" })}
          >
            <Plus size="16" />
            <span><Obfuscate text={t("launch.addKeybind")} /></span>
          </Button>
          {#if activeBinds.length > 0}
            <Button variant="outline" onclick={clearBinds}>
              <span><Obfuscate text={t("common.clear")} /></span>
            </Button>
          {/if}
        </div>
      {/if}
    </div>
    <Button
      variant="overlay"
      onclick={() => {
        if (overlayMode) document.documentElement.requestFullscreen();
        else frame?.requestFullscreen();
        closeOverlay();
      }}
      disabled={!canPlay}
      aria-label={t("common.fullscreen")}
      class={toolbarButton}
    >
      <Maximize size="16" />
      <span class={toolbarLabel}>
        <Obfuscate text={t("common.fullscreen")} />
      </span>
    </Button>
    <Button
      variant="overlay"
      popovertarget="recording"
      disabled={!canPlay}
      aria-label={mediaRecorder ? t("launch.recording") : t("launch.record")}
      data-active={isRecordingOpen}
      class="[anchor-name:--recording-button] {toolbarButton}"
    >
      {#if mediaRecorder}
        <span class="size-4 flex items-center justify-center shrink-0">
          <span class="size-2 rounded-full bg-red-500 animate-pulse"></span>
        </span>
      {:else}
        <Video size="16" />
      {/if}
      <span class={toolbarLabel}>
        <Obfuscate
          text={mediaRecorder ? t("launch.recording") : t("launch.record")}
        />
      </span>
    </Button>
    <div
      popover="auto"
      id="recording"
      bind:this={recordingMenu}
      ontoggle={(e) => (isRecordingOpen = e.newState === "open")}
      class="[&:popover-open]:flex flex-col bg-card rounded-lg text-inherit [position-anchor:--recording-button] [position-area:bottom_span-left] md:[position-area:bottom_center] mt-2.5 group-data-[overlay-style=compact]:mt-4 {overlayPopover} z-20 p-1 border border-input min-w-38"
    >
      {#if videoBlob}
        <MenuItem
          onclick={() => {
            recordingMenu?.hidePopover();
            downloadVideo();
          }}
        >
          <Download size="16" />
          <span><Obfuscate text={t("launch.downloadRecording")} /></span>
        </MenuItem>
      {/if}
      {#if mediaRecorder}
        <MenuItem onclick={() => mediaRecorder?.stop()}>
          <X size="16" />
          <span><Obfuscate text={t("launch.stopRecording")} /></span>
        </MenuItem>
      {:else}
        <MenuItem
          onclick={() => {
            recordingMenu?.hidePopover();
            startRecording();
          }}
        >
          <Disc size="16" />
          <span><Obfuscate text={t("launch.startRecording")} /></span>
        </MenuItem>
      {/if}
    </div>
    <Button
      variant="overlay"
      onclick={() => {
        closeOverlay();
        frame?.contentWindow?.location.reload();
      }}
      disabled={!canPlay}
      aria-label={t("common.reload")}
      class={toolbarButton}
    >
      <RotateCw size="16" />
      <span class={toolbarLabel}>
        <Obfuscate text={t("common.reload")} />
      </span>
    </Button>
    {#if canQuit && !overlayMode}
      <Button
        variant="overlay"
        onclick={quitGame}
        aria-label={t("common.close")}
        class={toolbarButton}
      >
        <X size="16" />
        <span class={toolbarLabel}>
          <Obfuscate text={t("common.quit")} />
        </span>
      </Button>
    {/if}
  </div>
  {#if overlayMode}
    <p
      class="mt-auto pt-2 flex items-center gap-1.5 text-xs text-muted pointer-coarse:hidden"
    >
      {@render shortcutHint("launch.closeHint")}
    </p>
  {/if}
</div>

<div
  data-overlay-style={storage.settings.overlay}
  inert={overlayOpen}
  class="fixed data-[overlay-style=default]:top-[calc(4.25rem+var(--spacing-safe-top))] data-[overlay-style=compact]:top-safe-top data-[overlay-style=overlay]:top-safe-top bottom-0 right-0 left-0 w-full flex items-center justify-center"
>
  {#if canPlay && (!frameReady || !launchAdDone)}
    <div
      role="status"
      aria-label={t("common.loading")}
      out:fade={{ duration: 250 }}
      class="absolute inset-0 z-10 bg-background flex flex-col items-center justify-center p-6 overflow-hidden"
    >
      <div
        bind:this={loadingInfo}
        class="flex flex-col items-center justify-center gap-5 shrink-0"
      >
        {#if game}
          <img
            {@attach artFallback}
            draggable="false"
            class="size-20 rounded-2xl transition-[opacity,scale] duration-300 starting:opacity-0 starting:scale-90"
            src={`/cdn/assets/assets/${game.id}/icon.webp`}
            alt=""
          />
        {/if}
        <div class="flex flex-col items-center gap-3 w-48 max-w-full">
          <p class="font-medium truncate max-w-full">
            <Obfuscate text={game?.title ?? ""} />
          </p>
          <div class="h-1 w-full rounded-full bg-secondary overflow-hidden">
            <div
              class="h-full w-2/5 rounded-full bg-primary animate-loading-bar motion-reduce:animate-none motion-reduce:w-full motion-reduce:opacity-60"
            ></div>
          </div>
        </div>
      </div>
      {#if hasLaunchAd}
        <div
          bind:this={launchAdSlot}
          data-filled={launchAdFilled}
          class="w-full max-w-xl min-h-0 overflow-hidden data-[filled=false]:absolute data-[filled=false]:invisible"
        >
          <NativeBanner
            src={launchAdSrc}
            containerId={launchAdId}
            onfill={launchAdFill}
            class="pt-8"
          />
        </div>
      {/if}
    </div>
  {/if}
  {#if canPlay}
    <iframe
      bind:this={frame}
      onload={frameLoaded}
      title={t("launch.contentFrame")}
      class="bg-background select-none max-h-full max-w-full {aspectRatio}"
      src={framePath}
      allow="display-capture; autoplay; gamepad"
      sandbox="allow-forms allow-scripts allow-same-origin allow-modals allow-pointer-lock allow-downloads"
      style="isolation: isolate; transform-style: flat;"
    ></iframe>
  {:else if showOffline}
    <Offline
      class="max-h-full max-w-full"
      title={game ? t("launch.notDownloaded") : t("offline.title")}
      description={game
        ? t("launch.notDownloadedDescription")
        : t("offline.description")}
    />
  {/if}
</div>
