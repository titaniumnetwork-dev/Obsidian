export async function load({ url }) {
  const search = url.searchParams.get("search");
  const company = url.searchParams.get("company");

  return { search, company };
}
