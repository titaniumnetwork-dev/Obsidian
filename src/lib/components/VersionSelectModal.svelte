<script lang="ts">
  import { t } from "#lib/i18n.svelte.ts";
  import { artFallback } from "#lib/art.ts";
  import { Check, Play, X } from "#lib/components/icons/index.ts";
  import Button from "#lib/components/ui/Button.svelte";
  import Checkbox from "#lib/components/ui/Checkbox.svelte";
  import Pill from "#lib/components/ui/Pill.svelte";
  import { storage } from "#lib/storage.svelte.ts";
  import type { CatalogItem, GameVersion } from "#lib/types.ts";
  import { getGameVersions, resolveGameVersion } from "#lib/versions.ts";
  import Obfuscate from "./Obfuscate.svelte";

  let { game = $bindable(null) }: { game?: CatalogItem | null } = $props();

  let dialogElement = $state<HTMLDialogElement | null>(null);
  let renderedGame = $state<CatalogItem | null>(null);
  let closeClearTimer: ReturnType<typeof setTimeout> | null = null;
  let online = $state(typeof window !== "undefined" ? navigator.onLine : true);
  let rememberChoice = $state(
    typeof window !== "undefined"
      ? localStorage.getItem("rememberVersionChoice") !== "false"
      : true,
  );

  let selectedKey = $state<string | null>(null);

  const versions = $derived(renderedGame ? getGameVersions(renderedGame) : []);
  const downloadedMap = $derived(
    renderedGame ? storage.downloaded[renderedGame.id] || {} : {},
  );
  const selectedVersion = $derived(
    versions.find((ver) => ver.key === selectedKey) ?? null,
  );

  function isAvailable(ver: GameVersion) {
    return online || Boolean(downloadedMap[ver.key]);
  }

  function initialKey(target: CatalogItem) {
    const list = getGameVersions(target);
    const downloaded = storage.downloaded[target.id] || {};
    const usable = (ver: GameVersion | null): ver is GameVersion =>
      Boolean(ver && (online || downloaded[ver.key]));
    const preferred = resolveGameVersion(
      target,
      storage.selectedVersions[target.id],
    );
    if (usable(preferred)) return preferred.key;
    return list.find(usable)?.key ?? null;
  }

  function saveRememberChoice() {
    try {
      localStorage.setItem("rememberVersionChoice", String(rememberChoice));
    } catch {}
  }

  function clearCloseTimer() {
    if (closeClearTimer !== null) {
      clearTimeout(closeClearTimer);
      closeClearTimer = null;
    }
  }

  $effect(() => {
    if (!dialogElement) return;
    if (game) {
      clearCloseTimer();
      if (renderedGame?.id !== game.id || !dialogElement.open) {
        selectedKey = initialKey(game);
      }
      renderedGame = game;
      if (typeof window !== "undefined") {
        try {
          rememberChoice =
            localStorage.getItem("rememberVersionChoice") !== "false";
        } catch {
          rememberChoice = true;
        }
      }
      if (!dialogElement.open) {
        if (document.activeElement instanceof HTMLElement) {
          document.activeElement.blur();
        }
        dialogElement.showModal();
        dialogElement.focus({ preventScroll: true });
      }
    } else if (dialogElement.open) {
      dialogElement.close();
    }
  });

  function closeModal() {
    dialogElement?.close();
    game = null;
  }

  function handleClose() {
    game = null;
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    clearCloseTimer();
    closeClearTimer = setTimeout(() => {
      if (!dialogElement?.open && !game) {
        renderedGame = null;
      }
      closeClearTimer = null;
    }, 220);
  }

  function handleTransitionEnd(e: TransitionEvent) {
    if (e.target !== dialogElement || dialogElement?.open || game) return;
    clearCloseTimer();
    renderedGame = null;
  }

  function handleDialogClick(e: MouseEvent) {
    if (!dialogElement || e.target !== dialogElement) return;
    const rect = dialogElement.getBoundingClientRect();
    const isOutside =
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom;

    if (isOutside) {
      closeModal();
    }
  }

  function selectVersion(ver: GameVersion) {
    const targetGame = renderedGame || game;
    if (!targetGame) return;

    if (rememberChoice) {
      storage.setGameVersion(targetGame.id, ver.key);
    }

    closeModal();
    storage.setActive(targetGame.id, ver.key);
  }
