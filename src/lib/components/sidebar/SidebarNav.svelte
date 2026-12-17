<script lang="ts">
  import {
    ChevronRight,
    Gamepad,
    Home,
    LayoutGrid,
    Settings,
    Store,
  } from "#lib/components/icons/index.ts";
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import { ROUTES, canonicalPath } from "#lib/routes.ts";
  import { settingsTabs } from "#lib/settingsTabs.ts";
  import { t, type MessageKey } from "#lib/i18n.svelte.ts";
  import { storage } from "#lib/storage.svelte.ts";
  import { page } from "$app/state";

  const tabs: {
    name: MessageKey;
    href: string;
    canonical: string;
    icon: typeof Home;
  }[] = [
    { name: "nav.home", href: "/", canonical: "/", icon: Home },
    {
      name: "nav.library",
      href: "/library",
      canonical: "/library",
      icon: LayoutGrid,
    },
    { name: "nav.store", href: "/store", canonical: "/store", icon: Store },
    {
      name: "nav.emulation",
      href: ROUTES.emulation,
      canonical: "/emulation",
      icon: Gamepad,
    },
  ];

  const currentPath = $derived(canonicalPath(page.url.pathname));
  const inSettings = $derived(page.url.pathname.startsWith("/settings/"));

  let settingsOpen = $state(page.url.pathname.startsWith("/settings/"));
</script>

<div class="p-2 pt-0 flex flex-col gap-1">
  {#each tabs as tab (tab.href)}
    {@const isActive =
      currentPath === tab.canonical ||
      (tab.canonical !== "/library" &&
        currentPath.startsWith(tab.canonical + "/") &&
        currentPath !== tab.canonical + "/")}
    {#if tab.href !== "/" || !storage.settings.libraryMode}
      <a
        data-active={isActive}
        aria-current={isActive ? "page" : undefined}
        href={tab.href}
        class="flex items-center cursor-pointer text-sm rounded-md h-8 group-data-[collapsed=false]:w-full group-data-[collapsed=true]:w-8 group-data-[collapsed=false]:px-2 gap-2 transition-colors hover:bg-secondary data-[active=true]:bg-secondary group-data-[collapsed=true]:justify-center overflow-hidden"
      >
        <tab.icon class="shrink-0" size="16" active={isActive} />
        <span class="group-data-[collapsed=true]:hidden">
          <Obfuscate text={t(tab.name)} />
        </span>
      </a>
    {/if}
  {/each}
  <div data-open={settingsOpen} class="group/collapsible flex flex-col">
    <button
      data-active={inSettings}
      aria-expanded={settingsOpen}
      onclick={() => (settingsOpen = !settingsOpen)}
      class="flex items-center justify-between cursor-pointer text-sm rounded-md h-8 group-data-[collapsed=false]:w-full group-data-[collapsed=true]:w-8 group-data-[collapsed=false]:px-2 gap-2 transition-colors hover:bg-secondary group-data-[open=false]/collapsible:data-[active=true]:bg-secondary group-data-[collapsed=true]:justify-center overflow-hidden"
    >
      <div class="flex items-center gap-2">
        <Settings size="16" active={inSettings} />
        <span class="group-data-[collapsed=true]:hidden">
          <Obfuscate text={t("nav.settings")} />
        </span>
      </div>
      <ChevronRight
        class="transition-transform group-data-[open=true]/collapsible:rotate-90 group-data-[collapsed=true]:hidden"
        size="16"
      />
    </button>
    <div
      class="group-data-[collapsed=false]:px-2.5 group-data-[collapsed=false]:py-1 group-data-[collapsed=false]:border-l group-data-[collapsed=false]:border-border group-data-[collapsed=false]:mx-3.5 flex flex-col gap-1 group-data-[open=false]/collapsible:hidden group-data-[collapsed=true]:mt-1"
    >
      {#each settingsTabs as settingsTab (settingsTab.href)}
        {@const isActive = page.url.pathname === settingsTab.href}
        <a
          data-active={isActive}
          aria-current={isActive ? "page" : undefined}
          href={settingsTab.href}
          class="text-sm px-2 group-data-[collapsed=true]:px-0 group-data-[collapsed=true]:w-8 group-data-[collapsed=true]:justify-center rounded-md h-8 flex items-center transition-colors hover:bg-secondary data-[active=true]:bg-secondary"
        >
          <settingsTab.icon
            size="16"
            active={isActive}
            class="shrink-0 group-data-[collapsed=false]:hidden"
          />
          <span class="group-data-[collapsed=true]:hidden">
            <Obfuscate text={t(settingsTab.name)} />
          </span>
        </a>
      {/each}
    </div>
  </div>
</div>
