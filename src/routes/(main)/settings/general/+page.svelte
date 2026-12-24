<script lang="ts">
  import {
    AUTO_LOCALE,
    LOCALES,
    localeName,
    resolveLocale,
    t,
  } from "#lib/i18n.svelte.ts";
  import { artFallback } from "#lib/art.ts";
  import { isAdDomain } from "#lib/ads.ts";
  import { aspects } from "#lib/aspects.ts";
  import {
    ChevronDown,
    ExternalLink,
    Gamepad,
    Languages,
  } from "#lib/components/icons/index.ts";
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import ShortcutKeys from "#lib/components/ShortcutKeys.svelte";
  import Button from "#lib/components/ui/Button.svelte";
  import ChoiceTile from "#lib/components/ui/ChoiceTile.svelte";
  import Dropdown from "#lib/components/ui/Dropdown.svelte";
  import DropdownItem from "#lib/components/ui/DropdownItem.svelte";
  import Segmented from "#lib/components/ui/Segmented.svelte";
  import SettingGroup from "#lib/components/ui/SettingGroup.svelte";
  import SettingRow from "#lib/components/ui/SettingRow.svelte";
  import Switch from "#lib/components/ui/Switch.svelte";
  import { discordPresence } from "#lib/discordPresence.svelte.ts";
  import {
    DEFAULT_OVERLAY_SHORTCUT,
    shortcutFromEvent,
  } from "#lib/shortcut.ts";
  import { isMobileApp } from "#lib/mobileApp.ts";
  import { storage, type Settings } from "#lib/storage.svelte.ts";
  import { SiDiscord } from "@icons-pack/svelte-simple-icons";
  import { untrack } from "svelte";

  let online = $state(true);

  const languageSetting = $derived(storage.settings.language || AUTO_LOCALE);
  const automaticLanguage = $derived(
    t("settings.general.languageAutomatic", {
      name: localeName(resolveLocale(AUTO_LOCALE)),
    }),
  );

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

  const aspectOptions = $derived([
    { value: "", label: t("common.default") },
    ...aspects.map((aspect) => ({ value: aspect.value, label: aspect.name })),
  ]);

  const overlayOptions: { value: Settings["overlay"]; label: string }[] =
    $derived([
      { value: "default", label: t("common.default") },
      { value: "compact", label: t("common.compact") },
      { value: "overlay", label: t("common.overlay") },
    ]);

  let bindingShortcut = $state(false);

  function handleShortcutKeydown(e: KeyboardEvent) {
    if (!bindingShortcut) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.code === "Escape") {
      storage.updateSetting("overlayShortcut", DEFAULT_OVERLAY_SHORTCUT);
      bindingShortcut = false;
      return;
    }
    const shortcut = shortcutFromEvent(e);
    if (!shortcut) return;
    storage.updateSetting("overlayShortcut", shortcut);
    bindingShortcut = false;
  }

  const launchOptions: { value: Settings["launch"]; label: string }[] =
    $derived([
      { value: "newTab", label: t("settings.general.newTab") },
      { value: "currentTab", label: t("settings.general.currentTab") },
    ]);

  function updateAdsToggle(e: Event & { currentTarget: HTMLInputElement }) {
    storage.updateSetting("ads", e.currentTarget.checked);

    window.location.reload();
  }
</script>

