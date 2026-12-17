<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";
  import { getCommand } from "./context.ts";

  let { children, ...restProps }: HTMLAttributes<HTMLDivElement> = $props();

  const ctx = getCommand();
</script>

<div class="contents" onclick={() => ctx.open()} {...restProps}>
  {@render children?.()}
</div>
