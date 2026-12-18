<script lang="ts">
  import { i18n, t } from "#lib/i18n.svelte.ts";
  import Head from "#lib/components/Head.svelte";
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import { getLink, openLink } from "#lib/links.ts";

  let updated = new Date(1797508800000);
</script>

<Head title={t("legal.dmca.p1")} />

<div class="p-4 flex flex-col gap-4 text-sm">
  <div class="flex flex-col gap-1">
    <h1 class="text-2xl font-semibold">
      <Obfuscate text={t("legal.dmca.p1")} />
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
    <Obfuscate text={t("legal.dmca.p2")} />
  </p>
  <h2 class="text-base font-semibold pt-2">
    <Obfuscate text={t("legal.dmca.p3")} />
  </h2>
  <p>
    <Obfuscate text={t("legal.dmca.p4")} />
  </p>
  <ul class="list-disc pl-6 flex flex-col gap-2">
    <li>
      <Obfuscate text={t("legal.dmca.p5")} />
    </li>
    <li>
      <Obfuscate text={t("legal.dmca.p6")} />
    </li>
    <li>
      <Obfuscate text={t("legal.dmca.p7")} />
    </li>
    <li>
      <Obfuscate text={t("legal.dmca.p8")} />
    </li>
    <li>
      <Obfuscate text={t("legal.dmca.p9")} />
    </li>
    <li>
      <Obfuscate text={t("legal.dmca.p10")} />
    </li>
  </ul>
  <h2 class="text-base font-semibold pt-2">
    <Obfuscate text={t("legal.dmca.p11")} />
  </h2>
  <p>
    <Obfuscate text={t("legal.dmca.p12")} />
  </p>
  <ul class="list-disc pl-6 flex flex-col gap-2">
    <li><Obfuscate text={t("legal.dmca.p13")} /></li>
    <li>
      <Obfuscate text={t("legal.dmca.p14")} />
    </li>
    <li>
      <Obfuscate text={t("legal.dmca.p15")} />
    </li>
    <li>
      <Obfuscate text={t("legal.dmca.p16")} />
    </li>
    <li>
      <Obfuscate text={t("legal.dmca.p17")} />
    </li>
  </ul>
  <h2 class="text-base font-semibold pt-2">
    <Obfuscate text={t("legal.dmca.p18")} />
  </h2>
  <p>
    <Obfuscate text={t("legal.dmca.p19")} />
  </p>
  <h2 class="text-base font-semibold pt-2">
    <Obfuscate text={t("legal.dmca.p20")} />
  </h2>
  <p>
    <Obfuscate text={t("legal.dmca.p21")} />
  </p>
  <h2 class="text-base font-semibold pt-2">
    <Obfuscate text={t("legal.dmca.p22")} />
  </h2>
  <p>
    <Obfuscate text={t("legal.dmca.p23")} /><button
      type="button"
      class="hover:underline cursor-pointer"
      onclick={() => openLink("email")}
    >
      <Obfuscate text={getLink("email")} />
    </button><Obfuscate text="." />
  </p>
</div>
