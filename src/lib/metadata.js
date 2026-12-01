import { getCatalog } from "#lib/catalog.js";

export async function getMetaDataForRoute(pathSegments, url, platform) {
  const [section, slug] = pathSegments;
  const origin = url.origin;

  if ((section === "library" || section === "store") && slug) {
    const catalogData = await getCatalog(platform, url);
    const currentData = catalogData.find((g) => g.id === slug);

    if (currentData) {
      return {
        title: `${currentData.title}`,
        siteName: "Obsidian",
        description: `${currentData.description}`,
        image: `${origin}/cdn/assets/assets/${slug}/cover.webp`,
        large: true,
      };
    }
  }

  return {
    title: "Obsidian",
    description:
      "An unblocked games website with full web ports, preserved Flash titles, and retro console emulators. Your save data and playtime are stored locally.",
    image: `${origin}/assets/logo-512.png`,
  };
}
