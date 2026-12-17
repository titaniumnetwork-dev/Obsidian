<script>
  import Pill from "#lib/components/ui/Pill.svelte";
  import { ART_PLACEHOLDER } from "#lib/art.js";
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import { dailyPick } from "#lib/discover.js";
  import { storeItemUrl, tagUrl } from "#lib/routes.js";
  import StoreActions from "./StoreActions.svelte";
  import SectionHeader from "./SectionHeader.svelte";

  let { catalog } = $props();

  let today = $state(new Date());

  function syncDay() {
    const now = new Date();
    if (now.toDateString() !== today.toDateString()) today = now;
  }

  $effect(() => {
    const midnight = new Date(today);
    midnight.setHours(24, 0, 1, 0);
    const timer = setTimeout(() => (today = new Date()), midnight - today);
    return () => clearTimeout(timer);
  });

  let item = $derived(dailyPick(catalog, today));

  let dateLabel = $derived(
    today.toLocaleDateString(undefined, {
      weekday: "long",
      month: "long",
      day: "numeric",
    }),
  );
</script>

<svelte:document onvisibilitychange={syncDay} />
<svelte:window onfocus={syncDay} />

{#if item}
  <section class="flex flex-col gap-3">
    <SectionHeader title="Pick of the day" subtitle={dateLabel} />
    <div
      style={`--hero: url('/cdn/assets/assets/${item.id}/hero.webp'); --art: url("${ART_PLACEHOLDER}")`}
      class="relative mx-4 min-h-64 sm:h-64 rounded-xl overflow-hidden flex flex-col justify-end [background:var(--hero)_center_40%/cover,var(--art),var(--color-secondary)]"
    >
      <a
        href={storeItemUrl(item.id)}
        aria-label={item.title}
        class="absolute inset-0 art-scrim"
      ></a>
      <div
        class="absolute top-4 right-4 left-4 flex flex-wrap justify-end gap-2"
      >
        {#each item.tags as tag (tag)}
          <Pill href={tagUrl(tag)}><Obfuscate text={tag} /></Pill>
        {/each}
      </div>
      <div
        class="relative pointer-events-none flex flex-col sm:flex-row sm:items-end gap-4 p-5 sm:px-6 sm:pb-6"
      >
        <div class="flex-1 min-w-0">
          <p class="text-2xl sm:text-3xl font-bold tracking-tight truncate">
            <Obfuscate text={item.title} />
          </p>
          <p class="mt-1 text-sm text-foreground line-clamp-1">
            <Obfuscate text={item.description} />
          </p>
        </div>
        <StoreActions
          {item}
          class="pointer-events-auto shrink-0 sm:flex-row-reverse"
        />
      </div>
    </div>
  </section>
{/if}
