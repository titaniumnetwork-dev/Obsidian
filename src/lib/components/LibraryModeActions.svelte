<script lang="ts">
  import { t } from "#lib/i18n.svelte.ts";
  import Button from "#lib/components/ui/Button.svelte";
  import { storage } from "#lib/storage.svelte.ts";

  function enable() {
    storage.updateSetting("libraryMode", true);
    storage.setLibraryModeDismissed(true);
  }
</script>

<div class="flex w-full gap-2">
  <Button size="sm" class="flex-1 justify-center" onclick={enable}>
    {t("common.enable")}
  </Button>
  <Button
    variant="secondary"
    size="sm"
    class="flex-1 justify-center"
    onclick={() => storage.setLibraryModeDismissed(true)}
  >
    {t("common.dismiss")}
  </Button>
</div>
