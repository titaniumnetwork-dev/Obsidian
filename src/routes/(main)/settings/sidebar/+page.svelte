<script>
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import SortMenu from "#lib/components/SortMenu.svelte";
  import SettingGroup from "#lib/components/ui/SettingGroup.svelte";
  import SettingRow from "#lib/components/ui/SettingRow.svelte";
  import Switch from "#lib/components/ui/Switch.svelte";
  import { storage } from "#lib/storage.svelte.js";
</script>

<div class="flex flex-col gap-6">
  <SettingGroup title="Layout">
    <SettingRow layout="inline">
      {#snippet title()}<Obfuscate text="Collapsed" />{/snippet}
      {#snippet description()}
        <Obfuscate text="Choose between the full sidebar or a compact layout" />
      {/snippet}
      <Switch
        aria-label="Collapsed Sidebar"
        checked={storage.settings.sidebarCollapsed}
        onchange={(e) =>
          storage.updateSetting("sidebarCollapsed", e.target.checked)}
      />
    </SettingRow>
    <SettingRow>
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
</div>
