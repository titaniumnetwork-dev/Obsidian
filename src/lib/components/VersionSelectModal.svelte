<script>
  import { Play, X } from "#lib/components/icons";
  import Button from "#lib/components/ui/Button.svelte";
  import Switch from "#lib/components/ui/Switch.svelte";
  import { storage } from "#lib/storage.svelte.js";
  import { getGameVersions } from "#lib/versions.js";
  import Obfuscate from "./Obfuscate.svelte";

  let { game = $bindable(null) } = $props();

  let dialogElement = $state(null);
  let renderedGame = $state(null);
  let closeClearTimer = null;
  let online = $state(typeof window !== "undefined" ? navigator.onLine : true);
  let rememberChoice = $state(
    typeof window !== "undefined"
      ? localStorage.getItem("rememberVersionChoice") !== "false"
      : true,
  );

  const versions = $derived(renderedGame ? getGameVersions(renderedGame) : []);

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

  function handleTransitionEnd(e) {
    if (e.target !== dialogElement || dialogElement?.open || game) return;
    clearCloseTimer();
    renderedGame = null;
  }

  function handleDialogClick(e) {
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

  function selectVersion(ver) {
    const targetGame = renderedGame || game;
    if (!targetGame) return;

    if (rememberChoice) {
      storage.setGameVersion(targetGame.id, ver.key);
    }

    closeModal();
    storage.setActive(targetGame.id, false, ver.key);
  }
</script>

<svelte:window bind:online />

<dialog
  bind:this={dialogElement}
  tabindex="-1"
  onclick={handleDialogClick}
  onclose={handleClose}
  ontransitionend={handleTransitionEnd}
  class="m-auto w-full max-w-[calc(100vw-2rem)] sm:max-w-md bg-card p-4 sm:p-5 open:flex rounded-xl border border-input outline-none text-foreground flex-col gap-4 transition-all duration-200 transition-discrete opacity-0 scale-95 open:opacity-100 open:scale-100 starting:open:opacity-0 starting:open:scale-95 backdrop:transition-all backdrop:duration-200 backdrop:transition-discrete backdrop:bg-transparent backdrop:backdrop-blur-none open:backdrop:bg-black/20 open:backdrop:backdrop-blur-xs starting:open:backdrop:bg-transparent starting:open:backdrop:backdrop-blur-none pointer-events-auto"
>
  {#if renderedGame}
    {@const downloadedMap = storage.downloaded[renderedGame.id] || {}}
    <div class="flex items-center justify-between gap-3">
      <div class="flex items-center gap-3 min-w-0">
        <img
          src="/cdn/assets/assets/{renderedGame.id}/icon.webp"
          alt=""
          draggable="false"
          class="size-10 rounded-lg object-cover shrink-0 select-none"
        />
        <div class="min-w-0">
          <p class="font-semibold leading-tight truncate">
            <Obfuscate text={`Play ${renderedGame.title}`} />
          </p>
          <p class="text-sm text-muted truncate">
            Which version do you want to play?
          </p>
        </div>
      </div>
      <Button
        variant="outline"
        size="icon-sm"
        onclick={closeModal}
        aria-label="Close"
        class="shrink-0"
      >
        <X size="16" />
      </Button>
    </div>

    <div
      class="rounded-lg border border-border bg-secondary/30 p-1.5 flex flex-col gap-1 max-h-72 overflow-y-auto"
    >
      {#each versions as ver (ver.key)}
        {@const isDownloaded = Boolean(downloadedMap[ver.key])}
        <button
          type="button"
          disabled={!online && !isDownloaded}
          onclick={() => selectVersion(ver)}
          class="group w-full px-3 py-2.5 rounded-md flex items-center justify-between gap-3 text-left cursor-pointer transition-colors hover:bg-secondary active:bg-secondary/80 disabled:opacity-45 disabled:cursor-default disabled:hover:bg-transparent"
        >
          <div class="min-w-0">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="text-sm font-medium">{ver.label}</span>
              {#if ver.recommended}
                <span
                  class="h-5 px-2 rounded-full bg-input/30 border border-input text-[11px] font-medium flex items-center shrink-0"
                >
                  Recommended
                </span>
              {/if}
              {#if isDownloaded}
                <span
                  class="h-5 px-2 rounded-full bg-input/30 border border-input text-[11px] font-medium flex items-center shrink-0"
                >
                  Offline
                </span>
              {/if}
            </div>
            {#if ver.description}
              <p class="text-xs text-muted mt-0.5 leading-snug">
                {ver.description}
              </p>
            {/if}
          </div>
          <Play
            size="18"
            class="shrink-0 text-muted opacity-0 group-hover:opacity-100 group-disabled:hidden transition-opacity"
          />
        </button>
      {/each}
    </div>

    <label
      class="flex items-center justify-between gap-3 rounded-lg border border-border bg-secondary/30 px-3 py-2.5 cursor-pointer select-none"
    >
      <div class="min-w-0">
        <p class="text-sm font-medium leading-tight">Remember my choice</p>
        <p class="text-xs text-muted mt-0.5">
          Change anytime from the version dropdown
        </p>
      </div>
      <Switch
        aria-label="Remember my choice"
        bind:checked={rememberChoice}
        onchange={() => {
          try {
            localStorage.setItem(
              "rememberVersionChoice",
              String(rememberChoice),
            );
          } catch {}
        }}
      />
    </label>
  {/if}
</dialog>
