<script>
  import { Download, Upload } from "#lib/components/icons";
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import Button from "#lib/components/ui/Button.svelte";
  import Card from "#lib/components/ui/Card.svelte";
  import { storage } from "#lib/storage.svelte";
  import { refreshAll } from "$app/navigation";

  let backupLibsPromise = null;

  function loadBackupLibs() {
    if (import.meta.env.SSR) return Promise.resolve(null);
    if (!backupLibsPromise) {
      backupLibsPromise = Promise.all([
        import("#lib/cbor-x"),
        import("#lib/little-export.js"),
      ])
        .then(([cborMod, exportMod]) => ({
          CBOR: cborMod.default,
          LittleExport: exportMod.default,
        }))
        .catch((err) => {
          backupLibsPromise = null;
          throw err;
        });
    }
    return backupLibsPromise;
  }

  async function uploadBackup(file) {
    const libs = await loadBackupLibs();
    if (!libs) return;
    const { CBOR, LittleExport } = libs;

    await LittleExport.importData({
      source: file,
      download: true,
      encoder: new CBOR.Encoder(),
    });

    storage.loadStorage(storage.catalog);
    await refreshAll();
  }

  async function downloadBackup() {
    const libs = await loadBackupLibs();
    if (!libs) return;
    const { CBOR, LittleExport } = libs;

    await LittleExport.exportData({
      fileName: "Obsidian Backup",
      decoder: new CBOR.Decoder(),
    });
  }

  async function uploadData(file) {
    const libs = await loadBackupLibs();
    if (!libs) return;
    const { CBOR, LittleExport } = libs;

    await LittleExport.importData({
      source: file,
      localStorage: true,
      cookies: false,
      idb: false,
      opfs: false,
      cache: false,
      sessionStorage: false,
      download: true,
      include: {
        localStorage: [
          "settings",
          "installed",
          "playTime",
          "favorites",
          "theme",
          "rounding",
          "hiddenThemes",
        ],
      },
      encoder: new CBOR.Encoder(),
    });

    storage.loadStorage(storage.catalog);
    await refreshAll();
  }

  async function downloadData() {
    const libs = await loadBackupLibs();
    if (!libs) return;
    const { CBOR, LittleExport } = libs;

    await LittleExport.exportData({
      fileName: "Obsidian Data",
      localStorage: true,
      cookies: false,
      idb: false,
      opfs: false,
      cache: false,
      sessionStorage: false,
      download: true,
      include: {
        localStorage: [
          "settings",
          "installed",
          "playTime",
          "favorites",
          "theme",
          "rounding",
          "hiddenThemes",
        ],
      },
      decoder: new CBOR.Decoder(),
    });
  }

  async function uploadGData(file) {
    const libs = await loadBackupLibs();
    if (!libs) return;
    const { CBOR, LittleExport } = libs;

    await LittleExport.importData({
      source: file,
      download: true,
      exclude: {
        localStorage: [
          "settings",
          "installed",
          "playTime",
          "favorites",
          "theme",
          "rounding",
          "hiddenThemes",
        ],
      },
      encoder: new CBOR.Encoder(),
    });
  }

  async function downloadGData() {
    const libs = await loadBackupLibs();
    if (!libs) return;
    const { CBOR, LittleExport } = libs;

    await LittleExport.exportData({
      fileName: "Obsidian Game Data",
      exclude: {
        localStorage: [
          "settings",
          "installed",
          "playTime",
          "favorites",
          "theme",
          "rounding",
          "hiddenThemes",
        ],
      },
      decoder: new CBOR.Decoder(),
    });
  }
</script>

<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
  <Card size="sm">
    <div>
      <p class="font-medium">Backup</p>
      <p class="text-sm text-muted">
        Keep a local Obsidian backup. Your library, settings, and save data
      </p>
    </div>
    <div class="flex flex-col sm:flex-row gap-2">
      <div class="w-full sm:w-auto">
        <Button
          variant="outline"
          class="w-full justify-center"
          onclick={(e) => e.target.nextElementSibling.click()}
        >
          <Upload class="pointer-events-none" size="16" />
          <span class="pointer-events-none">Upload Backup</span>
        </Button>
        <input
          class="hidden"
          type="file"
          accept=".tar.gz"
          onchange={async (e) => {
            const file = e.target.files[0];
            if (file) {
              uploadBackup(file);
            }
          }}
        />
      </div>
      <Button
        onclick={() => downloadBackup()}
        variant="outline"
        class="w-full sm:w-auto justify-center"
      >
        <Download size="16" />
        <span>Download Backup</span>
      </Button>
    </div>
  </Card>
  <Card size="sm">
    <div>
      <p class="font-medium">Data</p>
      <p class="text-sm text-muted">Your entire library and settings</p>
    </div>
    <div class="flex flex-col sm:flex-row gap-2">
      <div class="w-full sm:w-auto">
        <Button
          variant="outline"
          class="w-full justify-center"
          onclick={(e) => e.target.nextElementSibling.click()}
        >
          <Upload class="pointer-events-none" size="16" />
          <span class="pointer-events-none">Upload Data</span>
        </Button>
        <input
          class="hidden"
          type="file"
          accept=".tar.gz"
          onchange={async (e) => {
            const file = e.target.files[0];
            if (file) {
              uploadData(file);
            }
          }}
        />
      </div>
      <Button
        onclick={() => downloadData()}
        variant="outline"
        class="w-full sm:w-auto justify-center"
      >
        <Download size="16" />
        <span>Download Data</span>
      </Button>
    </div>
  </Card>
  <Card size="sm">
    <div>
      <p class="font-medium"><Obfuscate text="Game"></Obfuscate> Data</p>
      <p class="text-sm text-muted">
        All save data from <Obfuscate text="games"></Obfuscate>
      </p>
    </div>
    <div class="flex flex-col sm:flex-row gap-2">
      <div class="w-full sm:w-auto">
        <Button
          variant="outline"
          class="w-full justify-center"
          onclick={(e) => e.target.nextElementSibling.click()}
        >
          <Upload class="pointer-events-none" size="16" />
          <span class="pointer-events-none">
            Upload <Obfuscate text="Game"></Obfuscate> Data
          </span>
        </Button>
        <input
          class="hidden"
          type="file"
          accept=".tar.gz"
          onchange={async (e) => {
            const file = e.target.files[0];
            if (file) {
              uploadGData(file);
            }
          }}
        />
      </div>
      <Button
        onclick={() => downloadGData()}
        variant="outline"
        class="w-full sm:w-auto justify-center"
      >
        <Download size="16" />
        <span>Download <Obfuscate text="Game"></Obfuscate> Data</span>
      </Button>
    </div>
  </Card>
</div>
