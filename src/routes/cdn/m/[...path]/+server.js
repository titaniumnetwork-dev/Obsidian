import {
  createCdnAssetHandlers,
  resolveCdnAliasPath,
} from "#lib/server/cdnAssetHandler.js";

export const { HEAD, GET } = createCdnAssetHandlers(resolveCdnAliasPath);
