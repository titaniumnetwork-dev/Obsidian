<script lang="ts">
  import { i18n, t } from "#lib/i18n.svelte.ts";
  import Head from "#lib/components/Head.svelte";
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import { getLink, openLink } from "#lib/links.ts";

  let updated = new Date(1797508800000);
</script>

<Head title={t("legal.privacy.p1")} />

<div class="p-4 flex flex-col gap-4 text-sm">
  <div class="flex flex-col gap-1">
    <h1 class="text-2xl font-semibold">
      <Obfuscate text={t("legal.privacy.p1")} />
    </h1>
    <p class="text-muted">
      <Obfuscate
        text={t("legal.lastUpdated", {
          date: updated.toLocaleDateString(i18n.locale, {
            month: "long",
            day: "numeric",
            year: "numeric",
          }),
        })}
      />
    </p>
    {#if i18n.locale !== "en"}
      <p class="text-muted">
        <Obfuscate text={t("legal.translationNotice")} />
      </p>
    {/if}
  </div>
  <p>
    <Obfuscate text={t("legal.privacy.p2")} />
  </p>
  <h2 class="text-base font-semibold pt-2">
    <Obfuscate text={t("legal.privacy.p3")} />
  </h2>
  <p>
    <Obfuscate text={t("legal.privacy.p4")} />
  </p>
  <ul class="list-disc pl-6 flex flex-col gap-2">
    <li>
      <p class="font-medium">
        <Obfuscate text={t("legal.privacy.p5")} />
      </p>
      <Obfuscate text={t("legal.privacy.p6")} />
    </li>
    <li>
      <p class="font-medium"><Obfuscate text={t("legal.privacy.p7")} /></p>
      <Obfuscate text={t("legal.privacy.p8")} />
    </li>
    <li>
      <p class="font-medium"><Obfuscate text={t("legal.privacy.p9")} /></p>
      <Obfuscate text={t("legal.privacy.p10")} />
    </li>
    <li>
      <p class="font-medium"><Obfuscate text={t("legal.privacy.p11")} /></p>
      <Obfuscate text={t("legal.privacy.p12")} />
    </li>
    <li>
      <p class="font-medium"><Obfuscate text={t("legal.privacy.p13")} /></p>
      <Obfuscate text={t("legal.privacy.p14")} />
    </li>
  </ul>
  <h2 class="text-base font-semibold pt-2">
    <Obfuscate text={t("legal.privacy.p15")} />
  </h2>
  <p>
    <Obfuscate text={t("legal.privacy.p16")} />
  </p>
  <ul class="list-disc pl-6 flex flex-col gap-2">
    <li>
      <p class="font-medium"><Obfuscate text={t("legal.privacy.p17")} /></p>
      <Obfuscate text={t("legal.privacy.p18")} />
    </li>
    <li>
      <p class="font-medium"><Obfuscate text={t("legal.privacy.p19")} /></p>
      <Obfuscate text={t("legal.privacy.p20")} />
    </li>
    <li>
      <p class="font-medium"><Obfuscate text={t("legal.privacy.p21")} /></p>
      <Obfuscate text={t("legal.privacy.p22")} />
    </li>
  </ul>
  <h2 class="text-base font-semibold pt-2">
    <Obfuscate text={t("legal.privacy.p23")} />
  </h2>
  <p>
    <Obfuscate text={t("legal.privacy.p24")} />
  </p>
  <h2 class="text-base font-semibold pt-2">
    <Obfuscate text={t("legal.privacy.p25")} />
  </h2>
  <p><Obfuscate text={t("legal.privacy.p26")} /></p>
  <ul class="list-disc pl-6 flex flex-col gap-2">
    <li>
      <p class="font-medium"><Obfuscate text={t("legal.privacy.p27")} /></p>
      <Obfuscate text={t("legal.privacy.p28")} />
    </li>
    <li>
      <p class="font-medium"><Obfuscate text={t("legal.privacy.p29")} /></p>
      <Obfuscate text={t("legal.privacy.p30")} />
    </li>
    <li>
      <p class="font-medium"><Obfuscate text={t("legal.privacy.p31")} /></p>
      <Obfuscate text={t("legal.privacy.p32")} />
    </li>
    <li>
      <p class="font-medium"><Obfuscate text={t("legal.privacy.p33")} /></p>
      <Obfuscate text={t("legal.privacy.p34")} />
    </li>
  </ul>
  <h2 class="text-base font-semibold pt-2">
    <Obfuscate text={t("legal.privacy.p35")} />
  </h2>
  <p>
    <Obfuscate text={t("legal.privacy.p36")} />
  </p>

  <h2 class="text-base font-semibold pt-2">
    <Obfuscate text={t("legal.privacy.p37")} />
  </h2>
  <p>
    <Obfuscate text={t("legal.privacy.p38")} /><button
      type="button"
      class="hover:underline cursor-pointer"
      onclick={() => openLink("email")}
    >
      <Obfuscate text={getLink("email")} />
    </button><Obfuscate text="." />
  </p>
</div>
