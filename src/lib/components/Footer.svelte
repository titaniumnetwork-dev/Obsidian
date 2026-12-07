<script>
  import Logo from "#lib/assets/logo.svelte";
  import { Sparkles } from "#lib/components/icons";
  import { links } from "#lib/links";
  import { storage } from "#lib/storage.svelte";
  import { goto } from "$app/navigation";
  import {
    SiDiscord,
    SiGithub,
    SiTiktok,
    SiYoutube,
  } from "@icons-pack/svelte-simple-icons";
  import { toast } from "svelte-sonner";

  function logoPressed() {
    if (!storage.hiddenThemes.includes("Lime")) {
      storage.addHiddenTheme("Lime");
      storage.updateTheme("Lime");
      toast("Theme Unlocked", {
        description: "You unlocked the Lime theme!",
        position: "bottom-center",
        icon: Sparkles,
        action: {
          label: "Settings",
          onClick: () => goto("/settings/appearance"),
        },
      });
    }
  }
</script>

{#snippet socialIcons()}
  <div class="flex items-center gap-5 md:gap-6 md:mx-2">
    <a class="text-muted hover:underline" href={links.github}>
      <SiGithub title="Github" size="16" />
    </a>
    <a class="text-muted hover:underline" href={links.discord}>
      <SiDiscord title="Discord" size="16" />
    </a>
    <a class="text-muted hover:underline" href={links.youtube}>
      <SiYoutube title="YouTube" size="16" />
    </a>
    <a class="text-muted hover:underline" href={links.tiktok}>
      <SiTiktok title="TikTok" size="16" />
    </a>
    <!--
    <a class="text-muted hover:underline" href={links.patreon}>
      <SiPatreon title="Patreon" size="16" />
    </a>
    -->
  </div>
{/snippet}

<footer
  class="footer mb-4 mx-4 mt-auto flex flex-col md:flex-row md:items-center gap-4 justify-between pt-10 md:pt-16 text-sm"
>
  <div class="flex items-center justify-between gap-4 shrink-0">
    <div class="flex items-center gap-2 shrink-0">
      <Logo onpointerdown={logoPressed} class="size-6" />
      <p>Obsidian {new Date().getFullYear()}</p>
    </div>
    <div class="md:hidden">
      {@render socialIcons()}
    </div>
  </div>

  <div class="flex flex-col md:flex-row md:items-center gap-4">
    <div
      class="flex flex-wrap items-center justify-between md:justify-start gap-x-4 gap-y-2 w-full md:w-auto"
    >
      <a class="text-muted hover:underline" href={"mailto:" + links.email}>
        Contact
      </a>
      <a class="text-muted hover:underline" href="/terms">Terms of Service</a>
      <a class="text-muted hover:underline" href="/privacy">Privacy Policy</a>
      <a class="text-muted hover:underline" href="/dmca">DMCA</a>
    </div>
    <div class="hidden md:block">
      {@render socialIcons()}
    </div>
  </div>
</footer>
