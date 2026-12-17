<script lang="ts">
  import { t } from "#lib/i18n.svelte.ts";
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import AlertDialog from "./AlertDialog.svelte";
  import AlertDialogClose from "./AlertDialogClose.svelte";
  import AlertDialogContent from "./AlertDialogContent.svelte";
  import AlertDialogTrigger from "./AlertDialogTrigger.svelte";
  import type { Snippet } from "svelte";
  import Button from "./Button.svelte";

  let {
    title,
    description,
    confirmLabel,
    onconfirm,
    trigger,
  }: {
    title: string;
    description?: string;
    confirmLabel: string;
    onconfirm: () => void;
    trigger: Snippet;
  } = $props();
</script>

<AlertDialog>
  <AlertDialogTrigger>
    {@render trigger()}
  </AlertDialogTrigger>
  <AlertDialogContent class="items-center text-center">
    <div class="flex flex-col items-center gap-1.5">
      <p class="font-medium"><Obfuscate text={title} /></p>
      {#if description}
        <p class="text-sm text-muted"><Obfuscate text={description} /></p>
      {/if}
    </div>
    <div class="w-full flex gap-2">
      <AlertDialogClose>
        <Button
          variant="secondary"
          size="sm"
          class="outline-none flex-1 justify-center"
        >
          <Obfuscate text={t("common.cancel")} />
        </Button>
      </AlertDialogClose>
      <AlertDialogClose>
        <Button size="sm" class="flex-1 justify-center" onclick={onconfirm}>
          <Obfuscate text={confirmLabel} />
        </Button>
      </AlertDialogClose>
    </div>
  </AlertDialogContent>
</AlertDialog>
