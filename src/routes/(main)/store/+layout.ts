import { building } from "$app/env";

export async function load({ url }) {
  if (building) return {};

  const search = url.searchParams.get("search");

  return { search };
}
