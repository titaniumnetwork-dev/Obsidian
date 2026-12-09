<script>
  import { Check, X } from "#lib/components/icons";
  import Button from "#lib/components/ui/Button.svelte";
  import { storage } from "#lib/storage.svelte.js";
  import { getGameVersions } from "#lib/versions.js";

  let { game = $bindable(null) } = $props();

  let dialogElement = $state(null);
  let rememberChoice = $state(
    typeof localStorage !== "undefined"
      ? localStorage.getItem("rememberVersionChoice") !== "false"
      : true,
  );

  const versions = $derived(game ? getGameVersions(game) : []);

  $effect(() => {
    if (!dialogElement) return;
    if (game) {
      try {
        rememberChoice =
          localStorage.getItem("rememberVersionChoice") !== "false";
      } catch {
        rememberChoice = true;
      }
      if (!dialogElement.open) {
        dialogElement.showModal();
      }
    } else if (dialogElement.open) {
      dialogElement.close();
    }
  });

  function closeModal() {
    dialogElement?.close();
    game = null;
  }

  function handleDialogClick(e) {
    if (!dialogElement) return;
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
    const targetGame = game;
    if (!targetGame) return;

    if (rememberChoice) {
      storage.setGameVersion(targetGame.id, ver.key);
    }

    closeModal();
    storage.setActive(targetGame.id, false, ver.key);
  }
</script>

<dialog
  bind:this={dialogElement}
  onclick={handleDialogClick}
  onclose={() => (game = null)}
  class="m-auto w-full max-w-[calc(100vw-2rem)] sm:max-w-md bg-card p-4 open:flex rounded-xl border border-input outline-none text-foreground flex-col gap-4 transition-all duration-200 transition-discrete opacity-0 scale-95 open:opacity-100 open:scale-100 starting:open:opacity-0 starting:open:scale-95 backdrop:transition-all backdrop:duration-200 backdrop:transition-discrete backdrop:bg-transparent backdrop:backdrop-blur-none open:backdrop:bg-black/10 open:backdrop:backdrop-blur-xs starting:open:backdrop:bg-transparent starting:open:backdrop:backdrop-blur-none pointer-events-auto"
>
  {#if game}
    <div class="flex items-start justify-between gap-3">
      <div class="min-w-0">
        <p class="font-medium truncate">Play {game.title}</p>
        <p class="text-sm text-muted">Which version do you want to play?</p>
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
      class="rounded-lg border border-border divide-y divide-border overflow-hidden max-h-72 overflow-y-auto"
    >
      {#each versions as ver (ver.key)}
        <button
          type="button"
          onclick={() => selectVersion(ver)}
          class="w-full px-3.5 py-2.5 flex flex-col items-start text-left cursor-pointer bg-card hover:bg-secondary transition-colors"
        >
          <span class="text-sm font-medium">
            {ver.label}{#if ver.recommended}{" "}<span
                class="text-muted font-normal"
              >
                (recommended)
              </span>{/if}
          </span>
          {#if ver.description}
            <span class="text-xs text-muted">{ver.description}</span>
          {/if}
        </button>
      {/each}
    </div>

    <label class="flex items-center gap-2.5 cursor-pointer select-none">
      <div class="relative flex items-center justify-center shrink-0">
        <input
          type="checkbox"
          bind:checked={rememberChoice}
          onchange={() => {
            try {
              localStorage.setItem(
                "rememberVersionChoice",
                String(rememberChoice),
              );
            } catch {}
          }}
          class="peer w-4 h-4 cursor-pointer appearance-none border border-border checked:bg-primary rounded"
        />
        <Check
          class="absolute hidden peer-checked:block text-primary-foreground pointer-events-none"
          size="14"
        />
      </div>
      <div class="min-w-0">
        <p class="text-sm font-medium leading-tight">Remember my choice</p>
        <p class="text-xs text-muted">
          You can change it anytime from the version dropdown
        </p>
      </div>
    </label>
  {/if}
</dialog>
