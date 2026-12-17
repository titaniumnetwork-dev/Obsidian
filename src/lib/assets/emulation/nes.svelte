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
  <path fill="currentColor" d="M67 70H11v16H0V10h67z"></path><path
    fill="currentColor"
    d="M67 71v15H12V71zM84 71v15H68V71zM96 86H85V10h11zM84 69v1H68v-1zM84 67v1H68v-1zM84 65v1H68v-1zM84 63v1H68v-1zM84 61v1H68v-1zM84 59v1H68v-1zM84 57v1H68v-1zM84 55v1H68v-1zM84 53v1H68v-1zM84 51v1H68v-1zM84 49v1H68v-1zM84 47v1H68v-1zM84 45v1H68v-1zM84 43v1H68v-1zM84 41v1H68v-1zM84 39v1H68v-1zM84 37v1H68v-1zM84 35v1H68v-1zM84 33v1H68v-1zM84 31v1H68v-1zM84 29v1H68v-1zM84 27v1H68v-1zM84 25v1H68v-1zM84 24H68V10h16z"
  ></path>
</svg>
