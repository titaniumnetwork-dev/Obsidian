<script lang="ts">
  import { i18n, t } from "#lib/i18n.svelte.ts";
  import Head from "#lib/components/Head.svelte";
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import { getLink, openLink } from "#lib/links.ts";

  let updated = new Date(1797508800000);
</script>

<Head title={t("legal.terms.p1")} />

<div class="p-4 flex flex-col gap-4 text-sm">
  <div class="flex flex-col gap-1">
    <h1 class="text-2xl font-semibold">
      <Obfuscate text={t("legal.terms.p1")} />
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
    <Obfuscate text={t("legal.terms.p2")} />
  </p>
  <h2 class="text-base font-semibold pt-2">
    <Obfuscate text={t("legal.terms.p3")} />
  </h2>
  <p>
    <Obfuscate text={t("legal.terms.p4")} />
  </p>
  <ul class="list-disc pl-6 flex flex-col gap-2">
    <li>
      <p class="font-medium"><Obfuscate text={t("legal.terms.p5")} /></p>
      <Obfuscate text={t("legal.terms.p6")} />
    </li>
    <li>
      <p class="font-medium"><Obfuscate text={t("legal.terms.p7")} /></p>
      <Obfuscate text={t("legal.terms.p8")} />
    </li>
  </ul>
  <h2 class="text-base font-semibold pt-2">
    <Obfuscate text={t("legal.terms.p9")} />
  </h2>
  <p>
    <Obfuscate text={t("legal.terms.p10")} />
  </p>
  <ul class="list-disc pl-6 flex flex-col gap-2">
    <li>
      <Obfuscate text={t("legal.terms.p11")} />
    </li>
    <li>
      <Obfuscate text={t("legal.terms.p12")} />
    </li>
    <li>
      <Obfuscate text={t("legal.terms.p13")} />
    </li>
    <li>
      <Obfuscate text={t("legal.terms.p14")} />
    </li>
  </ul>
  <h2 class="text-base font-semibold pt-2">
    <Obfuscate text={t("legal.terms.p15")} />
  </h2>
  <p>
    <Obfuscate text={t("legal.terms.p16")} />
  </p>
  <h2 class="text-base font-semibold pt-2">
    <Obfuscate text={t("legal.terms.p17")} />
  </h2>
  <p>
    <Obfuscate text={t("legal.terms.p18")} />
  </p>
  <h2 class="text-base font-semibold pt-2">
    <Obfuscate text={t("legal.terms.p19")} />
  </h2>
  <p>
    <Obfuscate text={t("legal.terms.p20")} />
  </p>
  <h2 class="text-base font-semibold pt-2">
    <Obfuscate text={t("legal.terms.p21")} />
  </h2>
  <p>
    <Obfuscate text={t("legal.terms.p22")} />
  </p>
  <h2 class="text-base font-semibold pt-2">
    <Obfuscate text={t("legal.terms.p23")} />
  </h2>
  <p>
    <Obfuscate text={t("legal.terms.p24")} />
  </p>
  <h2 class="text-base font-semibold pt-2">
    <Obfuscate text={t("legal.terms.p25")} />
  </h2>
  <p>
    <Obfuscate text={t("legal.terms.p26")} />
  </p>
  <h2 class="text-base font-semibold pt-2">
    <Obfuscate text={t("legal.terms.p27")} />
  </h2>
  <p>
    <Obfuscate text={t("legal.terms.p28")} /><button
      type="button"
      class="hover:underline cursor-pointer"
      onclick={() => openLink("email")}
    >
      <Obfuscate text={getLink("email")} />
    </button><Obfuscate text="." />
  </p>
</div>
