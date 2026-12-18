<script lang="ts">
  import { t } from "#lib/i18n.svelte.ts";
  import {
    ArrowLeft,
    Maximize,
    RotateCw,
    ShieldCheck,
    Upload,
    X,
  } from "#lib/components/icons/index.ts";
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import Button from "#lib/components/ui/Button.svelte";
  import Card from "#lib/components/ui/Card.svelte";
  import MenuItem from "#lib/components/ui/MenuItem.svelte";
  import Pill from "#lib/components/ui/Pill.svelte";
  import { emulators, formatList, type Emulator } from "#lib/emulators.ts";
  import { markEmulatorUsed } from "#lib/recentEmulators.ts";
  import { emuItemUrl, ROUTES } from "#lib/routes.ts";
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
  const formats = $derived(formatList(emulator));
  const related = $derived(
    emulators.filter(
      (emu) => emu.company === emulator.company && emu.id !== emulator.id,
    ),
  );

  function run(file: File | undefined) {
    if (!file) return;
    markEmulatorUsed(emulator.id);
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

<div class="flex flex-col gap-5 flex-1 p-4">
  <div class="flex flex-col gap-3">
    <Button
      variant="ghost"
      size="sm"
      href={ROUTES.emulation}
      class="self-start -ml-2.5 text-muted"
    >
      <ArrowLeft size="16" />
      <span><Obfuscate text={t("common.emulation")} /></span>
    </Button>
    <div class="flex items-center gap-4 min-w-0">
      <emulator.icon class="size-12 sm:size-14 shrink-0" />
      <div class="flex flex-col min-w-0">
        <h1 class="text-xl sm:text-2xl font-semibold truncate">
          <Obfuscate text={emulator.title} />
        </h1>
        <p class="text-sm text-muted truncate">
          <Obfuscate text={poweredBy} />
        </p>
      </div>
    </div>
  </div>
  <div class="flex flex-col lg:flex-row gap-4 flex-1">
    <label
      data-dragging={isDragging}
      ondragover={handleDragOver}
      ondragleave={handleDragLeave}
      ondrop={handleDrop}
      class="group/drop flex-1 min-h-64 lg:min-h-96 p-6 rounded-xl border border-dashed border-input bg-card flex flex-col justify-center items-center text-center gap-4 cursor-pointer transition-colors hover:bg-secondary has-focus-visible:border-primary data-[dragging=true]:border-primary data-[dragging=true]:bg-secondary"
    >
      <div
        class="size-14 rounded-full bg-secondary flex items-center justify-center group-hover/drop:bg-background group-data-[dragging=true]/drop:bg-background"
      >
        <Upload size="24" />
      </div>
      <div class="flex flex-col items-center gap-1.5">
        <h2 class="text-base font-semibold">
          <Obfuscate text={uploadLabel} />
        </h2>
        <p class="text-sm text-muted text-balance">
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
        class="sr-only"
      />
    </label>
    <aside class="flex flex-col gap-4 lg:w-80 shrink-0">
      <Card size="sm">
        <h2 class="font-medium">
          <Obfuscate text={t("emulation.supportedFiles")} />
        </h2>
        <div class="flex flex-wrap gap-1.5">
          {#each formats as format (format)}
            <Pill class="font-mono">{format}</Pill>
          {/each}
        </div>
        <p class="flex gap-2 text-muted">
          <ShieldCheck size="16" class="shrink-0 mt-0.5" />
          <Obfuscate text={t("emulation.runsLocallyDescription")} />
        </p>
      </Card>
      {#if related.length > 0}
        <Card size="sm" class="gap-2">
          <h2 class="font-medium">
            <Obfuscate
              text={t("emulation.moreFrom", { company: emulator.company })}
            />
          </h2>
          <div class="flex flex-col -mx-2">
            {#each related as emu (emu.id)}
              <MenuItem href={emuItemUrl(emu.id)}>
                <emu.icon class="size-6 shrink-0" />
                <span class="truncate"><Obfuscate text={emu.title} /></span>
              </MenuItem>
            {/each}
          </div>
        </Card>
      {/if}
    </aside>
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
