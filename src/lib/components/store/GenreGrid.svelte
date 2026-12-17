<script>
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import { tagUrl } from "#lib/routes.js";
  import SectionHeader from "./SectionHeader.svelte";

  let { genres, catalog } = $props();

  let counts = $derived.by(() => {
    const map = new Map();
    for (const item of catalog) {
      for (const tag of item.tags) map.set(tag, (map.get(tag) ?? 0) + 1);
    }
    return map;
  });

  const available = $derived(genres.filter((genre) => counts.has(genre.tag)));
</script>

<section class="flex flex-col gap-3">
  <SectionHeader title="Browse by genre" />
  <div
    class="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-2 sm:gap-3 px-4"
  >
    {#each available as genre (genre.tag)}
      {@const count = counts.get(genre.tag)}
      <a
        href={tagUrl(genre.tag)}
        class="group/genre flex flex-col items-center justify-center gap-1.5 px-2 py-4 sm:py-5 rounded-xl border border-border bg-card hover:bg-secondary transition-colors text-center"
      >
        <genre.icon
          size="22"
          class="mb-1 text-muted group-hover/genre:text-primary transition-colors"
        />
        <span class="text-sm font-medium truncate max-w-full">
          <Obfuscate text={genre.title} />
        </span>
        <span class="text-xs text-muted">
          <Obfuscate text={count + (count === 1 ? " title" : " titles")} />
        </span>
      </a>
    {/each}
  </div>
</section>
