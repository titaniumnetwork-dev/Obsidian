<script>
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import SortMenu from "#lib/components/SortMenu.svelte";
  import Card from "#lib/components/ui/Card.svelte";
  import Switch from "#lib/components/ui/Switch.svelte";
  import { storage } from "#lib/storage.svelte.js";
</script>

<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
  <Card
    size="sm"
    class="flex-row items-center md:items-start justify-between gap-4"
  >
    <div class="min-w-0">
      <p class="font-medium"><Obfuscate text="Collapsed" /></p>
      <p class="text-sm text-muted">
        <Obfuscate text="Choose between the full sidebar or a compact layout" />
      </p>
    </div>
    <Switch
      aria-label="Collapsed Sidebar"
      checked={storage.settings.sidebarCollapsed}
      onchange={(e) =>
        storage.updateSetting("sidebarCollapsed", e.target.checked)}
    />
  </Card>
  <Card size="sm">
    <div>
      <p class="font-medium"><Obfuscate text="Sort" /></p>
      <p class="text-sm text-muted">
        <Obfuscate text="Change the sort order of the items in the sidebar" />
      </p>
    </div>
    <div class="flex justify-start">
      <SortMenu
        align="left"
        value={storage.settings.sidebarSort}
        onchange={(value) => storage.updateSetting("sidebarSort", value)}
      />
    </div>
  </Card>
</div>
