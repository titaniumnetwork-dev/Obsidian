<script lang="ts">
  import {
    Gamepad,
    Home,
    LayoutGrid,
    Settings,
    Store,
    type Icon,
  } from "#lib/components/icons/index.ts";
  import { ROUTES, canonicalPath } from "#lib/routes.ts";
  import { t, type MessageKey } from "#lib/i18n.svelte.ts";
  import { storage } from "#lib/storage.svelte.ts";
  import { page } from "$app/state";
  import Obfuscate from "./Obfuscate.svelte";

  interface Tab {
    name: MessageKey;
    href: string;
    canonical: string;
    prefix?: string;
    icon: Icon;
  }

  const tabs: Tab[] = [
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
    {
      name: "nav.settings",
      href: "/settings/general",
      canonical: "/settings/general",
      prefix: "/settings",
      icon: Settings,
    },
  ];

  function isTabActive(tab: Tab) {
    const pathname = canonicalPath(page.url.pathname);
    if (tab.canonical === "/") {
      return pathname === "/";
    }
    const prefix = tab.prefix ?? tab.canonical;
    return pathname === prefix || pathname.startsWith(prefix + "/");
  }

  function isTabHidden(tab: Tab) {
    return tab.href === "/" && storage.settings.libraryMode;
  }

  const visibleTabs = $derived(tabs.filter((tab) => !isTabHidden(tab)));
  const activeIndex = $derived(visibleTabs.findIndex(isTabActive));
</script>

<nav
  aria-label={t("nav.mobileNavigation")}
  class="md:hidden pointer-events-none absolute inset-x-0 bottom-nav-bottom z-30 flex justify-center px-3"
>
  <div
    class="pointer-events-auto relative flex p-1 rounded-full bg-card/90 backdrop-blur-xl backdrop-saturate-150 border border-border shadow-lg"
  >
    <span
      aria-hidden="true"
      class="absolute top-1 bottom-1 left-1 w-14 rounded-full bg-primary transition-[translate,opacity] duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none"
      style:translate={`${Math.max(activeIndex, 0) * 100}% 0`}
      style:opacity={activeIndex === -1 ? 0 : 1}
    ></span>
    {#each tabs as tab (tab.href)}
      {const hidden = $derived(isTabHidden(tab))}
      {const isActive = $derived(
        !hidden && visibleTabs.indexOf(tab) === activeIndex,
      )}
      <a
        href={tab.href}
        data-active={isActive}
        aria-current={isActive ? "page" : undefined}
        aria-hidden={hidden || undefined}
        tabindex={hidden ? -1 : undefined}
        inert={hidden}
        class="relative w-14 h-11 shrink-0 flex items-center justify-center overflow-hidden rounded-full text-foreground/65 hover:text-foreground data-[active=true]:text-primary-foreground transition-[width,opacity,color] duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none data-[hidden=true]:w-0 data-[hidden=true]:opacity-0"
        data-hidden={hidden}
      >
        <tab.icon class="shrink-0" size="22" active={isActive} />
        <span class="sr-only"><Obfuscate text={t(tab.name)} /></span>
      </a>
    {/each}
  </div>
</nav>
