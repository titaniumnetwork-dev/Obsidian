export async function load({ url }) {
  const search = url.searchParams.get("search");
  const category = url.searchParams.get("category");
  const tags = url.searchParams.get("tags");

  return { search, category, tags };
}
