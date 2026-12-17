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
    d="M4 71v3H3v-3zM7 71v3H5v-3zM10 71v3H8v-3zM13 71v3h-2v-3zM16 71v3h-2v-3zM19 71v3h-2v-3zM22 71v3h-2v-3zM25 71v3h-2v-3zM28 71v3h-2v-3zM31 71v3h-2v-3zM34 71v3h-2v-3zM37 71v3h-2v-3zM40 71v3h-2v-3zM43 71v3h-2v-3zM46 71v3h-2v-3zM49 71v3h-2v-3zM52 71v3h-2v-3zM55 71v3h-2v-3zM58 71v3h-2v-3zM61 71v3h-2v-3zM64 71v3h-2v-3zM67 71v3h-2v-3zM70 71v3h-2v-3zM73 71v3h-2v-3zM76 71v3h-2v-3zM79 71v3h-2v-3zM82 71v3h-2v-3zM85 71v3h-2v-3zM88 71v3h-2v-3zM91 71v3h-2v-3zM93 71v3h-1v-3zM91 65v3h-5v-3z"
  ></path><path
    fill="currentColor"
    fill-rule="evenodd"
    d="M96 88q0 .073-.012.143l-.008.058a1 1 0 0 1-.164.374 1 1 0 0 1-.172.188l-.015.013-.05.038q-.015.011-.031.021l-.057.034-.021.013-.052.025-.037.018-.07.025-.015.005a1 1 0 0 1-.194.04L95 89H1a1 1 0 0 1-1-1V63h96zM2 70v5h92v-5zm83.5-6a.5.5 0 0 0-.5.5v4a.5.5 0 0 0 .5.5h6a.5.5 0 0 0 .5-.5v-4a.5.5 0 0 0-.5-.5z"
    clip-rule="evenodd"
  ></path><path
    fill="currentColor"
    d="M96 62H0V45h96zM95.103 7.005q.099.01.193.039l.014.005.07.025q.02.008.038.018l.052.025.021.013a1 1 0 0 1 .138.093l.015.013A1 1 0 0 1 96 8v36h-2V29H2v15H0V8a1 1 0 0 1 1-1h94z"
  ></path><path
    fill="currentColor"
    d="M4 30v14H3V30zM7 30v14H5V30zM10 30v14H8V30zM13 30v14h-2V30zM16 30v14h-2V30zM19 30v14h-2V30zM22 30v14h-2V30zM25 30v14h-2V30zM28 30v14h-2V30zM62.293 40l1 1H32.707l1-1zM33 34.707v4.586l-1 1v-6.586zM64 40.293l-1-1v-4.586l1-1zM62 35v4H34v-4zM63.293 33l-1 1H33.707l-1-1z"
  ></path><path
    fill="currentColor"
    fill-rule="evenodd"
    d="M67 30v14H29V30zm-35 2a1 1 0 0 0-1 1v8l.005.102A1 1 0 0 0 32 42h32l.103-.005a1 1 0 0 0 .892-.892L65 41v-8a1 1 0 0 0-.897-.995L64 32z"
    clip-rule="evenodd"
  ></path><path
    fill="currentColor"
    d="M70 30v14h-2V30zM73 30v14h-2V30zM76 30v14h-2V30zM79 30v14h-2V30zM82 30v14h-2V30zM85 30v14h-2V30zM88 30v14h-2V30zM91 30v14h-2V30zM93 30v14h-1V30z"
  ></path>
</svg>
