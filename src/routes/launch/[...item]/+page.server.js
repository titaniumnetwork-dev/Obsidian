import { getCatalog } from "#lib/catalog.js";
import { error } from "@sveltejs/kit";

export async function load({ platform, params }) {
  const catalogData = await getCatalog(platform);

  const currentData = catalogData.find((item) => item.id === params.item);

  if (!currentData) {
    error(404, "Not found");
  }

  return {
    currentData,
    path: params.path,
  };
}
