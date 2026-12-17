<script lang="ts">
  import { t } from "#lib/i18n.svelte.ts";
  import {
    backupParts,
    exportBackup,
    importBackup,
    type BackupPart,
  } from "#lib/backup.ts";
  import { Download, Upload } from "#lib/components/icons/index.ts";
  import Button from "#lib/components/ui/Button.svelte";
  import Checkbox from "#lib/components/ui/Checkbox.svelte";

  let selected = $state(backupParts.map((part) => part.id));
  let input: HTMLInputElement | undefined;

  function toggle(id: BackupPart, checked: boolean) {
    selected = checked
      ? backupParts
          .map((part) => part.id)
          .filter((part) => part === id || selected.includes(part))
      : selected.filter((part) => part !== id);
  }
</script>

<div class="p-4 flex flex-col gap-4">
  <div
    class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6"
  >
    <div class="min-w-0 flex flex-col gap-0.5">
      <p class="font-medium">{t("backup.file")}</p>
      <p class="text-muted">
        {t("backup.fileDescription")}
      </p>
    </div>
    <div class="grid grid-cols-2 gap-2 shrink-0">
      <Button
        variant="outline"
        class="justify-center"
        disabled={selected.length === 0}
        onclick={() => input?.click()}
      >
        <Upload size="16" />
        <span>{t("common.import")}</span>
      </Button>
      <Button
        class="justify-center"
        disabled={selected.length === 0}
        onclick={() => exportBackup(selected)}
      >
        <Download size="16" />
        <span>{t("common.export")}</span>
      </Button>
    </div>
  </div>

  <div class="grid gap-2 sm:grid-cols-3">
    {#each backupParts as part (part.id)}
      <Checkbox
        checked={selected.includes(part.id)}
        onchange={(e) => toggle(part.id, e.currentTarget.checked)}
        class="items-start gap-3 rounded-lg border border-border px-3 py-2.5 [&>span:first-child]:mt-0.5"
      >
        <span class="flex flex-col">
          <span class="font-medium">{t(part.label)}</span>
          <span class="text-xs text-muted">{t(part.description)}</span>
        </span>
      </Checkbox>
    {/each}
  </div>

  <input
    bind:this={input}
    class="hidden"
    type="file"
    accept=".tar.gz"
    onchange={(e) => {
      const file = e.currentTarget.files?.[0];
      e.currentTarget.value = "";
      if (file) importBackup(file, selected);
    }}
  />
</div>
