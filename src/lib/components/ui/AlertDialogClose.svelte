<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";
  import { getAlertDialog } from "./context.ts";

  let { children, ...restProps }: HTMLAttributes<HTMLDivElement> = $props();

  const ctx = getAlertDialog();
</script>

<div class="contents" onclick={() => ctx.close()} {...restProps}>
  {@render children?.()}
</div>
