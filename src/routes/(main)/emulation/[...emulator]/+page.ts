import { routes } from "#lib/emulators.ts";
import { error } from "@sveltejs/kit";
import type { PageLoadEvent } from "./$types";

export function entries() {
  return routes.map((emulator) => ({ emulator }));
}

export async function load({ params }: PageLoadEvent) {
  const validRoute = routes.find((route) => route === params.emulator);

  if (!validRoute) {
    error(404, "Not found");
  }

  return {
    emulator: params.emulator,
  };
}
