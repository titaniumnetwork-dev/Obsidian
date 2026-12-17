<script lang="ts">
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import SortMenu from "#lib/components/SortMenu.svelte";
  import SettingGroup from "#lib/components/ui/SettingGroup.svelte";
  import SettingRow from "#lib/components/ui/SettingRow.svelte";
  import Switch from "#lib/components/ui/Switch.svelte";
  import { storage } from "#lib/storage.svelte.ts";

  const toolbarButtons: {
    key:
      "sidebarCollapseButton" | "sidebarSearchButton" | "sidebarRandomButton";
    title: string;
    description: string;
  }[] = [
    {
      key: "sidebarCollapseButton",
      title: "Collapse Button",
      description: "Show the button that collapses and expands the sidebar",
    },
    {
      key: "sidebarSearchButton",
      title: "Search Button",
      description: "Show the button that searches your library and the store",
    },
    {
      key: "sidebarRandomButton",
      title: "Random Button",
      description: "Show a button that opens a random title from your library",
    },
  ];
</script>

<div class="flex flex-col gap-6">
  <SettingGroup title="Layout">
    <SettingRow id="setting-collapsed" layout="inline">
      {#snippet title()}<Obfuscate text="Collapsed" />{/snippet}
      {#snippet description()}
        <Obfuscate text="Choose between the full sidebar or a compact layout" />
      {/snippet}
      <Switch
        aria-label="Collapsed Sidebar"
        checked={storage.settings.sidebarCollapsed}
        onchange={(e) =>
          storage.updateSetting("sidebarCollapsed", e.currentTarget.checked)}
      />
    </SettingRow>
    <SettingRow id="setting-sidebar-sort">
      {#snippet title()}<Obfuscate text="Sort" />{/snippet}
      {#snippet description()}
        <Obfuscate text="Change the sort order of the items in the sidebar" />
      {/snippet}
      <SortMenu
        align="start"
        menuClass="md:left-auto md:right-0"
        value={storage.settings.sidebarSort}
        onchange={(value) => storage.updateSetting("sidebarSort", value)}
      />
    </SettingRow>
  </SettingGroup>
  <SettingGroup title="Toolbar">
    {#each toolbarButtons as button (button.key)}
      <SettingRow id="setting-{button.key}" layout="inline">
        {#snippet title()}<Obfuscate text={button.title} />{/snippet}
        {#snippet description()}<Obfuscate
            text={button.description}
          />{/snippet}
        <Switch
          aria-label={button.title}
          checked={storage.settings[button.key]}
          onchange={(e) =>
            storage.updateSetting(button.key, e.currentTarget.checked)}
        />
      </SettingRow>
    {/each}
  </SettingGroup>
</div>
