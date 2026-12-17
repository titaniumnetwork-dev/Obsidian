<script lang="ts">
  import { t } from "#lib/i18n.svelte.ts";
  import {
    Maximize,
    RotateCw,
    Upload,
    X,
  } from "#lib/components/icons/index.ts";
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import Button from "#lib/components/ui/Button.svelte";
  import type { Emulator } from "#lib/emulators.ts";
  import { storage } from "#lib/storage.svelte.ts";

  let {
    emulator,
    src,
    poweredBy,
    uploadLabel,
  }: {
    emulator: Emulator;
    src: string;
    poweredBy: string;
    uploadLabel: string;
  } = $props();

  let frame = $state<HTMLIFrameElement>();
  let uploadButton = $state<HTMLInputElement>();
  let playerHidden = $state(true);
  let isDragging = $state(false);

  const controlsStyle = $derived(
    storage.settings.overlay === "default" ? "default" : "compact",
  );
  const aspectRatio = $derived(storage.settings.aspect || "h-full w-full");

  function run(file: File | undefined) {
    if (!file) return;
    playerHidden = false;
    frame?.contentWindow?.postMessage({
      type: "run",
      core: emulator.core,
      file,
    });
  }

  function exit() {
    frame?.contentWindow?.location.reload();
    if (uploadButton) uploadButton.value = "";
    playerHidden = true;
  }

  function handleDragOver(e: DragEvent) {
    e.preventDefault();
    isDragging = true;
  }

  function handleDragLeave(e: DragEvent & { currentTarget: HTMLElement }) {
    e.preventDefault();
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      isDragging = false;
    }
  }

  function handleDrop(e: DragEvent) {
    e.preventDefault();
    isDragging = false;
    run(e.dataTransfer?.files[0]);
  }
</script>

<div class="flex flex-col items-center justify-center px-4 py-4 my-auto">
  <div
    class="w-full max-w-xl p-4 sm:p-6 bg-card border border-border rounded-xl flex flex-col gap-4 sm:gap-6"
  >
    <div class="flex flex-col gap-4">
      <div class="flex gap-4 items-center">
        <emulator.icon class="size-8 shrink-0" />
        <div class="min-w-0">
          <p class="font-medium"><Obfuscate text={emulator.title} /></p>
          <p class="text-sm text-muted">
            <Obfuscate text={poweredBy} />
          </p>
        </div>
      </div>
      <label
        data-dragging={isDragging}
        ondragover={handleDragOver}
        ondragleave={handleDragLeave}
        ondrop={handleDrop}
        class="w-full p-6 sm:p-12 rounded-lg bg-secondary flex flex-col justify-center items-center text-center cursor-pointer gap-4 border border-dashed
 border-transparent data-[dragging=true]:border-input"
      >
        <div
          class="w-10 h-10 rounded-md flex items-center justify-center border border-border"
        >
          <Upload size="20" />
        </div>
        <div class="flex flex-col items-center gap-2">
          <h2 class="text-base font-semibold">
            <Obfuscate text={uploadLabel} />
          </h2>
          <p class="text-sm text-muted">
            <Obfuscate
              text={isDragging
                ? t("emulation.dropFile")
                : t("emulation.uploadHint")}
            />
          </p>
        </div>
        <input
          bind:this={uploadButton}
          onchange={(e) => run(e.currentTarget.files?.[0])}
          type="file"
          accept={emulator.accept}
          class="hidden"
        />
      </label>
    </div>
  </div>
</div>
<div class={playerHidden ? " hidden" : ""}>
  <div
    data-overlay-style={controlsStyle}
    class="group fixed z-20 flex items-center transition-all data-[overlay-style=default]:top-0 data-[overlay-style=default]:right-0 data-[overlay-style=default]:left-0 data-[overlay-style=default]:h-[calc(4.25rem+var(--spacing-safe-top))] data-[overlay-style=default]:pt-safe-top data-[overlay-style=default]:px-4 data-[overlay-style=default]:bg-background data-[overlay-style=default]:border-b data-[overlay-style=default]:border-border data-[overlay-style=default]:justify-end data-[overlay-style=compact]:top-[calc(0.75rem+var(--spacing-safe-top))] data-[overlay-style=compact]:right-3 data-[overlay-style=compact]:p-1.5 data-[overlay-style=compact]:bg-card/90 data-[overlay-style=compact]:backdrop-blur-md data-[overlay-style=compact]:border data-[overlay-style=compact]:border-border data-[overlay-style=compact]:rounded-xl data-[overlay-style=compact]:shadow-lg data-[overlay-style=compact]:justify-end"
  >
    <div class="flex items-center gap-1.5 sm:gap-2">
      <Button
        variant="overlay"
        onclick={() => frame?.requestFullscreen()}
        title={t("common.fullscreen")}
        aria-label={t("common.fullscreen")}
        class="group-data-[overlay-style=compact]:w-9 group-data-[overlay-style=default]:px-2.5 justify-center"
      >
        <Maximize size="16" />
        <span class="group-data-[overlay-style=compact]:hidden">
          <Obfuscate text={t("common.fullscreen")} />
        </span>
      </Button>
      <Button
        variant="overlay"
        onclick={() => frame?.contentWindow?.location.reload()}
        title={t("common.reload")}
        aria-label={t("common.reload")}
        class="group-data-[overlay-style=compact]:w-9 group-data-[overlay-style=default]:px-2.5 justify-center"
      >
        <RotateCw size="16" />
        <span class="group-data-[overlay-style=compact]:hidden">
          <Obfuscate text={t("common.reload")} />
        </span>
      </Button>
      <Button
        variant="overlay"
        onclick={exit}
        title={t("emulation.exit")}
        aria-label={t("emulation.exit")}
        class="group-data-[overlay-style=compact]:w-9 group-data-[overlay-style=default]:px-2.5 justify-center"
      >
        <X size="16" />
        <span class="group-data-[overlay-style=compact]:hidden">
          <Obfuscate text={t("emulation.exit")} />
        </span>
      </Button>
    </div>
  </div>
  <div
    data-overlay-style={controlsStyle}
    class="fixed z-10 bg-background data-[overlay-style=default]:top-[calc(4.25rem+var(--spacing-safe-top))] data-[overlay-style=compact]:top-safe-top bottom-0 right-0 left-0 w-full flex items-center justify-center"
  >
    <iframe
      bind:this={frame}
      title={t("emulation.contentFrame")}
      class={"bg-background select-none max-h-full max-w-full " + aspectRatio}
      {src}
      allow="display-capture; autoplay; gamepad"
      sandbox="allow-forms allow-scripts allow-same-origin allow-modals allow-pointer-lock allow-downloads"
      style="isolation: isolate; transform-style: flat;"
    ></iframe>
  </div>
</div>
