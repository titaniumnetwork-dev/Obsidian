<script lang="ts">
  import Button from "#lib/components/ui/Button.svelte";
  import Head from "#lib/components/Head.svelte";
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import { t } from "#lib/i18n.svelte.ts";
  import { settingsTabs } from "#lib/settingsTabs.ts";
  import { page } from "$app/state";

  let { children } = $props();

  const mobileTabs = settingsTabs.filter(
    (tab) => tab.href !== "/settings/sidebar",
  );

  const activeTab = $derived(
    settingsTabs.find((tab) => tab.href === page.url.pathname),
  );
</script>

<Head
  title={activeTab
    ? t("settings.pageTitle", { name: t(activeTab.name) })
    : t("nav.settings")}
/>

<div
  data-settings-tabs
  class="md:hidden sticky top-0 z-10 max-md:-mt-page-inset max-md:pt-[calc(1rem+var(--spacing-page-inset))] max-md:-top-page-inset bg-background px-4 pt-4 pb-2 flex gap-2 overflow-x-auto scrollbar-none shrink-0"
>
  {#each mobileTabs as tab (tab.href)}
    {const isActive = $derived(page.url.pathname === tab.href)}
    <Button
      variant="outline"
      size="sm"
      href={tab.href}
      aria-current={isActive ? "page" : undefined}
      class="shrink-0"
    >
      <tab.icon size="16" active={isActive} />
      <span><Obfuscate text={t(tab.name)} /></span>
    </Button>
  {/each}
</div>

<main class="flex flex-col gap-6 px-4 pb-4 pt-2 md:p-6 w-full">
  {#if activeTab}
    <h1 class="hidden md:block text-2xl font-semibold">
      <Obfuscate text={t(activeTab.name)} />
    </h1>
  {/if}
  {@render children()}
</main>
