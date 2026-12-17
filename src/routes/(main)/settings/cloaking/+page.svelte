<script lang="ts">
  import { t } from "#lib/i18n.svelte.ts";
  import Logo from "#lib/assets/logo.svelte";
  import KenneyKeyboardIcon from "#lib/components/KenneyKeyboardIcon.svelte";
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import Button from "#lib/components/ui/Button.svelte";
  import ChoiceTile from "#lib/components/ui/ChoiceTile.svelte";
  import Input from "#lib/components/ui/Input.svelte";
  import SettingGroup from "#lib/components/ui/SettingGroup.svelte";
  import SettingRow from "#lib/components/ui/SettingRow.svelte";
  import Switch from "#lib/components/ui/Switch.svelte";
  import { storage } from "#lib/storage.svelte.ts";

  function setMask(title: string, icon: string) {
    storage.updateSetting("maskTitle", title);
    storage.updateSetting("maskIcon", icon);
  }

  const maskTemplates = [
    {
      title: "Google",
      icon: "https://www.google.com/favicon.ico",
      preview: "/assets/masks/google.ico",
    },
    {
      title: "Wikipedia",
      icon: "https://www.wikipedia.org/static/favicon/wikipedia.ico",
      preview: "/assets/masks/wikipedia.ico",
    },
    {
      title: "Canvas",
      icon: "https://du11hjcvx0uqb.cloudfront.net/dist/images/favicon-e10d657a73.ico",
      preview: "/assets/masks/canvas.ico",
    },
    {
      title: "Google Classroom",
      icon: "https://ssl.gstatic.com/classroom/ic_product_classroom_144.png",
      preview: "/assets/masks/classroom.png",
    },
    {
      title: "Khan Academy",
      icon: "https://www.khanacademy.org/favicon.ico",
      preview: "/assets/masks/khan-academy.ico",
    },
  ];

  let binding = $state(false);

  function handleKeydown(e: KeyboardEvent) {
    if (!binding) return;

    e.preventDefault();
    e.stopPropagation();

    if (e.key === "Escape") {
      storage.updateSetting("panicKey", "");
      binding = false;
      return;
    }

    storage.updateSetting("panicKey", e.code);
    binding = false;
  }

  function aboutBlankCloak() {
    const currentURL = window.location.href;
    const win = window.open("about:blank", "_blank");

    if (win) {
      win.document.write(
        `<body style="margin:0"><iframe src="${currentURL}" style="width:100vw;height:100vh;border:none;display:block"></iframe></body>`,
      );
      win.document.close();
    }

    window.location.replace("about:blank");
  }
</script>

<svelte:window onkeydown={handleKeydown} />