{#snippet controlsPreview(value: string)}
  <div class="relative size-full bg-background" aria-hidden="true">
    {#if value === "default"}
      <div class="h-3 bg-card border-b border-input"></div>
      <div
        class="absolute inset-x-2 top-5 bottom-2 rounded-sm bg-input/40"
      ></div>
    {:else if value === "compact"}
      <div class="absolute inset-2 rounded-sm bg-input/40"></div>
      <div
        class="absolute top-3 right-3 h-2.5 w-7 rounded-sm bg-card border border-input"
      ></div>
    {:else}
      <div class="absolute inset-2 rounded-sm bg-input/40"></div>
      <div
        class="absolute top-2 right-2 bottom-2 w-1/3 rounded-sm bg-card border border-input p-1 flex flex-col gap-1"
      >
        <div class="h-1.5 w-3/4 rounded-full bg-foreground/80"></div>
        <div class="h-1.5 w-full rounded-full bg-input"></div>
        <div class="h-1.5 w-full rounded-full bg-input"></div>
      </div>
    {/if}
  </div>
{/snippet}

<svelte:window bind:online onkeydown={handleShortcutKeydown} />

<div class="flex flex-col gap-6">
  <SettingGroup title={t("settings.general.behavior")}>
    <SettingRow id="setting-language" layout="inline">
      {#snippet title()}{t("settings.general.language")}{/snippet}
      {#snippet description()}{t(
          "settings.general.languageDescription",
        )}{/snippet}
      <Dropdown align="end">
        {#snippet trigger()}
          <Languages size="16" class="shrink-0" />
          <span>
            {languageSetting === AUTO_LOCALE
              ? automaticLanguage
              : localeName(languageSetting)}
          </span>
          <ChevronDown size="16" class="shrink-0 text-muted" />
        {/snippet}
        {#snippet children(close)}
          <DropdownItem
            selected={languageSetting === AUTO_LOCALE}
            onclick={() => {
              storage.updateSetting("language", AUTO_LOCALE);
              close();
            }}
          >
            {automaticLanguage}
          </DropdownItem>
          {#each LOCALES as locale (locale.code)}
            <DropdownItem
              lang={locale.code}
              selected={languageSetting === locale.code}
              onclick={() => {
                storage.updateSetting("language", locale.code);
                close();
              }}
            >
              {locale.name}
            </DropdownItem>
          {/each}
        {/snippet}
      </Dropdown>
    </SettingRow>
    <SettingRow id="setting-library-mode" layout="inline">
      {#snippet title()}{t("settings.general.libraryMode")}{/snippet}
      {#snippet description()}{t(
          "settings.general.libraryModeDescription",
        )}{/snippet}
      <Switch
        aria-label={t("settings.general.libraryMode")}
        checked={storage.settings.libraryMode}
        onchange={(e) =>
          storage.updateSetting("libraryMode", e.currentTarget.checked)}
      />
    </SettingRow>
    <SettingRow id="setting-keep-screen-awake" layout="inline">
      {#snippet title()}{t("settings.general.keepScreenAwake")}{/snippet}
      {#snippet description()}
        {t("settings.general.keepScreenAwakeDescription")}
      {/snippet}
      <Switch
        aria-label={t("settings.general.keepScreenAwake")}
        checked={storage.settings.keepAwake}
        onchange={(e) =>
          storage.updateSetting("keepAwake", e.currentTarget.checked)}
      />
    </SettingRow>
    {#if !isMobileApp()}
      <SettingRow id="setting-launch-mode">
        {#snippet title()}{t("settings.general.launchMode")}{/snippet}
        {#snippet description()}
          <Obfuscate text={t("settings.general.openGamesInANew")} />
        {/snippet}
        <Segmented
          options={launchOptions}
          value={storage.settings.launch}
          onchange={(value) => storage.updateSetting("launch", value)}
        />
      </SettingRow>
    {/if}
  </SettingGroup>

  <SettingGroup title={t("settings.general.playing")}>
    <SettingRow id="setting-aspect-ratio">
      {#snippet title()}{t("settings.general.aspectRatio")}{/snippet}
      {#snippet description()}
        <Obfuscate text={t("settings.general.changeTheSizeInWhich")} />
      {/snippet}
      <Segmented
        options={aspectOptions}
        value={storage.settings.aspect}
        onchange={(value) => storage.updateSetting("aspect", value)}
      />
    </SettingRow>
    <SettingRow id="setting-game-controls" layout="wide">
      {#snippet title()}<Obfuscate
          text={t("settings.general.gameControls")}
        />{/snippet}
      {#snippet description()}
        <Obfuscate text={t("settings.general.changeTheInGameControls")} />
      {/snippet}
      <div class="grid grid-cols-3 gap-2 w-full md:w-96">
        {#each overlayOptions as option (option.value)}
          <ChoiceTile
            active={storage.settings.overlay === option.value}
            onclick={() => storage.updateSetting("overlay", option.value)}
          >
            {#snippet preview()}{@render controlsPreview(
                option.value,
              )}{/snippet}
            {#snippet label()}{option.label}{/snippet}
          </ChoiceTile>
        {/each}
      </div>
    </SettingRow>
    {#if storage.settings.overlay === "overlay"}
      <SettingRow id="setting-overlay-shortcut">
        {#snippet title()}{t("settings.general.overlayShortcut")}{/snippet}
        {#snippet description()}
          {#if bindingShortcut}
            {t("settings.general.overlayShortcutBinding")}
          {:else}
            {t("settings.general.overlayShortcutDescription")}
          {/if}
        {/snippet}
        <Button
          variant="outline"
          data-active={bindingShortcut}
          onclick={() => (bindingShortcut = !bindingShortcut)}
          onblur={() => (bindingShortcut = false)}
          aria-label={t("settings.general.changeOverlayShortcut")}
          class="outline-none"
        >
          {#if bindingShortcut}
            <span>{t("settings.general.pressKeys")}</span>
          {:else}
            <ShortcutKeys shortcut={storage.settings.overlayShortcut} />
          {/if}
        </Button>
      </SettingRow>
    {/if}
  </SettingGroup>

  {#if discordPresence.configured}
    <SettingGroup id="setting-discord" title="Discord">
      <div
        data-offline={!online}
        class="p-4 flex flex-col md:flex-row gap-4 transition-opacity data-[offline=true]:opacity-50 data-[offline=true]:pointer-events-none"
      >
        <div class="flex-1 min-w-0 flex flex-col justify-between gap-4">
          <div class="flex items-start justify-between gap-4 [&>input]:mt-0.5">
            <div class="min-w-0 flex flex-col gap-0.5">
              <p class="font-medium">
                {t("settings.general.discordRichPresence")}
              </p>
              <p class="text-muted">
                <Obfuscate text={t("settings.general.showYourActiveGameOn")} />
              </p>
            </div>
            {#if discordPresence.connected}
              <Switch
                aria-label={t("settings.general.discordRichPresence")}
                checked={storage.settings.discordPresence}
                disabled={!online}
                class={!online ? "disabled:opacity-100" : ""}
                onchange={(e) =>
                  storage.updateSetting(
                    "discordPresence",
                    e.currentTarget.checked,
                  )}
              />
            {:else}
              <Button
                href="/api/discord/login"
                data-sveltekit-reload
                disabled={!online}
                class="shrink-0 {!online ? 'disabled:opacity-100' : ''}"
              >
                <SiDiscord size={16} />
                <span>{t("settings.general.connectDiscord")}</span>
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
                {t("settings.general.disconnect")}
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
            <span class="font-semibold">{t("settings.general.playing")}</span>
            {#if discordPresence.connected && !storage.settings.discordPresence}
              <span>{t("common.disabled")}</span>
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
            <span>{t("settings.general.playOnObsidian")}</span>
            <ExternalLink size="12" />
          </div>
        </div>
      </div>
    </SettingGroup>
  {/if}

  {#if isAdDomain()}
    <SettingGroup title={t("settings.general.support")}>
      <SettingRow
        id="setting-show-ads"
        layout="inline"
        data-offline={!online}
        class="transition-opacity data-[offline=true]:opacity-50 data-[offline=true]:pointer-events-none"
      >
        {#snippet title()}{t("settings.general.showAds")}{/snippet}
        {#snippet description()}{t(
            "settings.general.showAdsDescription",
          )}{/snippet}
        <Switch
          aria-label={t("settings.general.showAds")}
          checked={storage.settings.ads}
          disabled={!online}
          class={!online ? "disabled:opacity-100" : ""}
          onchange={updateAdsToggle}
        />
      </SettingRow>
    </SettingGroup>
  {/if}
</div>
