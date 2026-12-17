<script lang="ts">
  import { t, type MessageKey } from "#lib/i18n.svelte.ts";
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import SortMenu from "#lib/components/SortMenu.svelte";
  import SettingGroup from "#lib/components/ui/SettingGroup.svelte";
  import SettingRow from "#lib/components/ui/SettingRow.svelte";
  import Switch from "#lib/components/ui/Switch.svelte";
  import { storage } from "#lib/storage.svelte.ts";

  const toolbarButtons: {
    key:
      "sidebarCollapseButton" | "sidebarSearchButton" | "sidebarRandomButton";
    title: MessageKey;
    description: MessageKey;
  }[] = [
    {
      key: "sidebarCollapseButton",
      title: "settings.sidebar.collapseButton",
      description: "settings.sidebar.collapseButtonDescription",
    },
    {
      key: "sidebarSearchButton",
      title: "settings.sidebar.searchButton",
      description: "settings.sidebar.searchButtonDescription",
    },
    {
      key: "sidebarRandomButton",
      title: "settings.sidebar.randomButton",
      description: "settings.sidebar.randomButtonDescription",
    },
  ];
</script>

<div class="flex flex-col gap-6">
  <SettingGroup title={t("settings.sidebar.layout")}>
    <SettingRow id="setting-collapsed" layout="inline">
      {#snippet title()}<Obfuscate
          text={t("settings.sidebar.collapsed")}
        />{/snippet}
      {#snippet description()}
        <Obfuscate text={t("settings.sidebar.chooseBetweenTheFullSidebar")} />
      {/snippet}
      <Switch
        aria-label={t("settings.sidebar.collapsedSidebar")}
        checked={storage.settings.sidebarCollapsed}
        onchange={(e) =>
          storage.updateSetting("sidebarCollapsed", e.currentTarget.checked)}
      />
    </SettingRow>
    <SettingRow id="setting-sidebar-sort">
      {#snippet title()}<Obfuscate
          text={t("settings.sidebar.sort")}
        />{/snippet}
      {#snippet description()}
        <Obfuscate text={t("settings.sidebar.changeTheSortOrderOf")} />
      {/snippet}
      <SortMenu
        align="start"
        menuClass="md:left-auto md:right-0"
        value={storage.settings.sidebarSort}
        onchange={(value) => storage.updateSetting("sidebarSort", value)}
      />
    </SettingRow>
  </SettingGroup>
  <SettingGroup title={t("settings.sidebar.toolbar")}>
    {#each toolbarButtons as button (button.key)}
      <SettingRow id="setting-{button.key}" layout="inline">
        {#snippet title()}<Obfuscate text={t(button.title)} />{/snippet}
        {#snippet description()}<Obfuscate
            text={t(button.description)}
          />{/snippet}
        <Switch
          aria-label={t(button.title)}
          checked={storage.settings[button.key]}
          onchange={(e) =>
            storage.updateSetting(button.key, e.currentTarget.checked)}
        />
      </SettingRow>
    {/each}
  </SettingGroup>
</div>
