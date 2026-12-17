<script lang="ts">
  import type { Snippet } from "svelte";
  import { setAlertDialog } from "./context.ts";

  let { children }: { children?: Snippet } = $props();

  let dialogElement = $state<HTMLDialogElement | null>(null);

  setAlertDialog({
    get dialogElement() {
      return dialogElement;
    },
    set dialogElement(el) {
      dialogElement = el;
    },
    open() {
      dialogElement?.showModal();
    },
    close() {
      dialogElement?.close();
    },
  });
</script>

{@render children?.()}
