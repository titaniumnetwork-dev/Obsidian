<script lang="ts">
  import { t } from "#lib/i18n.svelte.ts";
  import Button from "#lib/components/ui/Button.svelte";
  import Logo from "#lib/assets/logo.svelte";
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import { openLink, type LinkId } from "#lib/links.ts";
  import { unlockTheme } from "#lib/unlockTheme.ts";
  import {
    SiDiscord,
    SiGithub,
    SiTiktok,
    SiYoutube,
  } from "@icons-pack/svelte-simple-icons";

  const socials: { id: LinkId; label: string; icon: typeof SiGithub }[] = [
    { id: "github", label: "GitHub", icon: SiGithub },
    { id: "discord", label: "Discord", icon: SiDiscord },
    { id: "youtube", label: "YouTube", icon: SiYoutube },
    { id: "tiktok", label: "TikTok", icon: SiTiktok },
  ];
</script>

{#snippet socialIcons()}
  <div class="flex items-center gap-1 md:mx-2">
    {#each socials as social (social.id)}
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={social.label}
        class="text-muted hover:text-foreground"
        onclick={() => openLink(social.id)}
      >
        <social.icon title="" size={16} />
      </Button>
    {/each}
  </div>
{/snippet}

<footer
  class="footer mb-4 mx-4 mt-auto flex flex-col md:flex-row md:items-center gap-4 justify-between pt-10 md:pt-16 text-sm"
>
  <div class="flex items-center justify-between gap-4 shrink-0">
    <div class="flex items-center gap-2 shrink-0">
      <Logo onpointerdown={() => unlockTheme("Lime")} class="size-6" />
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
      <button
        type="button"
        class="text-muted hover:text-foreground hover:underline cursor-pointer"
        onclick={() => openLink("email")}
      >
        <Obfuscate text={t("footer.contact")} />
      </button>
      <a class="text-muted hover:text-foreground hover:underline" href="/terms">
        {t("footer.terms")}
      </a>
      <a
        class="text-muted hover:text-foreground hover:underline"
        href="/privacy"
      >
        {t("footer.privacy")}
      </a>
      <a class="text-muted hover:text-foreground hover:underline" href="/dmca">
        DMCA
      </a>
    </div>
    <div class="hidden md:block">
      {@render socialIcons()}
    </div>
  </div>
</footer>
