<script>
  import KenneyKeyboardIcon from "#lib/components/KenneyKeyboardIcon.svelte";
  import { shortcutKeys } from "#lib/shortcut.js";

  let { shortcut, size = "size-8", class: className = "" } = $props();
</script>

<span class="inline-flex items-center gap-0.5 {className}">
  {#each shortcutKeys(shortcut) as key (key)}
    <KenneyKeyboardIcon {key} {size} />
  {/each}
</span>
