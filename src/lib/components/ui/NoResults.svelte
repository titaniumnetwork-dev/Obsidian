<script lang="ts">
  import { t } from "#lib/i18n.svelte.ts";
  import type { Snippet } from "svelte";
  import { SearchX } from "#lib/components/icons/index.ts";
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import { openLink } from "#lib/links.ts";
  import { SiDiscord } from "@icons-pack/svelte-simple-icons";
  import Button from "./Button.svelte";

  let {
    title,
    description,
    discord = false,
    action,
  }: {
    title?: string;
    description?: string;
    discord?: boolean;
    action?: Snippet;
  } = $props();
</script>

<div
  class="flex flex-col gap-4 h-full w-full justify-center items-center px-4 py-8"
>
  <div class="flex flex-col gap-2 max-w-sm items-center">
    <SearchX class="mb-2" size="32" />
    <p class="text-base font-medium text-center">
      <Obfuscate text={title ?? t("ui.noResults")} />
    </p>
    {#if description}
      <p class="text-muted text-sm text-center text-balance">
        <Obfuscate text={description} />
      </p>
    {/if}
  </div>
  {#if discord}
    <Button onclick={() => openLink("discord")}>
      <SiDiscord title="" size={16} />
      <span><Obfuscate text={t("ui.joinDiscordServer")} /></span>
    </Button>
  {/if}
  {@render action?.()}
</div>
