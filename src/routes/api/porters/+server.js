import { createR2JsonHandler } from "#lib/r2JsonHandler.js";

export const GET = createR2JsonHandler({
  cachePath: "/api/porters",
  objectKey: "porters.json",
  missingMessage:
    'Porters file "porters.json" was not found in the FILES bucket.',
});
