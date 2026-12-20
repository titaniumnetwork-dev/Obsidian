import { building } from "$app/env";
import type { LayoutLoadEvent } from "./$types";

export async function load({ url }: LayoutLoadEvent) {
  if (building) return {};

  const search = url.searchParams.get("search");

  return { search };
}
