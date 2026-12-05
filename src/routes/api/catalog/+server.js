import { createR2JsonHandler } from "#lib/r2JsonHandler.js";

export const GET = createR2JsonHandler({
  cachePath: "/api/catalog",
  objectKey: "catalog.json",
  missingMessage:
    'Catalog file "catalog.json" was not found in the FILES bucket.',
});