{#snippet tabPreview(icon: string | null | undefined, title: string)}
  <div class="size-full bg-background flex items-end px-2" aria-hidden="true">
    <div
      class="w-full h-9 rounded-t-lg bg-card border border-b-0 border-border px-2 flex items-center gap-1.5 min-w-0"
    >
      {#if icon}
        <img
          draggable="false"
          alt=""
          src={icon}
          class="size-3.5 object-contain shrink-0"
        />
      {:else}
        <Logo class="size-3.5 shrink-0" />
      {/if}
      <span class="text-[11px] truncate">{title}</span>
    </div>
  </div>
{/snippet}

<div class="flex flex-col gap-6">
  <SettingGroup title={t("settings.cloaking.tab")}>
    <SettingRow id="setting-tab-mask" layout="stacked">
      {#snippet title()}<Obfuscate
          text={t("settings.cloaking.tabMask")}
        />{/snippet}
      {#snippet description()}<Obfuscate
          text={t("settings.cloaking.disguiseYourTab")}
        />{/snippet}
      <div
        class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2"
        role="group"
      >
        <ChoiceTile
          active={storage.settings.maskTitle === "" &&
            storage.settings.maskIcon === ""}
          onclick={() => setMask("", "")}
        >
          {#snippet preview()}
            {@render tabPreview(null, "Obsidian")}
          {/snippet}
          {#snippet label()}{t("settings.cloaking.none")}{/snippet}
        </ChoiceTile>
        {#each maskTemplates as mask (mask.title)}
          <ChoiceTile
            active={storage.settings.maskTitle === mask.title &&
              storage.settings.maskIcon === mask.icon}
            onclick={() => setMask(mask.title, mask.icon)}
          >
            {#snippet preview()}
              {@render tabPreview(mask.preview, mask.title)}
            {/snippet}
            {#snippet label()}{mask.title}{/snippet}
          </ChoiceTile>
        {/each}
      </div>
    </SettingRow>
    <SettingRow id="setting-custom-mask" layout="wide">
      {#snippet title()}{t("settings.cloaking.custom")}{/snippet}
      {#snippet description()}{t(
          "settings.cloaking.customDescription",
        )}{/snippet}
      <div class="w-full md:max-w-md flex flex-col sm:flex-row gap-2">
        <Input
          value={storage.settings.maskTitle}
          oninput={(e) =>
            storage.updateSetting("maskTitle", e.currentTarget.value)}
          placeholder={t("common.title")}
        />
        <Input
          value={storage.settings.maskIcon}
          oninput={(e) =>
            storage.updateSetting("maskIcon", e.currentTarget.value)}
          placeholder={t("settings.cloaking.icon")}
        />
      </div>
    </SettingRow>
    <SettingRow id="setting-auto-mask" layout="inline">
      {#snippet title()}<Obfuscate
          text={t("settings.cloaking.autoMask")}
        />{/snippet}
      {#snippet description()}
        <Obfuscate text={t("settings.cloaking.applyTabMaskingOnAnother")} />
      {/snippet}
      <Switch
        aria-label={t("settings.cloaking.autoMask")}
        checked={storage.settings.autoMask}
        onchange={(e) =>
          storage.updateSetting("autoMask", e.currentTarget.checked)}
        disabled={!storage.settings.maskTitle && !storage.settings.maskIcon}
      />
    </SettingRow>
  </SettingGroup>

  <SettingGroup title={t("settings.cloaking.protection")}>
    <SettingRow id="setting-panic-key" layout="wide">
      {#snippet title()}<Obfuscate
          text={t("settings.cloaking.panicKey")}
        />{/snippet}
      {#snippet description()}
        <Obfuscate
          text={t("settings.cloaking.quicklyRedirectToAnotherWebsite")}
        />
      {/snippet}
      <div class="w-full md:max-w-md flex items-center gap-2">
        <Button
          size={binding || storage.settings.panicKey.length === 0
            ? "default"
            : "icon"}
          variant="outline"
          onclick={() => (binding = true)}
          class="outline-none shrink-0"
        >
          {#if binding}
            <span>
              <Obfuscate text={t("settings.cloaking.waitingForKey")} />
            </span>
          {:else if storage.settings.panicKey.length > 0}
            <KenneyKeyboardIcon key={storage.settings.panicKey} />
          {:else}
            <Obfuscate text={t("settings.cloaking.chooseKey")} />
          {/if}
        </Button>
        <Input
          class="min-w-0 flex-1"
          value={storage.settings.panicURL}
          oninput={(e) =>
            storage.updateSetting("panicURL", e.currentTarget.value)}
          placeholder={t("settings.cloaking.url")}
        />
      </div>
    </SettingRow>
    <SettingRow id="setting-close-prevention" layout="inline">
      {#snippet title()}<Obfuscate
          text={t("settings.cloaking.closePrevention")}
        />{/snippet}
      {#snippet description()}
        <Obfuscate text={t("settings.cloaking.preventTheTabFromBeing")} />
      {/snippet}
      <Switch
        aria-label={t("settings.cloaking.closePrevention")}
        checked={storage.settings.closePrevention}
        onchange={(e) =>
          storage.updateSetting("closePrevention", e.currentTarget.checked)}
      />
    </SettingRow>
    <SettingRow id="setting-about-blank-cloak" layout="inline">
      {#snippet title()}<Obfuscate
          text={t("settings.cloaking.aboutBlankCloak")}
        />{/snippet}
      {#snippet description()}
        <Obfuscate text={t("settings.cloaking.openObsidianInAnAbout")} />
      {/snippet}
      <Button variant="outline" onclick={aboutBlankCloak}>
        <Obfuscate text={t("common.open")} />
      </Button>
    </SettingRow>
  </SettingGroup>
</div>
