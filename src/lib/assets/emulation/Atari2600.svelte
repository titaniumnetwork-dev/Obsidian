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
  <path
    fill="currentColor"
    fill-rule="evenodd"
    d="M17 34a1 1 0 0 1 1 1v4a1 1 0 1 1-2 0v-4a1 1 0 0 1 1-1m0 3a1 1 0 1 0 0 2 1 1 0 0 0 0-2M27 34a1 1 0 0 1 1 1v4a1 1 0 1 1-2 0v-4a1 1 0 0 1 1-1m0 1a1 1 0 1 0 0 2 1 1 0 0 0 0-2"
    clip-rule="evenodd"
  ></path><path fill="currentColor" d="M58 36v2H38v-2z"></path><path
    fill="currentColor"
    fill-rule="evenodd"
    d="M59 34a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H37a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1zm-22 1v4h22v-4zM69 34a1 1 0 0 1 1 1v4a1 1 0 1 1-2 0v-4a1 1 0 0 1 1-1m0 1a1 1 0 1 0 0 2 1 1 0 0 0 0-2M79 34a1 1 0 0 1 1 1v4a1 1 0 1 1-2 0v-4a1 1 0 0 1 1-1m0 1a1 1 0 1 0 0 2 1 1 0 0 0 0-2"
    clip-rule="evenodd"
  ></path><path
    fill="currentColor"
    fill-rule="evenodd"
    d="m86.646 31 3.636 12H5.718l3.636-12zM17 33a2 2 0 0 0-2 2v4a2 2 0 1 0 4 0v-4a2 2 0 0 0-2-2m10 0a2 2 0 0 0-2 2v4a2 2 0 1 0 4 0v-4a2 2 0 0 0-2-2m10 0a2 2 0 0 0-2 2v4a2 2 0 0 0 1.796 1.99L37 41h22l.204-.01a2 2 0 0 0 1.785-1.786L61 39v-4a2 2 0 0 0-2-2zm32 0a2 2 0 0 0-2 2v4a2 2 0 1 0 4 0v-4a2 2 0 0 0-2-2m10 0a2 2 0 0 0-2 2v4a2 2 0 1 0 4 0v-4a2 2 0 0 0-2-2"
    clip-rule="evenodd"
  ></path><path
    fill="currentColor"
    fill-rule="evenodd"
    d="m88.129 29 4.849 16H3.022l4.85-16zM8.612 30 4.37 44h87.26l-4.242-14z"
    clip-rule="evenodd"
  ></path><path
    fill="currentColor"
    d="M7 23v5.425L3 41.626V19zM93 41.626l-4-13.201V23l4-4zM88 23v5H8v-5zM92.586 18l-4 4H7.414l-4-4z"
  ></path><path
    fill="currentColor"
    fill-rule="evenodd"
    d="M95 15a1 1 0 0 1 1 1v64a1 1 0 0 1-1 1H1a1 1 0 0 1-1-1V16a1 1 0 0 1 1-1zM2 78v1h92v-1zm0-3v1h92v-1zm0-3v1h92v-1zm0-3v1h92v-1zm0-3v1h92v-1zm0-3v1h92v-1zm0-3v1h92v-1zm0-3v1h92v-1zm0-3v1h92v-1zm0-3v1h92v-1zm0-3v1h92v-1zm0-31v29h92V17z"
    clip-rule="evenodd"
  ></path>
</svg>