</script>

<svelte:window bind:online />

<dialog
  bind:this={dialogElement}
  tabindex="-1"
  aria-labelledby="version-dialog-title"
  onclick={handleDialogClick}
  onclose={handleClose}
  ontransitionend={handleTransitionEnd}
  class="m-auto w-full max-w-[calc(100vw-2rem)] sm:max-w-md bg-card p-0 open:flex rounded-xl border border-border outline-none text-foreground flex-col transition-all duration-200 transition-discrete opacity-0 scale-95 open:opacity-100 open:scale-100 starting:open:opacity-0 starting:open:scale-95 backdrop:transition-all backdrop:duration-200 backdrop:transition-discrete backdrop:bg-transparent backdrop:backdrop-blur-none open:backdrop:bg-black/40 open:backdrop:backdrop-blur-xs starting:open:backdrop:bg-transparent starting:open:backdrop:backdrop-blur-none pointer-events-auto"
>
  {#if renderedGame}
    <div class="flex items-center gap-3 p-4">
      <img
        {@attach artFallback}
        src="/cdn/assets/assets/{renderedGame.id}/icon.webp"
        alt=""
        draggable="false"
        class="size-10 rounded-lg object-cover shrink-0 select-none"
      />
      <div class="min-w-0 flex-1">
        <p
          id="version-dialog-title"
          class="font-semibold leading-tight truncate"
        >
          {t("versions.choose")}
        </p>
        <p class="text-sm text-muted truncate">
          <Obfuscate text={renderedGame.title} />
        </p>
      </div>
      <Button
        variant="ghost"
        size="icon-sm"
        onclick={closeModal}
        aria-label={t("common.close")}
        class="shrink-0 self-start text-muted hover:text-foreground"
      >
        <X size="16" />
      </Button>
    </div>

    <div
      role="radiogroup"
      aria-labelledby="version-dialog-title"
      class="px-4 flex flex-col gap-1.5 max-h-80 overflow-y-auto"
    >
      {#each versions as ver (ver.key)}
        {const isDownloaded = $derived(Boolean(downloadedMap[ver.key]))}
        <button
          type="button"
          role="radio"
          aria-checked={selectedKey === ver.key}
          data-selected={selectedKey === ver.key}
          disabled={!isAvailable(ver)}
          onclick={() => (selectedKey = ver.key)}
          ondblclick={() => selectVersion(ver)}
          class="group/ver w-full p-3 rounded-lg border border-input bg-input/30 flex items-start gap-3 text-left cursor-pointer transition-colors hover:not-disabled:not-selected:bg-secondary selected:bg-secondary disabled:opacity-50 disabled:cursor-default"
        >
          <span
            class="mt-0.5 size-4 shrink-0 rounded-full border border-input flex items-center justify-center group-selected/ver:border-primary group-selected/ver:bg-primary group-selected/ver:text-primary-foreground"
          >
            <Check size="11" class="hidden group-selected/ver:block" />
          </span>
          <span class="min-w-0 flex-1 flex flex-col gap-0.5">
            <span class="flex items-center gap-1.5 flex-wrap">
              <span class="text-sm font-medium">{ver.label}</span>
              {#if ver.recommended}
                <Pill size="sm" class="group-selected/ver:bg-input">
                  {t("game.recommended")}
                </Pill>
              {/if}
              {#if isDownloaded}
                <Pill size="sm" class="group-selected/ver:bg-input">
                  {t("common.offline")}
                </Pill>
              {/if}
            </span>
            {#if ver.description}
              <span class="text-xs text-muted leading-snug">
                {ver.description}
              </span>
            {/if}
          </span>
        </button>
      {/each}
    </div>

    <div class="flex items-center justify-between gap-3 p-4">
      <Checkbox
        bind:checked={rememberChoice}
        onchange={saveRememberChoice}
        class="-ml-2 min-w-0"
      >
        {t("versions.remember")}
      </Checkbox>
      <Button
        disabled={!selectedVersion || !isAvailable(selectedVersion)}
        onclick={() => selectedVersion && selectVersion(selectedVersion)}
        class="shrink-0 px-4 justify-center"
      >
        <Play size="16" />
        <span>{t("common.play")}</span>
      </Button>
    </div>
  {/if}
</dialog>
