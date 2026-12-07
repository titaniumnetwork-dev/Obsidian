<script>
  import {
    Gamepad,
    Home,
    LayoutGrid,
    Settings,
    Store,
  } from "#lib/components/icons";
  import { storage } from "#lib/storage.svelte.js";
  import { page } from "$app/state";

  const tabs = [
    { name: "Home", href: "/", icon: Home },
    { name: "Library", href: "/library", icon: LayoutGrid },
    { name: "Store", href: "/store", icon: Store },
    { name: "Emulation", href: "/emulation", icon: Gamepad },
    {
      name: "Settings",
      href: "/settings/general",
      prefix: "/settings",
      icon: Settings,
    },
  ];

  function isTabActive(tab) {
    const pathname = page.url.pathname;
    if (tab.href === "/") {
      return pathname === "/";
    }
    const prefix = tab.prefix ?? tab.href;
    return pathname === prefix || pathname.startsWith(prefix + "/");
  }
</script>

<nav
  aria-label="Mobile Navigation"
  class="md:hidden shrink-0 bg-card border-t border-border px-2 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] flex items-center gap-1"
>
  {#each tabs as tab (tab.href)}
    {#if tab.href === "/" ? !storage.settings.libraryMode : true}
      {@const isActive = isTabActive(tab)}
      <a
        href={tab.href}
        data-active={isActive}
        aria-current={isActive ? "page" : undefined}
        class="flex-1 min-w-0 flex flex-col items-center justify-center gap-1 py-1.5 px-1 rounded-lg text-[11px] font-medium leading-none transition-colors text-muted hover:text-foreground hover:bg-secondary data-[active=true]:bg-secondary data-[active=true]:text-foreground"
      >
        <tab.icon class="shrink-0" size="18" active={isActive} />
        <span class="truncate max-w-full">{tab.name}</span>
      </a>
    {/if}
  {/each}
</nav>
