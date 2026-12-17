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
    d="M96 75H76v-7a1 1 0 0 0-1-1H63a1 1 0 0 0-1 1v7H15a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1H0V65h96z"
  ></path><path
    fill="currentColor"
    d="M75 68v7H63v-7zM48 43v19a1 1 0 0 0 1 1h31a1 1 0 0 0 1-1V43h1.226l13.363 21H.097L13.77 43zM96 62.782 83 42.355V32.73l13-11.143zM13 32.73v9.622L0 62.315V21.587z"
  ></path><path fill="currentColor" d="M80 50v12H49V50z"></path><path
    fill="currentColor"
    fill-rule="evenodd"
    d="m64.762 45-1.6 4H49v-4zM50.5 46a.5.5 0 0 0-.5.5v1a.5.5 0 0 0 .5.5h7a.5.5 0 0 0 .5-.5v-1a.5.5 0 0 0-.5-.5zM80 45v4H64.238l1.6-4zm-8.5 1a.5.5 0 0 0-.5.5v1a.5.5 0 0 0 .5.5h7a.5.5 0 0 0 .5-.5v-1a.5.5 0 0 0-.5-.5z"
    clip-rule="evenodd"
  ></path><path
    fill="currentColor"
    d="M80 43v1H49v-1zM48 33v9H14v-9zM78 37v3H51v-3zM76 35v1H53v-1z"
  ></path><path
    fill="currentColor"
    fill-rule="evenodd"
    d="M80 33v9H49v-9zm-28 1v2h-2v4l.005.102A1 1 0 0 0 51 41h27a1 1 0 0 0 1-1v-4h-2v-2z"
    clip-rule="evenodd"
  ></path><path fill="currentColor" d="M82 33v9h-1v-9z"></path><path
    fill="currentColor"
    fill-rule="evenodd"
    d="M82.315 32h-68.63L.852 21h94.296zM13 28v1h1v-1zm3 0v1h1v-1zm3 0v1h1v-1zm3 0v1h1v-1zm3 0v1h1v-1zm3 0v1h1v-1zm3 0v1h1v-1zm3 0v1h1v-1zm3 0v1h1v-1zm3 0v1h1v-1zm3 0v1h1v-1zm3 0v1h1v-1zm3 0v1h1v-1zm3 0v1h1v-1zm3 0v1h1v-1zm3 0v1h1v-1zm3 0v1h1v-1zm3 0v1h1v-1zm3 0v1h1v-1zm3 0v1h1v-1zm3 0v1h1v-1zm3 0v1h1v-1zm3 0v1h1v-1zm3 0v1h1v-1zm-69-2v1h1v-1zm3 0v1h1v-1zm3 0v1h1v-1zm3 0v1h1v-1zm3 0v1h1v-1zm3 0v1h1v-1zm3 0v1h1v-1zm3 0v1h1v-1zm3 0v1h1v-1zm3 0v1h1v-1zm3 0v1h1v-1zm3 0v1h1v-1zm3 0v1h1v-1zm3 0v1h1v-1zm3 0v1h1v-1zm3 0v1h1v-1zm3 0v1h1v-1zm3 0v1h1v-1zm3 0v1h1v-1zm3 0v1h1v-1zm3 0v1h1v-1zm3 0v1h1v-1zm3 0v1h1v-1zm3 0v1h1v-1z"
    clip-rule="evenodd"
  ></path>
</svg>
