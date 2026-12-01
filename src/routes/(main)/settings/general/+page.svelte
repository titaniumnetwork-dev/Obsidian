<script>
  import { isAdDomain } from "#lib/ads.js";
  import { aspects } from "#lib/aspects";
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import Button from "#lib/components/ui/Button.svelte";
  import Card from "#lib/components/ui/Card.svelte";
  import Switch from "#lib/components/ui/Switch.svelte";
  import { storage } from "#lib/storage.svelte.js";

  function updateAdsToggle(e) {
    storage.updateSetting("ads", e.target.checked);

    window.location.reload();
  }
</script>

<div class="grid grid-cols-2 gap-4">
  <Card size="sm" class="flex-row justify-between">
    <div>
      <p class="font-medium">Library Mode</p>
      <p class="text-sm text-muted">Make the library page the home page</p>
    </div>
    <Switch
      aria-label="Library Mode"
      checked={storage.settings.libraryMode}
      onchange={(e) => storage.updateSetting("libraryMode", e.target.checked)}
    />
  </Card>
  <Card size="sm">
    <div>
      <p class="font-medium">Aspect Ratio</p>
      <p class="text-sm text-muted">
        Change the size in which the <Obfuscate text="game"></Obfuscate> is rendered
      </p>
    </div>
    <div class="flex flex-wrap gap-2">
      <Button
        variant="ghost"
        onclick={() => storage.updateSetting("aspect", "")}
        data-active={storage.settings.aspect.length === 0}
        class="data-[active=true]:bg-secondary border border-border"
      >
        <span>Default</span>
      </Button>
      {#each aspects as aspect}
        <Button
          variant="ghost"
          onclick={() => storage.updateSetting("aspect", aspect.value)}
          data-active={storage.settings.aspect === aspect.value}
          class="data-[active=true]:bg-secondary border border-border"
        >
          <span>{aspect.name}</span>
        </Button>
      {/each}
    </div>
  </Card>
  <Card size="sm">
    <div>
      <p class="font-medium"><Obfuscate text="Game"></Obfuscate> Controls</p>
      <p class="text-sm text-muted">
        Change the in <Obfuscate text="game"></Obfuscate> controls style
      </p>
    </div>
    <div class="flex flex-wrap gap-2">
      <Button
        variant="ghost"
        onclick={() => storage.updateSetting("overlay", "default")}
        data-active={storage.settings.overlay === "default"}
        class="data-[active=true]:bg-secondary border border-border"
      >
        <span>Default</span>
      </Button>
      <Button
        variant="ghost"
        onclick={() => storage.updateSetting("overlay", "compact")}
        data-active={storage.settings.overlay === "compact"}
        class="data-[active=true]:bg-secondary border border-border"
      >
        <span>Compact</span>
      </Button>
      <Button
        disabled
        variant="ghost"
        onclick={() => storage.updateSetting("overlay", "overlay")}
        data-active={storage.settings.overlay === "overlay"}
        class="data-[active=true]:bg-secondary border border-border"
      >
        <span>Overlay (Coming Soon)</span>
      </Button>
    </div>
  </Card>
  <Card size="sm">
    <div>
      <p class="font-medium">Launch Mode</p>
      <p class="text-sm text-muted">
        Open <Obfuscate text="games"></Obfuscate> in a new tab or stay in the current
        tab. Useful for <Obfuscate text="proxying"></Obfuscate> Obsidian.
      </p>
    </div>
    <div class="flex flex-wrap gap-2">
      <Button
        variant="ghost"
        onclick={() => storage.updateSetting("launch", "newTab")}
        data-active={storage.settings.launch === "newTab"}
        class="data-[active=true]:bg-secondary border border-border"
      >
        <span>New Tab</span>
      </Button>
      <Button
        variant="ghost"
        onclick={() => storage.updateSetting("launch", "currentTab")}
        data-active={storage.settings.launch === "currentTab"}
        class="data-[active=true]:bg-secondary border border-border"
      >
        <span>Current Tab</span>
      </Button>
    </div>
  </Card>
  {#if isAdDomain()}
    <Card size="sm" class="flex-row justify-between">
      <div>
        <p class="font-medium">Show Ads</p>
        <p class="text-sm text-muted">Support Obsidian by showing ads</p>
      </div>
      <Switch
        aria-label="Show Ads"
        checked={storage.settings.ads}
        onchange={updateAdsToggle}
      />
    </Card>
  {/if}
</div>
