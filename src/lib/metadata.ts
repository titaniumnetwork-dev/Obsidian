export interface RouteMetadata {
  title: string;
  siteName: string;
  description?: string;
  image: string;
  large?: boolean;
}

export function getMetaDataForRoute(url: URL): RouteMetadata {
  return {
    title: "Obsidian",
    siteName: "Obsidian",
    image: `${url.origin}/assets/logo-512.png`,
  };
}
