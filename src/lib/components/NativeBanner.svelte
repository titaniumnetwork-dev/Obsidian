<script lang="ts">
  import { storage } from "#lib/storage.svelte.ts";
  import { shouldShowAds } from "#lib/ads.ts";

  let {
    src = import.meta.env.PUBLIC_ADSTERRA_NATIVE_SRC,
    containerId = import.meta.env.PUBLIC_ADSTERRA_NATIVE_CONTAINER_ID,
    onfill,
    class: className = "",
  }: {
    src?: string;
    containerId?: string;
    onfill?: () => void;
    class?: string;
  } = $props();

  let adWrapper = $state<HTMLDivElement | null>(null);

  const scriptSrc = $derived(src?.trim());
  const slotId = $derived(containerId?.trim());

  $effect(() => {
    if (!adWrapper || !scriptSrc || !slotId) return;

    if (shouldShowAds(storage.settings.ads)) {
      if (!adWrapper.querySelector("script")) {
        const script = document.createElement("script");
        script.src = scriptSrc;
        script.async = true;
        script.setAttribute("fetchpriority", "high");
        script.setAttribute("data-cfasync", "false");
        adWrapper.appendChild(script);
      }
    } else {
      adWrapper.innerHTML = "";
    }
  });

  $effect(() => {
    const slot = adWrapper?.querySelector(`[id="${slotId}"]`);
    if (!slot || !onfill) return;
    const fill = onfill;
    const observer = new ResizeObserver(() => {
      if (slot.clientHeight > 0) {
        observer.disconnect();
        fill();
      }
    });
    observer.observe(slot);
    return () => observer.disconnect();
  });
</script>

{#if shouldShowAds(storage.settings.ads) && scriptSrc && slotId}
  <div bind:this={adWrapper} class={className}>
    <div id={slotId}></div>
  </div>
{/if}
