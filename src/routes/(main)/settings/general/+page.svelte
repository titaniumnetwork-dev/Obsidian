<script>
  import { isAdDomain } from "#lib/ads.js";
  import { aspects } from "#lib/aspects";
  import { ExternalLink, Gamepad } from "#lib/components/icons";
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import Button from "#lib/components/ui/Button.svelte";
  import Card from "#lib/components/ui/Card.svelte";
  import Switch from "#lib/components/ui/Switch.svelte";
  import { discordPresence } from "#lib/discordPresence.svelte.js";
  import { storage } from "#lib/storage.svelte.js";
  import { SiDiscord } from "@icons-pack/svelte-simple-icons";
  import { onMount } from "svelte";

  let online = $state(true);
  let lastOnline = false;

  onMount(() => {
    online = navigator.onLine;
    lastOnline = online;
    if (online) {
      discordPresence.refreshStatus();
    }
  });

  $effect(() => {
    const isOnline = online;
    if (isOnline && !lastOnline && !discordPresence.loading) {
      discordPresence.refreshStatus();
    }
    lastOnline = isOnline;
  });

  const previewGame = $derived(
    storage.catalog.find(
      (item) => item.id === "db2fd199-a687-4055-818b-6aac58f4f070",
    ) ?? storage.catalog[0],
  );

  const discordAvatarUrl = $derived.by(() => {
    const user = discordPresence.user;
    if (!user) return "";
    if (user.avatar) {
      return user.avatar.startsWith("http")
        ? user.avatar
        : `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png`;
    }
    try {
      const index = Number((BigInt(user.id) >> 22n) % 6n);
      return `https://cdn.discordapp.com/embed/avatars/${index}.png`;
    } catch {
      return "https://cdn.discordapp.com/embed/avatars/0.png";
    }
  });

  function updateAdsToggle(e) {
    storage.updateSetting("ads", e.target.checked);

    window.location.reload();
  }
</script>

<svelte:window bind:online />

<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
  <Card
    size="sm"
    class="flex-row items-center md:items-start justify-between gap-4"
  >
    <div class="min-w-0">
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
    <Card
      size="sm"
      data-offline={!online}
      class="flex-row items-center md:items-start justify-between gap-4 transition-opacity data-[offline=true]:opacity-50 data-[offline=true]:pointer-events-none"
    >
      <div class="min-w-0">
        <p class="font-medium">Show Ads</p>
        <p class="text-sm text-muted">Support Obsidian by showing ads</p>
      </div>
      <Switch
        aria-label="Show Ads"
        checked={storage.settings.ads}
        disabled={!online}
        class={!online ? "disabled:opacity-100" : ""}
        onchange={updateAdsToggle}
      />
    </Card>
  {/if}
  {#if discordPresence.configured}
    <Card
      size="sm"
      data-offline={!online}
      class="transition-opacity data-[offline=true]:opacity-50 data-[offline=true]:pointer-events-none"
    >
      <div
        class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4"
      >
        <div class="min-w-0">
          <p class="font-medium">Discord Rich Presence</p>
          <p class="text-sm text-muted">
            Show your active <Obfuscate text="game"></Obfuscate> on Discord
          </p>
        </div>
        {#if discordPresence.connected}
          <div
            class="flex items-center justify-between sm:justify-end gap-3 shrink-0"
          >
            <Switch
              aria-label="Discord Rich Presence"
              checked={storage.settings.discordPresence}
              disabled={!online}
              class={!online ? "disabled:opacity-100" : ""}
              onchange={(e) =>
                storage.updateSetting("discordPresence", e.target.checked)}
            />
            <Button
              variant="outline"
              size="sm"
              disabled={!online}
              class={!online ? "disabled:opacity-100" : ""}
              onclick={() => discordPresence.disconnect()}
            >
              <span>Disconnect</span>
            </Button>
          </div>
        {:else}
          <Button
            href="/api/discord/login"
            data-sveltekit-reload
            size="sm"
            disabled={!online}
            class="w-full sm:w-auto justify-center shrink-0 {!online
              ? 'disabled:opacity-100'
              : ''}"
          >
            <SiDiscord size="16" />
            <span>Connect Discord</span>
          </Button>
        {/if}
      </div>

      {#if discordPresence.connected && discordPresence.user}
        <div class="flex items-center gap-2.5">
          <img
            src={discordAvatarUrl}
            alt={discordPresence.user.displayName ||
              discordPresence.user.username}
            class="size-9 rounded-full object-cover bg-secondary shrink-0"
          />
          <div class="min-w-0">
            <p class="font-medium leading-tight truncate">
              {discordPresence.user.displayName ||
                discordPresence.user.username}
            </p>
            {#if discordPresence.user.displayName && discordPresence.user.displayName !== discordPresence.user.username}
              <p class="text-xs text-muted truncate">
                @{discordPresence.user.username}
              </p>
            {/if}
          </div>
        </div>
      {/if}

      <div
        class="w-full rounded-lg border border-border bg-secondary/40 p-3 flex flex-col gap-2.5 transition-opacity {discordPresence.connected &&
        !storage.settings.discordPresence
          ? 'opacity-50'
          : ''}"
      >
        <div class="flex items-center justify-between text-xs text-muted">
          <span class="font-semibold">Playing</span>
          {#if discordPresence.connected && !storage.settings.discordPresence}
            <span>Disabled</span>
          {/if}
        </div>
        <div class="flex items-center gap-3">
          {#if previewGame}
            <img
              src="/cdn/assets/assets/{previewGame.id}/icon.webp"
              alt={previewGame.title}
              class="size-12 rounded-md object-cover bg-secondary shrink-0"
            />
          {:else}
            <div
              class="size-12 rounded-md bg-secondary flex items-center justify-center shrink-0"
            >
              <Gamepad size="20" />
            </div>
          {/if}
          <div class="min-w-0">
            <p class="text-sm font-semibold truncate">
              {previewGame?.title || "Cookie Clicker"}
            </p>
            {#if previewGame?.developer}
              <p class="text-xs text-muted truncate">
                {previewGame.developer}
              </p>
            {/if}
            <p
              class="text-xs font-medium text-emerald-500 flex items-center gap-1 mt-0.5"
            >
              <Gamepad size="12" />
              <span>0:08</span>
            </p>
          </div>
        </div>
        <div
          class="h-7 rounded-md bg-secondary border border-border text-xs font-medium flex items-center justify-center gap-1.5 text-foreground/90"
        >
          <span>Play on Obsidian</span>
          <ExternalLink size="12" />
        </div>
      </div>
    </Card>
  {/if}
</div>
