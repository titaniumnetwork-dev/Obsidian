<script>
  import Head from "#lib/components/Head.svelte";
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import {
    HardDrive,
    Palette,
    Shield,
    SlidersHorizontal,
  } from "#lib/components/icons";
  import { page } from "$app/state";

  let { children } = $props();

  const settingsTabs = [
    {
      name: "General",
      href: "/settings/general",
      icon: SlidersHorizontal,
    },
    {
      name: "Storage",
      href: "/settings/storage",
      icon: HardDrive,
    },
    {
      name: "Appearance",
      href: "/settings/appearance",
      icon: Palette,
    },
    {
      name: "Cloaking",
      href: "/settings/cloaking",
      icon: Shield,
    },
  ];
</script>

<Head title="Obsidian" />

<div
  class="md:hidden sticky top-0 z-10 bg-background px-4 pt-4 pb-2 flex gap-2 overflow-x-auto scrollbar-none shrink-0"
>
  {#each settingsTabs as tab (tab.href)}
    {@const isActive = page.url.pathname === tab.href}
    <a
      href={tab.href}
      data-active={isActive}
      class="shrink-0 flex items-center gap-1.5 h-8 px-3 rounded-md text-sm transition-colors text-muted hover:text-foreground hover:bg-secondary data-[active=true]:bg-secondary data-[active=true]:text-foreground border border-border"
    >
      <tab.icon size="16" active={isActive} />
      <span><Obfuscate text={tab.name} /></span>
    </a>
  {/each}
</div>

<main class="flex flex-col gap-4 px-4 pb-4 pt-2 md:p-4 mx-auto w-full">
  {@render children()}
</main>
