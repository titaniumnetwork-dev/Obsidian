import { createR2JsonHandler } from "#lib/r2JsonHandler.ts";

export const GET = createR2JsonHandler({
  cachePath: "/api/collections",
  objectKey: "collections.json",
  missingMessage:
    'Collections file "collections.json" not found in the FILES bucket.',
});
