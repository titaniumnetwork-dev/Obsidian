<script>
  import { SearchX } from "#lib/components/icons";
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import { openLink } from "#lib/links.js";
  import { SiDiscord } from "@icons-pack/svelte-simple-icons";
  import Button from "./Button.svelte";

  let {
    title = "No results found",
    description,
    discord = false,
    action,
  } = $props();
</script>

<div
  class="flex flex-col gap-4 h-full w-full justify-center items-center px-4 py-8"
>
  <div class="flex flex-col gap-2 max-w-sm items-center">
    <SearchX class="mb-2" size="32" />
    <p class="text-base font-medium text-center">
      <Obfuscate text={title} />
    </p>
    {#if description}
      <p class="text-muted text-sm text-center text-balance">
        <Obfuscate text={description} />
      </p>
    {/if}
  </div>
  {#if discord}
    <Button onclick={() => openLink("discord")}>
      <SiDiscord title="" size="16" />
      <span><Obfuscate text="Join Discord Server" /></span>
    </Button>
  {/if}
  {@render action?.()}
</div>
