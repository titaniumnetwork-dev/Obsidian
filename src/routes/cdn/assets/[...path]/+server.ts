import { createCdnAssetHandlers } from "#lib/server/cdnAssetHandler.ts";

export const { HEAD, GET } = createCdnAssetHandlers();
