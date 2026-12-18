<script lang="ts">
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import { formatList, type Emulator } from "#lib/emulators.ts";
  import { emuItemUrl } from "#lib/routes.ts";

  let {
    emulator,
    detail = "company",
  }: {
    emulator: Emulator;
    detail?: "company" | "formats";
  } = $props();
</script>

<a
  href={emuItemUrl(emulator.id)}
  title={emulator.title}
  class="group/tile flex items-center gap-3 p-2.5 sm:p-3 rounded-xl border border-border bg-card text-sm transition-colors hover:bg-secondary"
>
  <emulator.icon class="size-10 sm:size-11 shrink-0" />
  <div class="flex flex-col min-w-0">
    <span class="font-medium truncate">
      <Obfuscate text={emulator.shortTitle || emulator.title} />
    </span>
    <span class="text-xs text-muted truncate">
      <Obfuscate
        text={detail === "formats"
          ? formatList(emulator).join(" ")
          : emulator.company}
      />
    </span>
  </div>
</a>
