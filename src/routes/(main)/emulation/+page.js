import { building } from "$app/env";

export async function load({ url }) {
  if (building) return {};

  const search = url.searchParams.get("search");
  const company = url.searchParams.get("company");

  return { search, company };
}
