<script lang="ts">
  import { t } from "#lib/i18n.svelte.ts";
  import ErrorGame from "#lib/components/ErrorGame.svelte";
  import Head from "#lib/components/Head.svelte";
  import { ArrowLeft, Home } from "#lib/components/icons/index.ts";
  import MobileBottomBar from "#lib/components/MobileBottomBar.svelte";
  import Sidebar from "#lib/components/Sidebar.svelte";
  import Button from "#lib/components/ui/Button.svelte";
  import { storage } from "#lib/storage.svelte.ts";
  import { page } from "$app/state";
</script>

<Head
  title={page.status === 404 ? t("errors.notFound") : t("errors.generic")}
/>

<div
  class="relative flex flex-col md:flex-row w-full h-full min-h-0 overflow-hidden"
>
  <Sidebar />
  <div class="flex-1 min-w-0 min-h-0 overflow-auto flex flex-col">
    <div class="flex flex-col gap-4 items-center px-4 my-8 text-center">
      <ErrorGame />
      <h1 class="text-2xl font-semibold">
        {page.status === 404 ? t("errors.notFound") : t("errors.generic")}
      </h1>
      <p class="text-sm text-muted">
        {page.error?.message === "Not found"
          ? t("errors.notFoundDescription")
          : page.error?.message}
      </p>
      <div class="flex gap-4">
        <Button variant="outline" onclick={() => window.history.back()}>
          <ArrowLeft size="16" />
          <span>{t("common.goBack")}</span>
        </Button>
        <Button
          variant="outline"
          href={storage.settings.libraryMode ? "/library" : "/"}
        >
          <Home size="16" />
          <span>
            {storage.settings.libraryMode ? t("nav.library") : t("nav.home")}
          </span>
        </Button>
      </div>
    </div>
  </div>
  <MobileBottomBar />
</div>
