import { routes } from "#lib/emulators.ts";
import { error } from "@sveltejs/kit";

export function entries() {
  return routes.map((emulator) => ({ emulator }));
}

export async function load({ params }) {
  const validRoute = routes.find((route) => route === params.emulator);

  if (!validRoute) {
    error(404, "Not found");
  }

  return {
    emulator: params.emulator,
  };
}
