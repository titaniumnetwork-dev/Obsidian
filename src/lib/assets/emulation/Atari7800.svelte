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
    d="M96 82a1 1 0 0 1-1 1H1a1 1 0 0 1-1-1v-6h96zM96 75H85v-3h11zM10.5 72v3H0v-3zM17.5 72v3h-6v-3zM21.5 72v3h-3v-3zM28.5 72v3h-6v-3zM66 72v3H29.5v-3zM73 72v3h-6v-3zM77 72v3h-3v-3zM84 72v3h-6v-3zM96 71H0V55h96zM96 54H0V38h96zM60 28v4H36v-4z"
  ></path><path
    fill="currentColor"
    fill-rule="evenodd"
    d="M62 26v8H34v-8zm-27 1v6h26v-6z"
    clip-rule="evenodd"
  ></path><path
    fill="currentColor"
    fill-rule="evenodd"
    d="M95 13a1 1 0 0 1 1 1v23H0V14a1 1 0 0 1 1-1h12v4.5a.5.5 0 0 0 1 0V13h2v4.5a.5.5 0 0 0 1 0V13h2v4.5a.5.5 0 0 0 1 0V13h2v4.5a.5.5 0 0 0 1 0V13h2v4.5a.5.5 0 0 0 1 0V13h2v4.5a.5.5 0 0 0 1 0V13h2v4.5a.5.5 0 0 0 1 0V13h2v4.5a.5.5 0 0 0 1 0V13h2v4.5a.5.5 0 0 0 1 0V13h2v4.5a.5.5 0 0 0 1 0V13h2v4.5a.5.5 0 0 0 1 0V13h2v4.5a.5.5 0 0 0 1 0V13h2v4.5a.5.5 0 0 0 1 0V13h2v4.5a.5.5 0 0 0 1 0V13h2v4.5a.5.5 0 0 0 1 0V13h2v4.5a.5.5 0 0 0 1 0V13h2v4.5a.5.5 0 0 0 1 0V13h2v4.5a.5.5 0 0 0 1 0V13h2v4.5a.5.5 0 0 0 1 0V13h2v4.5a.5.5 0 0 0 1 0V13h2v4.5a.5.5 0 0 0 1 0V13h2v4.5a.5.5 0 0 0 1 0V13h2v4.5a.5.5 0 0 0 1 0V13h2v4.5a.5.5 0 0 0 1 0V13zM34 25a1 1 0 0 0-1 1v8l.005.102A1 1 0 0 0 34 35h28l.102-.005a1 1 0 0 0 .893-.892L63 34v-8a1 1 0 0 0-.898-.995L62 25z"
    clip-rule="evenodd"
  ></path>
</svg>
