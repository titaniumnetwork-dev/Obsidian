<script lang="ts">
  import { t } from "#lib/i18n.svelte.ts";
  import Pill from "#lib/components/ui/Pill.svelte";
  import { ART_PLACEHOLDER, artFallback } from "#lib/art.ts";
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import { tagUrl } from "#lib/routes.ts";
  import StoreActions from "./StoreActions.svelte";
  import { fade } from "svelte/transition";

  import type { CatalogItem } from "#lib/types.ts";

  let { items }: { items: CatalogItem[] } = $props();

  let index = $state(0);
  let paused = $state(false);

  let current = $derived(items[Math.min(index, items.length - 1)]);

  const heroStyle = (id: string) =>
    `--hero: url('/cdn/assets/assets/${id}/hero.webp'); --art: url("${ART_PLACEHOLDER}")`;

  let swipeStart: { id: number; x: number; y: number } | null = null;

  function startSwipe(event: PointerEvent) {
    if (event.pointerType === "mouse" || !event.isPrimary) return;
    swipeStart = { id: event.pointerId, x: event.clientX, y: event.clientY };
  }

  function endSwipe(event: PointerEvent) {
    if (swipeStart?.id !== event.pointerId) return;
    const dx = event.clientX - swipeStart.x;
    const dy = event.clientY - swipeStart.y;
    swipeStart = null;
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
    index = (index + (dx < 0 ? 1 : -1) + items.length) % items.length;
  }

  $effect(() => {
    if (paused || items.length <= 1) return;
    index;

    const timer = setTimeout(() => {
      index = (index + 1) % items.length;
    }, 6000);

    return () => clearTimeout(timer);
  });
</script>

{#if current}
  <section
    aria-label={t("store.featured")}
    class="flex flex-col gap-2 sm:gap-3 px-4"
    onmouseenter={() => (paused = true)}
    onmouseleave={() => (paused = false)}
    onfocusin={() => (paused = true)}
    onfocusout={() => (paused = false)}
    onpointerdown={startSwipe}
    onpointerup={endSwipe}
    onpointercancel={() => (swipeStart = null)}
  >
    <div
      class="relative h-80 sm:h-96 lg:h-104 rounded-xl overflow-hidden bg-secondary touch-pan-y"
    >
      {#each items as item, i (item.id)}
        <div
          style={heroStyle(item.id)}
          aria-hidden={i !== index}
          class="absolute inset-0 transition-opacity duration-700 ease-out [background:var(--hero)_center/cover,var(--art),var(--color-secondary)] {i ===
          index
            ? 'opacity-100'
            : 'opacity-0'}"
        ></div>
      {/each}
      <div class="absolute inset-0 art-scrim"></div>
      {#key current.id}
        <div
          in:fade={{ duration: 350, delay: 200 }}
          out:fade={{ duration: 200 }}
          class="hidden sm:flex absolute top-4 right-4 flex-wrap gap-2"
        >
          {#each current.tags as tag (tag)}
            <Pill href={tagUrl(tag)}><Obfuscate text={tag} /></Pill>
          {/each}
        </div>
        <div
          in:fade={{ duration: 350, delay: 200 }}
          out:fade={{ duration: 200 }}
          class="absolute inset-x-0 bottom-0 flex flex-col gap-3 p-5 sm:p-8 md:max-w-2/3"
        >
          <h2
            class="text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight line-clamp-2"
          >
            <Obfuscate text={current.title} />
          </h2>
          <p class="text-sm sm:text-base text-foreground line-clamp-2">
            <Obfuscate text={current.description} />
          </p>
          <StoreActions item={current} class="mt-1" />
        </div>
      {/key}
    </div>
    {#if items.length > 1}
      <div
        class="hidden sm:grid gap-2 sm:gap-3"
        style="grid-template-columns: repeat({items.length}, minmax(0, 1fr))"
      >
        {#each items as item, i (item.id)}
          <button
            type="button"
            aria-label={"Show " + item.title}
            data-current={i === index}
            onclick={() => (index = i)}
            class="group/thumb relative aspect-video rounded-lg overflow-hidden cursor-pointer bg-secondary"
          >
            <img
              {@attach artFallback}
              src={"/cdn/assets/assets/" + item.id + "/hero.webp"}
              alt=""
              loading="lazy"
              draggable="false"
              class="cover-hover w-full h-full object-cover brightness-75 group-data-[current=true]/thumb:brightness-100"
            />
          </button>
        {/each}
      </div>
      <div class="flex sm:hidden justify-center">
        {#each items as item, i (item.id)}
          <button
            type="button"
            aria-label={"Show " + item.title}
            onclick={() => (index = i)}
            class="size-6 flex items-center justify-center cursor-pointer"
          >
            <span
              class="h-2 rounded-full transition-[width,background-color] {i ===
              index
                ? 'w-5 bg-primary'
                : 'w-2 bg-input'}"
            ></span>
          </button>
        {/each}
      </div>
    {/if}
  </section>
{/if}
