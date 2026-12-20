import type { PageLoadEvent } from "./$types";

export async function load({ params }: PageLoadEvent) {
  return { collection: params.collection };
}
