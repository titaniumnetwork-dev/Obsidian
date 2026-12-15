<script>
  import { Key, Sparkles } from "#lib/components/icons";
  import Button from "#lib/components/ui/Button.svelte";
  import Card from "#lib/components/ui/Card.svelte";
  import { storage } from "#lib/storage.svelte";
  import { themes } from "#lib/themes";
  import { goto } from "$app/navigation";
  import { onMount } from "svelte";
  import { toast } from "svelte-sonner";

  let editor = $state.raw(null);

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

  function unlockTruffle() {
    if (!storage.hiddenThemes.includes("Truffle")) {
      storage.addHiddenTheme("Truffle");
      storage.updateTheme("Truffle");
      toast("Theme Unlocked", {
        description: "You unlocked the Truffle theme!",
        position: "bottom-center",
        icon: Sparkles,
        action: {
          label: "Settings",
          onClick: () => goto("/settings/appearance"),
        },
      });
    }
  }

  const unlockedHiddenThemes = $derived(
    themes
      .filter((theme) => theme.hidden)
      .filter((theme) => storage.hiddenThemes.includes(theme.id ?? theme.name))
      .length,
  );
  const allHiddenThemes = $derived(
    themes.filter((theme) => theme.hidden).length,
  );

  const roundings = ["Sharp", "Default", "Soft"];
</script>

<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
  <Card size="sm">
    <div class="flex justify-between">
      <div>
        <p class="font-medium">Themes</p>
        <p class="text-sm text-muted">Change the look of Obsidian</p>
      </div>
      {#if !storage.hiddenThemes.includes("Truffle")}
        <button
          onclick={unlockTruffle}
          class="cursor-pointer h-fit"
          aria-label="Secret Key"
        >
          <Key class="text-muted" size="16" />
        </button>
      {/if}
    </div>
    <div class="flex flex-wrap gap-2">
      {#each themes as theme}
        {#if !theme.hidden}
          {@const themeKey = theme.id ?? theme.name}
          <Button
            variant="ghost"
            onclick={() => storage.updateTheme(themeKey)}
            data-active={storage.theme === themeKey}
            aria-pressed={storage.theme === themeKey}
            class="data-[active=true]:bg-secondary border border-border"
          >
            <div
              style={"background: " + theme.primary}
              class="h-4 w-4 rounded-full border border-input shrink-0"
            ></div>
            <span>{theme.name}</span>
          </Button>
        {/if}
      {/each}
    </div>
    {#if storage.hiddenThemes.length > 0}
      <div>
        <p class="font-medium">
          Hidden Themes ({unlockedHiddenThemes}/{allHiddenThemes})
        </p>
        <p class="text-sm text-muted">
          Search around the site for these secret themes
        </p>
      </div>
      <div class="flex flex-wrap gap-2">
        {#each themes as theme}
          {@const themeKey = theme.id ?? theme.name}
          {#if theme.hidden && storage.hiddenThemes.includes(themeKey)}
            <Button
              variant="ghost"
              onclick={() => storage.updateTheme(themeKey)}
              data-active={storage.theme === themeKey}
              aria-pressed={storage.theme === themeKey}
              class="data-[active=true]:bg-secondary border border-border"
            >
              <div
                style={"background: " + theme.primary}
                class="h-4 w-4 rounded-full border border-input shrink-0"
              ></div>
              <span>{theme.name}</span>
            </Button>
          {/if}
        {/each}
      </div>
    {/if}
  </Card>
  <Card size="sm">
    <div>
      <p class="font-medium">Cards</p>
      <p class="text-sm text-muted">Change the card style to your liking</p>
    </div>
    <div class="grid grid-cols-3 gap-2">
      <Button
        variant="ghost"
        aria-label="Compact Cards"
        onclick={() => storage.updateSetting("cards", "compact")}
        data-active={storage.settings.cards === "compact"}
        aria-pressed={storage.settings.cards === "compact"}
        class="data-[active=true]:bg-secondary border border-border h-auto py-3 px-2 flex flex-col items-center justify-between gap-2.5"
      >
        <div class="h-16 flex items-center justify-center">
          <div class="size-10 rounded-md bg-input/30 border border-input"></div>
        </div>
        <span class="text-xs">Compact</span>
      </Button>
      <Button
        variant="ghost"
        aria-label="Default Cards"
        onclick={() => storage.updateSetting("cards", "default")}
        data-active={storage.settings.cards === "default"}
        aria-pressed={storage.settings.cards === "default"}
        class="data-[active=true]:bg-secondary border border-border h-auto py-3 px-2 flex flex-col items-center justify-between gap-2.5"
      >
        <div class="h-16 flex flex-col items-center justify-center gap-1.5">
          <div
            class="w-8 aspect-2/3 rounded-md bg-input/30 border border-input"
          ></div>
          <div class="w-8 h-1.5 rounded-full bg-input"></div>
        </div>
        <span class="text-xs">Default</span>
      </Button>
      <Button
        variant="ghost"
        aria-label="Showcase Cards"
        onclick={() => storage.updateSetting("cards", "showcase")}
        data-active={storage.settings.cards === "showcase"}
        aria-pressed={storage.settings.cards === "showcase"}
        class="data-[active=true]:bg-secondary border border-border h-auto py-3 px-2 flex flex-col items-center justify-between gap-2.5"
      >
        <div class="h-16 flex items-center justify-center">
          <div
            class="rounded-sm border border-input bg-card p-1 flex flex-col items-center gap-1"
          >
            <div
              class="w-7 aspect-2/3 rounded-xs bg-input/30 border border-input"
            ></div>
            <div class="w-7 h-1 rounded-full bg-input"></div>
          </div>
        </div>
        <span class="text-xs">Showcase</span>
      </Button>
    </div>
  </Card>
  <Card size="sm">
    <div>
      <p class="font-medium">Rounding</p>
      <p class="text-sm text-muted">Change the rounding of everything</p>
    </div>
    <div class="flex flex-wrap gap-2">
      {#each roundings as rounding}
        <Button
          variant="ghost"
          onclick={() => storage.updateRounding(rounding)}
          data-active={storage.rounding === rounding}
          aria-pressed={storage.rounding === rounding}
          class="data-[active=true]:bg-secondary border border-border"
        >
          <span>{rounding}</span>
        </Button>
      {/each}
    </div>
  </Card>
  <Card size="sm" class="min-w-0">
    <div>
      <p class="font-medium">Custom CSS</p>
      <p class="text-sm text-muted">Ultimate customizability</p>
    </div>
    <div
      class="editor-container w-full min-w-0 min-h-64 rounded-lg overflow-hidden border border-border bg-card"
    >
      {#if editor}
        <editor.Component
          theme={editor.theme}
          extensions={editor.extensions}
          lineWrapping={true}
          onchange={(value) => storage.updateSetting("customCSS", value)}
          value={storage.settings.customCSS}
          lang={editor.lang}
        />
      {/if}
    </div>
  </Card>
</div>
