<script lang="ts">
  import logo from "#lib/assets/logo.svg";
  import { isMainDomain, siteDescription } from "#lib/site.ts";
  import { storage } from "#lib/storage.svelte.ts";
  import { browser } from "$app/env";
  import { page } from "$app/state";
  import { themes } from "#lib/themes.ts";
  import GlobalAds from "./GlobalAds.svelte";

  let {
    title,
    seoTitle,
    icon,
    description,
    canonicalPath,
    ads = true,
  }: {
    title?: string;
    seoTitle?: string;
    icon?: string;
    description?: string;
    canonicalPath?: string;
    ads?: boolean;
  } = $props();

  const indexable = $derived(isMainDomain(page.url.hostname));
  const canonical = $derived(
    `${page.url.origin}${canonicalPath ?? page.url.pathname}`,
  );

  let isLocalVisible = $state(true);
  let isRemoteVisible = $state(false);

  const shownTitle = $derived(indexable && seoTitle ? seoTitle : title);
  const pageTitle = $derived(
    shownTitle && shownTitle !== "Obsidian"
      ? `${shownTitle} | Obsidian`
      : "Obsidian",
  );
  const favicon = $derived(icon || logo);

  const themeData = $derived(
    themes.find((theme) => (theme.id ?? theme.name) === storage.resolvedTheme),
  );

  const themeCustomCSS = $derived(
    Object.entries(themeData?.css ?? {})
      .map(
        ([selector, props]) =>
          `${selector} {${Object.entries(props)
            .map(([prop, value]) => `${prop}: ${value};`)
            .join("")}}`,
      )
      .join(" "),
  );

  $effect(() => {
    if (typeof BroadcastChannel === "undefined") return;

    const channel = new BroadcastChannel("visibility");
    let hideTimeout: ReturnType<typeof setTimeout> | undefined;

    const updateVisibility = () => {
      isLocalVisible = !document.hidden;

      if (isLocalVisible) {
        isRemoteVisible = false;
        channel.postMessage("visible");
      } else {
        channel.postMessage("hidden");
        channel.postMessage("query");
      }
    };

    channel.onmessage = (event) => {
      if (event.data === "visible") {
        clearTimeout(hideTimeout);
        isRemoteVisible = true;
      } else if (event.data === "hidden") {
        clearTimeout(hideTimeout);
        hideTimeout = setTimeout(() => {
          isRemoteVisible = false;
        }, 100);
      } else if (event.data === "query") {
        if (!document.hidden) {
          channel.postMessage("visible");
        }
      }
    };

    updateVisibility();

    document.addEventListener("visibilitychange", updateVisibility);

    return () => {
      document.removeEventListener("visibilitychange", updateVisibility);
      channel.close();
      clearTimeout(hideTimeout);
    };
  });

  const shouldMask = $derived(
    !storage.settings.autoMask || (!isLocalVisible && !isRemoteVisible),
  );

  const activeTitle = $derived(
    shouldMask && storage.settings.maskTitle
      ? storage.settings.maskTitle
      : pageTitle,
  );
  const activeIcon = $derived(
    shouldMask && storage.settings.maskIcon
      ? storage.settings.maskIcon
      : favicon,
  );
</script>

{#if ads}
  <GlobalAds />
{/if}

<svelte:head>
  <title>{activeTitle}</title>
  <link crossorigin="anonymous" rel="icon" href={activeIcon} />
  {#if indexable}
    <meta name="description" content={description || siteDescription} />
    <link rel="canonical" href={canonical} />
    <meta property="og:url" content={canonical} />
    <meta property="og:description" content={description || siteDescription} />
  {:else if browser}
    <meta name="robots" content="noindex, nofollow" />
  {/if}
  {@html `<style>${themeCustomCSS}</style>`}
  {@html `<style>${storage.settings.customCSS}</style>`}
</svelte:head>
