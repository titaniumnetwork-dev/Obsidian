<script lang="ts">
  import { t, type MessageKey } from "#lib/i18n.svelte.ts";
  import { unlockTheme } from "#lib/unlockTheme.ts";
  import {
    Check,
    Key,
    Moon,
    Sparkles,
    Sun,
  } from "#lib/components/icons/index.ts";
  import ChoiceTile from "#lib/components/ui/ChoiceTile.svelte";
  import SettingGroup from "#lib/components/ui/SettingGroup.svelte";
  import SettingRow from "#lib/components/ui/SettingRow.svelte";
  import Switch from "#lib/components/ui/Switch.svelte";
  import { storage } from "#lib/storage.svelte.ts";
  import { themes, type Theme } from "#lib/themes.ts";
  import type { ComponentProps } from "svelte";
  import { onMount } from "svelte";
  import type CodeMirror from "svelte-codemirror-editor";

  type CodeMirrorProps = ComponentProps<typeof CodeMirror>;

  interface CssEditor {
    Component: typeof CodeMirror;
    theme: CodeMirrorProps["theme"];
    extensions: CodeMirrorProps["extensions"];
    lang: CodeMirrorProps["lang"];
  }

  let editor = $state.raw<CssEditor | null>(null);

  onMount(() => {
    let active = true;

    (async () => {
      const [
        { css },
        { HighlightStyle, syntaxHighlighting },
        { EditorView },
        { tags: t },
        { color },
        { default: CodeMirror },
      ] = await Promise.all([
        import("@codemirror/lang-css"),
        import("@codemirror/language"),
        import("@codemirror/view"),
        import("@lezer/highlight"),
        import("@uiw/codemirror-extensions-color"),
        import("svelte-codemirror-editor"),
      ]);

      if (!active) return;

      const disableGrammarly = EditorView.contentAttributes.of({
        "data-gramm": "false",
      });

      const customTheme = EditorView.theme({
        "&": {
          color: "var(--theme-foreground)",
          backgroundColor: "var(--theme-secondary)",
          height: "16rem",
        },
        ".cm-scroller": {
          overflow: "auto",
          padding: "0.25rem",
        },
        ".cm-content": {
          caretColor: "var(--theme-foreground)",
        },
        ".cm-cursor, .cm-dropCursor": {
          borderLeftColor: "var(--theme-foreground)",
        },
        "&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection":
          { backgroundColor: "Highlight" },
        ".cm-selectionMatch": {
          backgroundColor: "Highlight",
        },
        ".cm-activeLine": { backgroundColor: "transparent" },
        ".cm-gutters": {
          backgroundColor: "var(--theme-secondary)",
          color: "var(--theme-muted)",
          border: "none",
        },
        ".cm-activeLineGutter": {
          backgroundColor: "var(--theme-secondary)",
        },
        ".cm-foldPlaceholder": {
          backgroundColor: "transparent",
          border: "none",
          color: "var(--theme-foreground)",
        },
        ".cm-tooltip": {
          border: "1px solid var(--theme-border)",
          backgroundColor: "var(--theme-secondary)",
          borderRadius: "0.75rem",
          overflow: "hidden",
          color: "var(--theme-foreground)",
        },
        ".cm-completionLabel": {
          color: "var(--theme-foreground)",
        },
        ".cm-completionMatchedText": {
          textDecoration: "none",
          color: "var(--theme-foreground)",
        },
        ".cm-tooltip-autocomplete > ul > li": {
          padding: "6px 8px !important",
        },
        ".cm-tooltip-autocomplete > ul > li[aria-selected]": {
          backgroundColor: "var(--theme-input)",
        },
        ".cm-lineNumbers .cm-gutterElement": {
          minWidth: "24px",
        },
        ".cm-completionIcon": { display: "none" },
      });

      const highlighting = HighlightStyle.define([
        {
          tag: [t.keyword, t.function(t.variableName), t.tagName, t.heading],
          color: "var(--theme-primary)",
        },
        {
          tag: [t.string, t.className, t.constant(t.name), t.attributeName],
          color: "var(--theme-muted)",
        },
        {
          tag: [t.name, t.propertyName, t.operator, t.punctuation],
          color: "var(--theme-foreground)",
        },
        {
          tag: [t.comment, t.meta],
          color: "color-mix(in oklab, var(--theme-muted) 60%, transparent)",
        },
        {
          tag: t.invalid,
          color: "red",
          textDecoration: "underline wavy",
        },
      ]);

      const customSyntaxTheme = syntaxHighlighting(highlighting);

      editor = {
        Component: CodeMirror,
        theme: [customTheme, customSyntaxTheme],
        extensions: [color, disableGrammarly],
        lang: css(),
      };
    })().catch((err) => {
      console.error("Failed to load CSS editor:", err);
    });

    return () => {
      active = false;
    };
  });

  const hiddenThemeCount = themes.filter((theme) => theme.hidden).length;

  const themeLabels: Record<string, MessageKey> = {
    Automatic: "settings.appearance.themeAutomatic",
    Dark: "settings.appearance.themeDark",
    Light: "settings.appearance.themeLight",
  };

  function themeLabel(name: string) {
    const key = themeLabels[name];
    return key ? t(key) : name;
  }

  function themeValue(theme: Theme) {
    if (!theme.flavors) return theme.id ?? theme.name;
    return theme.flavors.includes(storage.theme)
      ? storage.theme
      : theme.flavors[0];
  }

  const flavors = themes.find((theme) => theme.flavors)?.flavors ?? [];

  const roundings = ["Sharp", "Default", "Soft"];
  const roundingLabels: Record<string, MessageKey> = {
    Sharp: "settings.appearance.sharp",
    Default: "common.default",
    Soft: "settings.appearance.soft",
  };

  const cardStyles = $derived([
    { value: "compact", label: t("common.compact") },
    { value: "default", label: t("common.default") },
    { value: "showcase", label: t("settings.appearance.showcase") },
  ]);

  const visibleThemes = $derived(themes.filter((theme) => !theme.hidden));
  const unlockedThemes = $derived(
    themes.filter(
      (theme) =>
        theme.hidden && storage.hiddenThemes.includes(theme.id ?? theme.name),
    ),
  );
