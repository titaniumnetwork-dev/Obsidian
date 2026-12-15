import { createCdnAssetHandlers } from "#lib/server/cdnAssetHandler.js";

export const { HEAD, GET } = createCdnAssetHandlers();
