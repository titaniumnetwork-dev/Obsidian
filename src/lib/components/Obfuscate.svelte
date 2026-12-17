<script>
  import { isMainDomain } from "#lib/site.js";
  import { page } from "$app/state";
  import { className as cipherClass, encode } from "virtual:cipher-font";

  let { class: userClass = "", text = "", ...rest } = $props();

  const plain = $derived(isMainDomain(page.url.hostname));
</script>

{#if plain}
  <span class={userClass || undefined} {...rest}>{text}</span>
{:else}
  <span
    class={userClass ? `${cipherClass} ${userClass}` : cipherClass}
    {...rest}
  >
    {encode(text)}
  </span>
{/if}
