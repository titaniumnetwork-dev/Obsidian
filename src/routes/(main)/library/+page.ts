import { building } from "$app/env";
import type { PageLoadEvent } from "./$types";

export async function load({ url }: PageLoadEvent) {
  if (building) return {};

  const search = url.searchParams.get("search");
  const tab = url.searchParams.get("tab");
  const category = url.searchParams.get("category");
  const tags = url.searchParams.get("tags");

  return { search, tab, category, tags };
}
