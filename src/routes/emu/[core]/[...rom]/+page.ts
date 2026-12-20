import type { PageLoadEvent } from "./$types";

export async function load({ params }: PageLoadEvent) {
  return { core: params.core, rom: params.rom };
}
