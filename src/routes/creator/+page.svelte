<script lang="ts">
  import { t } from "#lib/i18n.svelte.ts";
  import Segmented from "#lib/components/ui/Segmented.svelte";
  import Pill from "#lib/components/ui/Pill.svelte";
  import Logo from "#lib/assets/logo.svelte";
  import Head from "#lib/components/Head.svelte";
  import {
    ChartPie,
    Check,
    ChevronDown,
    Clock,
    Download,
    Ellipsis,
    Gamepad,
    Play,
    RefreshCcw,
    ShareNodes,
    Tag,
    Upload,
    User,
  } from "#lib/components/icons/index.ts";
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import Button from "#lib/components/ui/Button.svelte";
  import Input from "#lib/components/ui/Input.svelte";
  import Textarea from "#lib/components/ui/Textarea.svelte";
  import { emulators } from "#lib/emulators.ts";
  import { storage } from "#lib/storage.svelte.ts";
  import type { CatalogItem, GameType } from "#lib/types.ts";

  let title = $state("");
  let developer = $state("");
  let description = $state("");
  let id = $state(crypto.randomUUID());
  let dateAdded = $state(Date.now());
  let version = $state("");
  let tags = $state<string[]>([]);
  let hero = $state("");
  let cover = $state("");
  let icon = $state("");
  let type = $state<GameType>("HTML");
  let emulator = $state("");
  let path = $state("/index.html");
  let rom = $state("");

  async function formatImage(
    file: File,
    sizeWidth: number,
    sizeHeight: number,
  ) {
    const img = new Image();
    img.src = URL.createObjectURL(file);
    await new Promise((r) => (img.onload = r));

    const canvas = document.createElement("canvas");
    canvas.width = sizeWidth;
    canvas.height = sizeHeight;

    const scale = Math.max(sizeWidth / img.width, sizeHeight / img.height);
    const scaledW = img.width * scale;
    const scaledH = img.height * scale;
    const x = (sizeWidth - scaledW) / 2;
    const y = (sizeHeight - scaledH) / 2;

    canvas.getContext("2d")?.drawImage(img, x, y, scaledW, scaledH);

    return new Promise<Blob | null>((resolve) => {
      canvas.toBlob((blob) => {
        URL.revokeObjectURL(img.src);
        resolve(blob);
      }, "image/webp");
    });
  }

  async function downloadAssets() {
    if (import.meta.env.SSR) return;
    const images = [
      { name: "hero", url: hero },
      { name: "cover", url: cover },
      { name: "icon", url: icon },
    ].filter((img) => Boolean(img.url));

    if (images.length === 0) return;

    const { default: JSZip } = await import("jszip");
    const zip = new JSZip();
    const folder = zip.folder(id);
    if (!folder) return;

    const promises = images.map(async (image) => {
      const response = await fetch(image.url);
      const blob = await response.blob();

      folder.file(`${image.name}.webp`, blob);
    });

    await Promise.all(promises);

    const content = await zip.generateAsync({ type: "blob" });
    const zipUrl = URL.createObjectURL(content);

    const link = document.createElement("a");
    link.href = zipUrl;
    link.download = title ? `${title} Assets.zip` : `${id} Assets.zip`;
    document.body.appendChild(link);
    link.click();

    document.body.removeChild(link);
    URL.revokeObjectURL(zipUrl);
  }

  let tagsNode = $state<HTMLDetailsElement>();
  let emulatorNode = $state<HTMLDetailsElement>();

  function handleClickOutside(event: MouseEvent) {
    if (!(event.target instanceof Node)) return;
    if (tagsNode && !tagsNode.contains(event.target)) {
      tagsNode.removeAttribute("open");
    }
    if (emulatorNode && !emulatorNode.contains(event.target)) {
      emulatorNode.removeAttribute("open");
    }
  }

  let generateData = $derived.by(() => {
    let data: Partial<CatalogItem> = {
      id,
      dateAdded,
      type,
    };

    if (tags.length) {
      data.tags = [...tags];
    }

    if (title) {
      data.title = title;
    }

    if (developer) {
      data.developer = developer;
    }

    if (description) {
      data.description = description;
    }

    if (version) {
      data.version = version;
    } else {
      data.internalVersion = "1";
    }

    switch (type) {
      case "HTML":
        if (path) {
          data.path = path;
        }
        break;
      case "Emulation":
        if (rom) {
          data.rom = rom;
        }
        if (emulator) {
          data.emulator = emulator;
        }
        break;
    }

    return data;
  });

  function reset() {
    id = crypto.randomUUID();
    dateAdded = Date.now();

    title = "";
    developer = "";
    description = "";
    version = "";
    tags = [];
    hero = "";
    cover = "";
    icon = "";
    type = "HTML";
    path = "/index.html";
    rom = "";
  }

  let allTagsSelected = $derived(tags.length === storage.tags.length);
