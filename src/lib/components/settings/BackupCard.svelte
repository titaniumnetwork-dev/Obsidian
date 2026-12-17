<script>
  import { backupParts, exportBackup, importBackup } from "#lib/backup.js";
  import { Download, Upload } from "#lib/components/icons";
  import Button from "#lib/components/ui/Button.svelte";
  import Checkbox from "#lib/components/ui/Checkbox.svelte";

  let selected = $state(backupParts.map((part) => part.id));
  let input;

  function toggle(id, checked) {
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
      <p class="font-medium">Backup file</p>
      <p class="text-muted">
        Export what you pick to a file, or import it on another browser.
      </p>
    </div>
    <div class="grid grid-cols-2 gap-2 shrink-0">
      <Button
        variant="outline"
        class="justify-center"
        disabled={selected.length === 0}
        onclick={() => input.click()}
      >
        <Upload size="16" />
        <span>Import</span>
      </Button>
      <Button
        class="justify-center"
        disabled={selected.length === 0}
        onclick={() => exportBackup(selected)}
      >
        <Download size="16" />
        <span>Export</span>
      </Button>
    </div>
  </div>

  <div class="grid gap-2 sm:grid-cols-3">
    {#each backupParts as part (part.id)}
      <Checkbox
        checked={selected.includes(part.id)}
        onchange={(e) => toggle(part.id, e.target.checked)}
        class="items-start gap-3 rounded-lg border border-border px-3 py-2.5 [&>span:first-child]:mt-0.5"
      >
        <span class="flex flex-col">
          <span class="font-medium">{part.label}</span>
          <span class="text-xs text-muted">{part.description}</span>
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
      const file = e.target.files[0];
      e.target.value = "";
      if (file) importBackup(file, selected);
    }}
  />
</div>
