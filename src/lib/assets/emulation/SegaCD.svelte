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
    d="M6 52v1c.083 3.264 2.668 6 6 6h72c3.264-.083 6-2.667 6-6v-1h6v7.172a2 2 0 0 1-.586 1.414l-1.828 1.828a2 2 0 0 1-1.414.586H73v1h18v1a2 2 0 0 1-2 2H75a2 2 0 0 1-1.935-1.5H71V63h-1v2.5h-2V63h-1v2.5h-2V63h-1v2.5h-2V63h-1v2.5h-2V63h-1v2.5h-2V63h-1v2.5h-2V63h-1v2.5h-2V63h-1v2.5h-2V63h-1v2.5h-2V63h-1v2.5h-2V63h-1v2.5h-2V63h-1v2.5h-2V63h-1v2.5h-2V63h-1v2.5h-2V63h-1v2.5h-2V63h-1v2.5h-2.065A2 2 0 0 1 21 67H7a2 2 0 0 1-2-2v-1h18v-1H3.828a2 2 0 0 1-1.414-.586L.586 60.586A2 2 0 0 1 0 59.172V52z"
  ></path><path fill="currentColor" d="M55 47v6H13v-6z"></path><path
    fill="currentColor"
    fill-rule="evenodd"
    d="M84 47a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1H60a1 1 0 0 1-1-1v-3c.026-.542.435-1 1-1zm-23 1a1 1 0 0 0-1 1v1a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-1a1 1 0 0 0-1-1zm16 0a1 1 0 0 0-1 1v1a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-1a1 1 0 0 0-1-1z"
    clip-rule="evenodd"
  ></path><path
    fill="currentColor"
    fill-rule="evenodd"
    d="M84 45c2.72.072 5 2.22 5 5v3a5 5 0 0 1-5 5H12a5 5 0 0 1-5-5v-3a5 5 0 0 1 5-5zM60 56v1h2v-1zm3 0v1h2v-1zm3 0v1h2v-1zm7 0v1h2v-1zm3 0v1h2v-1zm3 0v1h2v-1zM13 46a1 1 0 0 0-1 1v6c0 .565.458.974 1 1h42c.542-.026 1-.435 1-1v-6a1 1 0 0 0-1-1zm47 0a2 2 0 0 0-2 2v3c.057 1.084.867 2 2 2h24l.204-.01A2 2 0 0 0 86 51v-3c0-1.133-.916-1.943-2-2z"
    clip-rule="evenodd"
  ></path><path
    fill="currentColor"
    d="M92.172 40a2 2 0 0 1 1.414.586l1.828 1.828A2 2 0 0 1 96 43.828V51h-6v-1c0-3.333-2.736-5.917-6-6H12a6 6 0 0 0-6 6v1H0v-7.172a2 2 0 0 1 .586-1.414l1.828-1.828A2 2 0 0 1 3.828 40zM74 37a1 1 0 0 1 1 1v1H59v-1a1 1 0 0 1 1-1zM89.586 28a1 1 0 0 1 .707.293l1.414 1.414a1 1 0 0 1 .293.707V39h-9v-4.5a.5.5 0 0 1 .5-.5H87v-5.5a.5.5 0 0 1 .5-.5z"
  ></path>
</svg>
