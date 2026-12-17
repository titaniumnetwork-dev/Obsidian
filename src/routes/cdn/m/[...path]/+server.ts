import {
  createCdnAssetHandlers,
  resolveCdnAliasPath,
} from "#lib/server/cdnAssetHandler.ts";

export const { HEAD, GET } = createCdnAssetHandlers(resolveCdnAliasPath);
