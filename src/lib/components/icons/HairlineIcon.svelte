<script lang="ts" module>
  import type { SVGAttributes } from "svelte/elements";

  export interface IconSet {
    o20: string;
    o16?: string;
    s20?: string;
    s16?: string;
  }

  export interface IconProps extends SVGAttributes<SVGSVGElement> {
    size?: number | string;
    variant?: "outline" | "solid";
    active?: boolean;
    label?: string;
  }
</script>

<script lang="ts">
  const uid = $props.id();

  let {
    icon,
    size = 20,
    variant = "outline",
    active = false,
    label = undefined,
    class: className = "",
    ...rest
  }: IconProps & { icon: IconSet } = $props();

  const numericSize = $derived(Number(size) || 20);
  const isSmall = $derived(numericSize <= 17);
  const isSolid = $derived(Boolean(active) || variant === "solid");
  const strokeWidth = $derived(
    isSmall
      ? 1.5
      : numericSize > 20
        ? +(1.75 * Math.pow(numericSize / 20, -0.4)).toFixed(3)
        : 1.75,
  );

  function extractInner(svg: string | undefined, prefix: string) {
    if (!svg) return "";
    const start = svg.indexOf(">");
    const end = svg.lastIndexOf("</svg>");
    if (start === -1 || end === -1) return "";
    return svg
      .slice(start + 1, end)
      .replaceAll('id="m', `id="${prefix}m`)
      .replaceAll("url(#m", `url(#${prefix}m`);
  }

  const innerSvg = $derived.by(() => {
    if (!icon) return "";
    const raw = isSmall
      ? isSolid
        ? (icon.s16 ?? icon.o16)
        : icon.o16
      : isSolid
        ? (icon.s20 ?? icon.o20)
        : icon.o20;
    return extractInner(raw, `hl-${uid}-`);
  });
</script>

<svg
  xmlns="http://www.w3.org/2000/svg"
  viewBox={isSmall ? "0 0 16 16" : "0 0 20 20"}
  width={size}
  height={size}
  fill="none"
  stroke="currentColor"
  stroke-width={strokeWidth}
  stroke-linecap="round"
  stroke-linejoin="round"
  role={label ? "img" : undefined}
  aria-label={label}
  aria-hidden={label ? undefined : "true"}
  class={className}
  {...rest}
>
  {@html innerSvg}
</svg>
