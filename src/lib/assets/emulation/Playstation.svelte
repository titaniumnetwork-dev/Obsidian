<script lang="ts">
  import type { SVGAttributes } from "svelte/elements";

  let { class: className = "", ...rest }: SVGAttributes<SVGSVGElement> =
    $props();
</script>

<svg
  class={className}
  {...rest}
  xmlns="http://www.w3.org/2000/svg"
  viewBox="0 0 96 96"
>
  <path fill="currentColor" d="M10 52.6a3 3 0 1 1 0 6 3 3 0 0 1 0-6"
  ></path><path
    fill="currentColor"
    fill-rule="evenodd"
    d="M25 13.6a2 2 0 0 1 2 2l.001 12A28.9 28.9 0 0 0 19 47.6a28.9 28.9 0 0 0 8 20v12a2 2 0 0 1-2 2H13v-4.02a7.499 7.499 0 0 0-.5-14.98 7.5 7.5 0 0 0-.5 14.98v4.02H2a2 2 0 0 1-2-2v-64a2 2 0 0 1 2-2zm-15 38a4 4 0 1 0 0 8 4 4 0 0 0 0-8"
    clip-rule="evenodd"
  ></path><path
    fill="currentColor"
    d="M94 13.6a2 2 0 0 1 2 2v64a2 2 0 0 1-2 2H71a2 2 0 0 1-2-2l-.001-12a29 29 0 0 0 2.951-3.648l4.04 2.424a7.5 7.5 0 1 0 .554-.833L72.5 63.117A28.86 28.86 0 0 0 77 47.599a28.9 28.9 0 0 0-8-20v-12a2 2 0 0 1 2-2zM68 79.6H28V68.597A28.9 28.9 0 0 0 48 76.6a28.9 28.9 0 0 0 20-8zM12.5 63.6a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13"
  ></path><path
    fill="currentColor"
    d="M82.5 63.6a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13M48 19.6c15.464 0 28 12.535 28 28 0 15.463-12.536 28-28 28s-28-12.537-28-28c0-15.465 12.536-28 28-28"
  ></path><path
    fill="currentColor"
    d="M68 15.6v11a28.9 28.9 0 0 0-20-8 28.9 28.9 0 0 0-20 8v-11z"
  ></path>
</svg>
