<script lang="ts">
  import type { SVGAttributes } from "svelte/elements";

  let { class: className = "", ...rest }: SVGAttributes<SVGSVGElement> =
    $props();
</script>

<svg
  class={className}
  {...rest}
  version="1.1"
  viewBox="0.0 0.0 700.0 700.0"
  fill="none"
  stroke="none"
  stroke-linecap="square"
  stroke-miterlimit="10"
  xmlns:xlink="http://www.w3.org/1999/xlink"
  xmlns="http://www.w3.org/2000/svg"
>
  <clipPath id="p.0">
    <path d="m0 0l700.0 0l0 700.0l-700.0 0l0 -700.0z" clip-rule="nonzero"
    ></path>
  </clipPath><g clip-path="url(#p.0)">
    <path
      fill="#000000"
      fill-opacity="0.0"
      d="m0 0l700.0 0l0 700.0l-700.0 0z"
      fill-rule="evenodd"
    ></path><path
      fill="var(--theme-primary)"
      d="m0 379.38766l129.16399 159.9166l474.9931 -9.569153l95.831665 -170.84985l-129.164 -162.65158l-145.83182 -35.53813z"
      fill-rule="evenodd"
    ></path>
  </g>
</svg>
