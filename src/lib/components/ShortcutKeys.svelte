<script lang="ts">
  import KenneyKeyboardIcon from "#lib/components/KenneyKeyboardIcon.svelte";
  import { shortcutKeys, type Shortcut } from "#lib/shortcut.ts";

  let {
    shortcut,
    size = "size-8",
    class: className = "",
  }: { shortcut: Shortcut; size?: string; class?: string } = $props();
</script>

<span class="inline-flex items-center gap-0.5 {className}">
  {#each shortcutKeys(shortcut) as key (key)}
    <KenneyKeyboardIcon {key} {size} />
  {/each}
</span>
