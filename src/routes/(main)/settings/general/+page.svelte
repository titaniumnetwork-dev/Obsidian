<script>
  import { artFallback } from "#lib/art.js";
  import { isAdDomain } from "#lib/ads.js";
  import { aspects } from "#lib/aspects";
  import { ExternalLink, Gamepad } from "#lib/components/icons";
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import Button from "#lib/components/ui/Button.svelte";
  import Segmented from "#lib/components/ui/Segmented.svelte";
  import SettingGroup from "#lib/components/ui/SettingGroup.svelte";
  import SettingRow from "#lib/components/ui/SettingRow.svelte";
  import Switch from "#lib/components/ui/Switch.svelte";
  import { discordPresence } from "#lib/discordPresence.svelte.js";
  import { storage } from "#lib/storage.svelte.js";
  import { SiDiscord } from "@icons-pack/svelte-simple-icons";
  import { untrack } from "svelte";

  let online = $state(true);

  $effect(() => {
    if (!online) return;
    untrack(() => {
      if (!discordPresence.loading) discordPresence.refreshStatus();
    });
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

  const aspectOptions = [
    { value: "", label: "Default" },
    ...aspects.map((aspect) => ({ value: aspect.value, label: aspect.name })),
  ];

  const overlayOptions = [
    { value: "default", label: "Default" },
    { value: "compact", label: "Compact" },
    { value: "overlay", label: "Overlay (Coming Soon)", disabled: true },
  ];

  const launchOptions = [
    { value: "newTab", label: "New Tab" },
    { value: "currentTab", label: "Current Tab" },
  ];

  function updateAdsToggle(e) {
    storage.updateSetting("ads", e.target.checked);

    window.location.reload();
  }
</script>

<svelte:window bind:online />

<div class="flex flex-col gap-6">
  <SettingGroup title="Behavior">
    <SettingRow layout="inline">
      {#snippet title()}Library Mode{/snippet}
      {#snippet description()}Make the library page the home page{/snippet}
      <Switch
        aria-label="Library Mode"
        checked={storage.settings.libraryMode}
        onchange={(e) => storage.updateSetting("libraryMode", e.target.checked)}
      />
    </SettingRow>
    <SettingRow layout="inline">
      {#snippet title()}Keep Screen Awake{/snippet}
      {#snippet description()}
        Stop the screen from dimming or locking while Obsidian is open
      {/snippet}
      <Switch
        aria-label="Keep Screen Awake"
        checked={storage.settings.keepAwake}
        onchange={(e) => storage.updateSetting("keepAwake", e.target.checked)}
      />
    </SettingRow>
    <SettingRow>
      {#snippet title()}Launch Mode{/snippet}
      {#snippet description()}
        <Obfuscate
          text="Open games in a new tab or stay in the current tab. Useful for proxying Obsidian."
        />
      {/snippet}
      <Segmented
        options={launchOptions}
        value={storage.settings.launch}
        onchange={(value) => storage.updateSetting("launch", value)}
      />
    </SettingRow>
  </SettingGroup>

  <SettingGroup title="Playing">
    <SettingRow>
      {#snippet title()}Aspect Ratio{/snippet}
      {#snippet description()}
        <Obfuscate text="Change the size in which the game is rendered" />
      {/snippet}
      <Segmented
        options={aspectOptions}
        value={storage.settings.aspect}
        onchange={(value) => storage.updateSetting("aspect", value)}
      />
    </SettingRow>
    <SettingRow>
      {#snippet title()}<Obfuscate text="Game Controls" />{/snippet}
      {#snippet description()}
        <Obfuscate text="Change the in game controls style" />
      {/snippet}
      <Segmented
        options={overlayOptions}
        value={storage.settings.overlay}
        onchange={(value) => storage.updateSetting("overlay", value)}
      />
    </SettingRow>
  </SettingGroup>

  {#if discordPresence.configured}
    <SettingGroup title="Discord">
      <div
        data-offline={!online}
        class="p-4 flex flex-col md:flex-row gap-4 transition-opacity data-[offline=true]:opacity-50 data-[offline=true]:pointer-events-none"
      >
        <div class="flex-1 min-w-0 flex flex-col justify-between gap-4">
          <div class="flex items-start justify-between gap-4 [&>input]:mt-0.5">
            <div class="min-w-0 flex flex-col gap-0.5">
              <p class="font-medium">Discord Rich Presence</p>
              <p class="text-muted">
                <Obfuscate text="Show your active game on Discord" />
              </p>
            </div>
            {#if discordPresence.connected}
              <Switch
                aria-label="Discord Rich Presence"
                checked={storage.settings.discordPresence}
                disabled={!online}
                class={!online ? "disabled:opacity-100" : ""}
                onchange={(e) =>
                  storage.updateSetting("discordPresence", e.target.checked)}
              />
            {:else}
              <Button
                href="/api/discord/login"
                data-sveltekit-reload
                disabled={!online}
                class="shrink-0 {!online ? 'disabled:opacity-100' : ''}"
              >
                <SiDiscord size="16" />
                <span>Connect Discord</span>
              </Button>
            {/if}
          </div>
          {#if discordPresence.connected && discordPresence.user}
            <div
              class="min-w-0 flex items-center gap-2.5 rounded-lg border border-border bg-secondary/40 p-3"
            >
              <img
                src={discordAvatarUrl}
                alt=""
                class="size-9 rounded-full object-cover shrink-0"
              />
              <div class="min-w-0 flex-1">
                <p class="font-medium leading-tight truncate">
                  {discordPresence.user.displayName ||
                    discordPresence.user.username}
                </p>
                <p class="text-xs text-muted truncate">
                  @{discordPresence.user.username}
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                disabled={!online}
                class={!online ? "disabled:opacity-100" : ""}
                onclick={() => discordPresence.disconnect()}
              >
                Disconnect
              </Button>
            </div>
          {/if}
        </div>
        <div
          class="w-full md:w-80 shrink-0 rounded-lg border border-border bg-secondary/40 p-3 flex flex-col gap-2.5 transition-opacity {discordPresence.connected &&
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
                {@attach artFallback}
                src="/cdn/assets/assets/{previewGame.id}/icon.webp"
                alt=""
                class="size-12 rounded-md object-cover shrink-0"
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
                <Obfuscate text={previewGame?.title || "Cookie Clicker"} />
              </p>
              {#if previewGame?.developer}
                <p class="text-xs text-muted truncate">
                  <Obfuscate text={previewGame.developer} />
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
      </div>
    </SettingGroup>
  {/if}

  {#if isAdDomain()}
    <SettingGroup title="Support">
      <SettingRow
        layout="inline"
        data-offline={!online}
        class="transition-opacity data-[offline=true]:opacity-50 data-[offline=true]:pointer-events-none"
      >
        {#snippet title()}Show Ads{/snippet}
        {#snippet description()}Support Obsidian by showing ads{/snippet}
        <Switch
          aria-label="Show Ads"
          checked={storage.settings.ads}
          disabled={!online}
          class={!online ? "disabled:opacity-100" : ""}
          onchange={updateAdsToggle}
        />
      </SettingRow>
    </SettingGroup>
  {/if}
</div>
