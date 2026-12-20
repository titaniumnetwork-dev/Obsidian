import { building } from "$app/env";
import type { PageLoadEvent } from "./$types";

export async function load({ url }: PageLoadEvent) {
  if (building) return {};

  const search = url.searchParams.get("search");
  const company = url.searchParams.get("company");

  return { search, company };
}
