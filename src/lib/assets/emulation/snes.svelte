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
    d="M19 12h-2a3 3 0 0 0-3 3v60l.004.154a3 3 0 0 0 2.842 2.842L17 78h2v18h-5a6 6 0 0 1-6-6V6a6 6 0 0 1 6-6h5z"
  ></path><path
    fill="currentColor"
    fill-rule="evenodd"
    d="M76 78v18H20V78zm-8.5 10a.5.5 0 0 0 0 1h3a.5.5 0 0 0 0-1z"
    clip-rule="evenodd"
  ></path><path
    fill="currentColor"
    d="M82 0a6 6 0 0 1 6 6v84a6 6 0 0 1-6 6h-5V78h2l.154-.004a3 3 0 0 0 2.842-2.842L82 75V15a3 3 0 0 0-3-3h-2V0zM32 69v3a1 1 0 0 1-1 1h-8a1 1 0 0 1-1-1v-3zM32 67v1H22v-1zM31 61l.102.005A1 1 0 0 1 32 62v4H22v-4a1 1 0 0 1 1-1zM73 61l.103.005A1 1 0 0 1 74 62v10a1 1 0 0 1-1 1h-8a1 1 0 0 1-1-1V62a1 1 0 0 1 1-1zM58 62a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H38a1 1 0 0 1-1-1v-8l.005-.102A1 1 0 0 1 38 62zM74 37a1 1 0 0 1 1 1v2.205a3 3 0 0 1-2.843 2.996L56.966 44H39.034l-15.191-.799A3 3 0 0 1 21 40.205V38a1 1 0 0 1 1-1z"
  ></path><path
    fill-rule="evenodd"
    fill="currentColor"
    d="M79 13a2 2 0 0 1 2 2v60a2 2 0 0 1-2 2H17a2 2 0 0 1-2-2V15a2 2 0 0 1 2-2zM23 60a2 2 0 0 0-2 2v10l.01.204A2 2 0 0 0 23 74h8l.204-.01A2 2 0 0 0 33 72V62a2 2 0 0 0-1.796-1.99L31 60zm42 0a2 2 0 0 0-2 2v10l.01.204A2 2 0 0 0 65 74h8l.204-.01A2 2 0 0 0 75 72V62a2 2 0 0 0-1.796-1.99L73 60zm-27 1a2 2 0 0 0-2 2v8l.01.204a2 2 0 0 0 1.786 1.785L38 73h20l.204-.01a2 2 0 0 0 1.785-1.786L60 71v-8a2 2 0 0 0-2-2zM22 36a2 2 0 0 0-2 2v2.205l.005.198A4 4 0 0 0 23.79 44.2L39 45h18l15.21-.8a4 4 0 0 0 3.785-3.797l.005-.198V38a2 2 0 0 0-2-2z"
    clip-rule="evenodd"
  ></path><path fill="currentColor" d="M76 12H20V0h56z"></path>
</svg>
