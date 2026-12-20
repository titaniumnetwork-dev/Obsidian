import { getCatalog } from "#lib/catalog.ts";
import { resolveGameVersion } from "#lib/versions.ts";
import { error, json } from "@sveltejs/kit";
import { env } from "cloudflare:workers";
import type { RequestEvent } from "./$types";

function encodeKeyUrl(key: string) {
  return "/cdn/assets/" + key.split("/").map(encodeURIComponent).join("/");
}

async function listPrefix(bucket: R2Bucket, prefix: string) {
  const files: { url: string; size: number }[] = [];
  let cursor: string | undefined;

  do {
    const listed: R2Objects = await bucket.list({
      prefix,
      cursor,
      limit: 1000,
    });
    for (const object of listed.objects) {
      if (object.key.endsWith("/") && object.size === 0) continue;
      files.push({
        url: encodeKeyUrl(object.key),
        size: object.size,
      });
    }
    cursor = listed.truncated ? listed.cursor : undefined;
  } while (cursor);

  return files;
}

export async function GET({ platform, params, url }: RequestEvent) {
  const catalogData = await getCatalog(platform);
  const game = catalogData.find((item) => item.id === params.id);

  if (!game) {
    error(404, "Not found");
  }

  const resolved = resolveGameVersion(game, url.searchParams.get("version"));
  const ver = resolved?.assetVer;
  if (!ver) {
    error(404, "Game version not found");
  }

  const bucket = platform?.env?.FILES ?? env?.FILES;
  if (!bucket) {
    error(500, "R2 binding not found");
  }

  let files = [];
  const gameType = resolved.type || game.type;

  if (gameType === "HTML") {
    files = await listPrefix(bucket, `html/${game.id}/${ver}/`);
  } else if (gameType === "Flash") {
    files = await listPrefix(bucket, `flash/${game.id}/${ver}/`);
    if (files.length === 0) {
      const key = `flash/${game.id}/${ver}/${game.id}.swf`;
      const object = await bucket.head(key);
      if (object) {
        files = [{ url: encodeKeyUrl(key), size: object.size }];
      }
    }
  } else if (gameType === "Emulation") {
    files = await listPrefix(bucket, `emulation/${game.id}/${ver}/`);
    if (files.length === 0) {
      const romPath = (resolved.rom || "").replace(/^\/+/, "");
      if (!romPath) {
        error(404, "ROM path not found");
      }
      const key = `emulation/${game.id}/${ver}/${romPath}`;
      const object = await bucket.head(key);
      if (object) {
        files = [{ url: encodeKeyUrl(key), size: object.size }];
      }
    }
  } else {
    error(400, "Unsupported game type");
  }

  if (files.length === 0) {
    error(404, "Game assets not found");
  }

  const totalBytes = files.reduce((sum, file) => sum + file.size, 0);

  return json(
    {
      id: game.id,
      version: ver,
      totalBytes,
      files,
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}