</script>

{#snippet flavorPicker()}
  <div
    role="group"
    aria-label={t("settings.appearance.flavor")}
    class="grid grid-cols-4 size-full"
  >
    {#each flavors as flavor (flavor)}
      {const flavorName = $derived(flavor.replace("Catppuccin ", ""))}
      <button
        type="button"
        data-theme={flavor}
        aria-label={flavorName}
        title={flavorName}
        aria-pressed={storage.theme === flavor}
        onclick={() => storage.updateTheme(flavor)}
        class="bg-background flex flex-col justify-end gap-1 p-1.5 cursor-pointer relative"
      >
        {#if storage.theme === flavor}
          <span
            class="absolute top-1.5 right-1.5 size-3.5 rounded-full bg-primary text-primary-foreground flex items-center justify-center"
          >
            <Check size="9" />
          </span>
        {/if}
        <span class="h-1.5 w-3/4 rounded-full bg-foreground/80"></span>
        <span class="h-2.5 w-full rounded-full bg-primary"></span>
      </button>
    {/each}
  </div>
{/snippet}

{#snippet themeGrid(list: Theme[])}
  <div
    class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-2"
  >
    {#each list as theme (theme.id ?? theme.name)}
      {const themeKey = $derived(themeValue(theme))}
      <ChoiceTile
        active={storage.theme === themeKey}
        onclick={() => storage.updateTheme(themeKey)}
        actions={theme.flavors ? flavorPicker : undefined}
      >
        {#snippet preview()}
          {#if theme.auto}
            <div
              data-theme={storage.prefersDark ? "Dark" : "Light"}
              class="size-full bg-background flex items-center justify-center text-foreground"
              aria-hidden="true"
            >
              {#if storage.prefersDark}
                <Moon size="20" />
              {:else}
                <Sun size="20" />
              {/if}
            </div>
          {:else}
            <div
              data-theme={themeKey}
              class="size-full bg-background flex gap-1 p-1.5"
              aria-hidden="true"
            >
              <div class="w-4 rounded-sm bg-card"></div>
              <div
                class="flex-1 rounded-sm bg-card p-2 flex flex-col justify-between"
              >
                <div class="h-1.5 w-3/4 rounded-full bg-foreground/80"></div>
                <div class="h-1.5 w-1/2 rounded-full bg-muted/50"></div>
                <div class="h-2.5 w-9 rounded-full bg-primary"></div>
              </div>
            </div>
          {/if}
        {/snippet}
        {#snippet label()}{themeLabel(theme.name)}{/snippet}
        {#snippet badge()}
          {#if theme.hidden}
            <Sparkles
              size="12"
              class="shrink-0 text-primary"
              aria-label={t("settings.appearance.secretTheme")}
            />
          {/if}
        {/snippet}
      </ChoiceTile>
    {/each}
  </div>
{/snippet}

{#snippet cardPreview(value: string)}
  <div class="size-full bg-background flex items-center justify-center">
    {#if value === "compact"}
      <div class="size-9 rounded-md bg-input/40 border border-input"></div>
    {:else if value === "default"}
      <div class="flex flex-col items-center gap-1.5">
        <div
          class="w-7 aspect-2/3 rounded-md bg-input/40 border border-input"
        ></div>
        <div class="w-7 h-1.5 rounded-full bg-input"></div>
      </div>
    {:else}
      <div
        class="rounded-sm border border-input bg-card p-1 flex flex-col items-center gap-1"
      >
        <div
          class="w-6 aspect-2/3 rounded-xs bg-input/40 border border-input"
        ></div>
        <div class="w-6 h-1 rounded-full bg-input"></div>
      </div>
    {/if}
  </div>
{/snippet}

<div class="flex flex-col gap-6">
  <SettingGroup title={t("settings.appearance.look")}>
    <SettingRow id="setting-themes" layout="stacked">
      {#snippet title()}
        <span class="flex items-center gap-2">
          {t("settings.appearance.themes")}
          {#if !storage.hiddenThemes.includes("Truffle")}
            <button
              onclick={() => unlockTheme("Truffle")}
              class="cursor-pointer"
              aria-label={t("settings.appearance.secretKey")}
            >
              <Key class="text-muted" size="14" />
            </button>
          {/if}
        </span>
      {/snippet}
      {#snippet description()}
        {unlockedThemes.length > 0
          ? t("settings.appearance.themesDescriptionFound", {
              found: unlockedThemes.length,
              total: hiddenThemeCount,
            })
          : t("settings.appearance.themesDescription")}
      {/snippet}
      {@render themeGrid([...visibleThemes, ...unlockedThemes])}
    </SettingRow>
    <SettingRow id="setting-rounding" layout="wide">
      {#snippet title()}{t("settings.appearance.rounding")}{/snippet}
      {#snippet description()}{t(
          "settings.appearance.roundingDescription",
        )}{/snippet}
      <div class="grid grid-cols-3 gap-2 w-full md:w-96">
        {#each roundings as rounding (rounding)}
          <ChoiceTile
            active={storage.rounding === rounding}
            onclick={() => storage.updateRounding(rounding)}
          >
            {#snippet preview()}
              <div
                data-rounding={rounding}
                class="size-full bg-background pt-4 pl-5"
                aria-hidden="true"
              >
                <div
                  class="size-full rounded-tl-2xl border-t-2 border-l-2 border-input bg-card"
                ></div>
              </div>
            {/snippet}
            {#snippet label()}{t(roundingLabels[rounding])}{/snippet}
          </ChoiceTile>
        {/each}
      </div>
    </SettingRow>
  </SettingGroup>

  <SettingGroup title={t("common.library")}>
    <SettingRow id="setting-cards" layout="wide">
      {#snippet title()}{t("settings.appearance.cards")}{/snippet}
      {#snippet description()}{t(
          "settings.appearance.cardsDescription",
        )}{/snippet}
      <div class="grid grid-cols-3 gap-2 w-full md:w-96">
        {#each cardStyles as style (style.value)}
          <ChoiceTile
            active={storage.settings.cards === style.value}
            onclick={() => storage.updateSetting("cards", style.value)}
          >
            {#snippet preview()}{@render cardPreview(style.value)}{/snippet}
            {#snippet label()}{style.label}{/snippet}
          </ChoiceTile>
        {/each}
      </div>
    </SettingRow>
    <SettingRow id="setting-favorites-on-top" layout="inline">
      {#snippet title()}{t("settings.appearance.favoritesOnTop")}{/snippet}
      {#snippet description()}
        {t("settings.appearance.favoritesOnTopDescription")}
      {/snippet}
      <Switch
        aria-label={t("settings.appearance.favoritesOnTop")}
        checked={storage.settings.libraryFavoritesFirst}
        onchange={(e) =>
          storage.updateSetting(
            "libraryFavoritesFirst",
            e.currentTarget.checked,
          )}
      />
    </SettingRow>
  </SettingGroup>

  <SettingGroup title={t("settings.appearance.advanced")}>
    <SettingRow id="setting-custom-css" layout="stacked">
      {#snippet title()}{t("settings.appearance.customCss")}{/snippet}
      {#snippet description()}{t(
          "settings.appearance.customCssDescription",
        )}{/snippet}
      <div
        class="editor-container w-full min-w-0 min-h-64 rounded-lg overflow-hidden border border-border bg-card"
      >
        {#if editor}
          <editor.Component
            theme={editor.theme}
            extensions={editor.extensions}
            lineWrapping={true}
            onchange={(value: string) =>
              storage.updateSetting("customCSS", value)}
            value={storage.settings.customCSS}
            lang={editor.lang}
          />
        {/if}
      </div>
    </SettingRow>
  </SettingGroup>
</div>
