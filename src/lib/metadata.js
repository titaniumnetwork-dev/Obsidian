export async function getMetaDataForRoute(pathSegments, url, platform) {
  const origin = url.origin;

  return {
    title: "Obsidian",
    siteName: "Obsidian",
    image: `${origin}/assets/logo-512.png`,
  };
}
