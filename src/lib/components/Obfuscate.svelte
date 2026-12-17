<script lang="ts">
  import { isMainDomain } from "#lib/site.ts";
  import { page } from "$app/state";
  import type { HTMLAttributes } from "svelte/elements";
  import { className as cipherClass, encode } from "virtual:cipher-font";

  let {
    class: userClass = "",
    text = "",
    ...rest
  }: HTMLAttributes<HTMLSpanElement> & {
    text?: string | number | null;
  } = $props();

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