</script>

<svelte:window onclick={handleClickOutside} />

<Head title={t("creator.title")} />

<div
  class="flex flex-col lg:flex-row w-full h-full min-h-0 overflow-y-auto lg:overflow-hidden"
>
  <div
    class="group bg-card w-auto lg:w-64 flex flex-col gap-2 shrink-0 m-2 lg:mr-0 rounded-lg border border-border box-content lg:overflow-y-auto lg:h-[calc(100%-18px)]"
  >
    <div class="bg-card sticky top-0 py-2 z-10">
      <div class="flex items-center mx-2 gap-1 justify-between overflow-hidden">
        <div class="flex gap-2 items-center">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t("sidebar.homeLogo")}
            href={storage.settings.libraryMode ? "/library" : "/"}
          >
            <Logo class="size-5" />
          </Button>
          <p class="text-sm font-medium">
            <Obfuscate text={t("creator.heading")} />
          </p>
        </div>
      </div>
    </div>
    <div class="flex flex-col gap-2 overflow-y-auto p-2 pt-0 *:shrink-0">
      <Input bind:value={title} placeholder={t("common.title")} />
      <Input bind:value={developer} placeholder={t("common.developer")} />
      <Textarea bind:value={description} placeholder={t("creator.description")}
      ></Textarea>
      <Input bind:value={version} placeholder={t("creator.versionOptional")} />
      <details
        class="relative bg-input/30 rounded-lg border border-input h-9"
        bind:this={tagsNode}
      >
        <summary
          class="flex gap-1.5 cursor-pointer text-sm justify-center items-center h-full select-none px-2"
        >
          {#if tags.length === 0}
            <Tag size="16" />
            <span>{t("library.selectTags")}</span>
            <ChevronDown size="16" />
          {:else if allTagsSelected}
            <Tag size="16" />
          {:else}
            <Tag size="16" />
            <span>
              {tags.length > 1
                ? t("creator.tagCount", { count: tags.length })
                : tags[0]}
            </span>
            <ChevronDown size="16" />
          {/if}
        </summary>
        <div
          class="absolute -left-px -right-px min-w-[calc(100%+2px)] w-max mt-2.5 bg-card rounded-lg max-h-60 overflow-y-auto border border-input z-10 flex flex-col p-1"
        >
          <button
            onclick={(e) => (tags = [])}
            class="rounded-md flex items-center px-2 py-1.5 gap-1.5 cursor-pointer hover:bg-secondary text-sm transition-colors"
          >
            <p class="select-none">{t("settings.cloaking.none")}</p>
          </button>
          {#each storage.tags as tag}
            <label
              class="rounded-md flex items-center px-2 py-1.5 gap-1.5 cursor-pointer hover:bg-secondary text-sm transition-colors"
            >
              <div class="relative flex items-center justify-center">
                <input
                  type="checkbox"
                  class="peer w-4 h-4 cursor-pointer appearance-none border border-border checked:bg-primary rounded"
                  value={tag}
                  checked={tags.includes(tag)}
                  onchange={(e) => {
                    const isChecked = e.currentTarget.checked;

                    const newTags = isChecked
                      ? [...tags, tag]
                      : tags.filter((t) => t !== tag);

                    tags = newTags;
                  }}
                />
                <Check
                  class="absolute hidden peer-checked:block text-primary-foreground"
                  size="14"
                />
              </div>
              <p class="select-none">{tag}</p>
            </label>
          {/each}
        </div>
      </details>
      <Segmented
        class="shrink-0 *:flex-auto *:justify-center *:whitespace-nowrap"
        options={[
          { value: "HTML" },
          { value: "Flash" },
          { value: "Emulation", label: t("common.emulation") },
        ]}
        value={type}
        onchange={(value) => (type = value)}
      />
      {#if type === "HTML"}
        <Input bind:value={path} placeholder={t("creator.indexPath")} />
      {:else if type === "Emulation"}
        <Input bind:value={rom} placeholder={t("creator.romPath")} />
        <details
          class="relative bg-input/30 rounded-lg border border-input h-9"
          bind:this={emulatorNode}
        >
          <summary
            class="flex gap-1.5 cursor-pointer text-sm justify-center items-center h-full select-none px-2"
          >
            <Gamepad size="16" />
            {#if emulator}
              {emulators.filter((emu) => emu.id === emulator)[0].title}
            {:else}
              {t("creator.selectEmulator")}
            {/if}
            <ChevronDown size="16" />
          </summary>
          <div
            class="absolute mt-2.5 bg-card rounded-lg max-h-60 overflow-y-auto border border-input z-10 flex flex-col p-1"
          >
            <button
              onclick={(e) => (emulator = "")}
              class="rounded-md flex items-center px-2 py-1.5 gap-1.5 cursor-pointer hover:bg-secondary text-sm transition-colors"
            >
              <p class="select-none">{t("common.clear")}</p>
            </button>
            {#each emulators as eachEmulator}
              <label
                class="rounded-md flex items-center px-2 py-1.5 gap-1.5 cursor-pointer hover:bg-secondary text-sm transition-colors"
              >
                <div class="relative flex items-center justify-center">
                  <input
                    type="checkbox"
                    class="peer w-4 h-4 cursor-pointer appearance-none border border-border checked:bg-primary rounded"
                    value={eachEmulator.id}
                    checked={emulator === eachEmulator.id}
                    onchange={(e) => {
                      emulator = eachEmulator.id;
                    }}
                  />
                  <Check
                    class="absolute hidden peer-checked:block text-primary-foreground"
                    size="14"
                  />
                </div>
                <p class="select-none">{eachEmulator.title}</p>
              </label>
            {/each}
          </div>
        </details>
      {/if}
      <div>
        <Button
          variant="outline"
          class="w-full justify-center"
          onclick={(e) =>
            (
              e.currentTarget.nextElementSibling as HTMLInputElement | null
            )?.click()}
        >
          <Upload class="pointer-events-none" size="16" />
          <span class="pointer-events-none">{t("creator.uploadHero")}</span>
        </Button>
        <input
          class="hidden"
          type="file"
          accept="image/*"
          onchange={async (e) => {
            const file = e.currentTarget.files?.[0];
            if (file) {
              const heroImage = await formatImage(file, 1400, 448);
              if (heroImage) {
                hero = URL.createObjectURL(heroImage);
              }
            }
          }}
        />
      </div>
      <div>
        <Button
          variant="outline"
          class="w-full justify-center"
          onclick={(e) =>
            (
              e.currentTarget.nextElementSibling as HTMLInputElement | null
            )?.click()}
        >
          <Upload class="pointer-events-none" size="16" />
          <span class="pointer-events-none">{t("creator.uploadCover")}</span>
        </Button>
        <input
          class="hidden"
          type="file"
          accept="image/*"
          onchange={async (e) => {
            const file = e.currentTarget.files?.[0];
            if (file) {
              const coverImage = await formatImage(file, 432, 648);
              if (coverImage) {
                cover = URL.createObjectURL(coverImage);
              }
            }
          }}
        />
      </div>
      <div>
        <Button
          variant="outline"
          class="w-full justify-center"
          onclick={(e) =>
            (
              e.currentTarget.nextElementSibling as HTMLInputElement | null
            )?.click()}
        >
          <Upload class="pointer-events-none" size="16" />
          <span class="pointer-events-none">{t("creator.uploadIcon")}</span>
        </Button>
        <input
          class="hidden"
          type="file"
          accept="image/*"
          onchange={async (e) => {
            const file = e.currentTarget.files?.[0];
            if (file) {
              const iconImage = await formatImage(file, 80, 80);
              if (iconImage) {
                icon = URL.createObjectURL(iconImage);
              }
            }
          }}
        />
      </div>
      <p class="text-sm">{t("creator.jsonData")}</p>
      <Textarea readonly value={JSON.stringify(generateData, null, 2)}
      ></Textarea>
      {#if hero && cover && icon}
        <Button
          variant="outline"
          onclick={downloadAssets}
          class="justify-center"
        >
          <Download size="16" />
          <span>{t("creator.downloadAssets")}</span>
        </Button>
      {/if}
      <Button variant="outline" onclick={reset} class="justify-center">
        <RefreshCcw size="16" />
        <span>{t("creator.resetAll")}</span>
      </Button>
    </div>
  </div>
  <div class="flex flex-col w-full min-w-0 lg:overflow-auto">
    <div class="w-full flex flex-col xl:flex-row items-start p-4 gap-4">
      <div
        class="flex flex-col sm:flex-row xl:flex-col gap-4 w-full sm:w-auto shrink-0"
      >
        <div
          class="h-12 w-full sm:w-64 rounded-md text-sm flex items-center justify-between p-2 gap-2 bg-card whitespace-nowrap border border-border"
          data-current="true"
        >
          <div class="flex gap-2 items-center overflow-hidden">
            <div
              class="[background:var(--icon)center/cover_padding-box,var(--color-secondary)] size-8 rounded-sm shrink-0"
              style={"--icon: url('" + icon + "')"}
            ></div>
            <span class="overflow-hidden text-ellipsis">
              {title || t("common.title")}
            </span>
          </div>
        </div>
        <div
          class="group/card w-44 sm:w-64 aspect-2/3 bg-cover bg-center flex flex-col relative"
        >
          <div class="h-full w-full rounded-lg border border-input">
            <div
              class="[background:var(--cover)center/cover_padding-box,var(--color-card)] w-full h-full object-cover object-center rounded-lg"
              style={"--cover: url('" + cover + "')"}
            ></div>
          </div>
          <div class="flex">
            <div
              class="text-nowrap overflow-hidden text-ellipsis text-sm cursor-pointer pt-2 pr-2 flex-1"
            >
              {title || t("common.title")}
            </div>
          </div>
        </div>
      </div>
      <div class="w-full min-w-0 flex flex-col">
        <div class="flex flex-col gap-4 item">
          <div
            style={"--hero: url('" + hero + "')"}
            class="relative [background:linear-gradient(to_bottom,var(--hero-veil)_0%,var(--theme-background)_100%)_padding-box,var(--hero)center/cover_padding-box,var(--color-card)] w-full min-h-64 md:h-112 flex flex-col items-start justify-between p-4 gap-4 rounded-t-lg border-x border-t border-transparent"
          >
            <div
              class="pointer-events-none absolute -inset-x-px -top-px bottom-0 rounded-t-lg border-x border-t border-background mask-[linear-gradient(to_bottom,transparent_50%,black_100%)]"
            ></div>
            <div
              class="pointer-events-none absolute -inset-x-px -top-px bottom-0 rounded-t-lg border-x border-t border-border mask-[linear-gradient(to_bottom,black_50%,transparent_100%)]"
            ></div>
            <div class="flex flex-wrap gap-2 ml-auto">
              {#each tags as tag}
                <Pill>{tag}</Pill>
              {/each}
            </div>
            <div class="w-full min-w-0">
              <h1
                class="text-3xl sm:text-5xl md:text-6xl font-bold mb-4 md:w-2/3 wrap-break-word"
              >
                {title || t("common.title")}
              </h1>
              <div
                class="flex flex-col lg:flex-row lg:items-center gap-3 lg:gap-2"
              >
                <div class="flex gap-2">
                  <Button
                    class="flex-1 sm:flex-none sm:w-42 justify-center rounded-full cursor-default"
                  >
                    <Play size="20" />
                    <span>{t("common.play")}</span>
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label={t("common.share")}
                    class="rounded-full cursor-default shrink-0"
                  >
                    <ShareNodes size="16" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label={t("game.options")}
                    class="rounded-full cursor-default shrink-0"
                  >
                    <Ellipsis size="16" />
                  </Button>
                </div>
                <div
                  class="flex flex-wrap lg:flex-nowrap gap-2 lg:ml-auto lg:overflow-x-auto lg:overflow-y-hidden"
                >
                  <Button
                    variant="outline"
                    class="whitespace-nowrap cursor-default shrink-0"
                  >
                    <Clock size="16" />
                    <span>{t("creator.lastPlayed")}</span>
                  </Button>
                  <Button
                    variant="outline"
                    class="whitespace-nowrap cursor-default shrink-0"
                  >
                    <ChartPie size="16" />
                    <span>{t("creator.playtime")}</span>
                  </Button>
                  <Button
                    variant="outline"
                    class="whitespace-nowrap cursor-default shrink-0"
                  >
                    <User size="16" />
                    <span>{developer || t("common.developer")}</span>
                  </Button>
                  {#if version}
                    <Button
                      variant="outline"
                      class="whitespace-nowrap cursor-default shrink-0"
                    >
                      <Tag size="16" />
                      <span>{version}</span>
                    </Button>
                  {/if}
                  {#if emulator}
                    <Button
                      variant="outline"
                      class="whitespace-nowrap cursor-default shrink-0"
                    >
                      <Gamepad size="16" />
                      <span>
                        {emulators.filter((emu) => emu.id === emulator)[0]
                          .title}
                      </span>
                    </Button>
                  {/if}
                </div>
              </div>
            </div>
          </div>
          <div class="w-full md:w-2/3 md:ml-4">
            <p>{description || t("creator.description")}</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</div>
