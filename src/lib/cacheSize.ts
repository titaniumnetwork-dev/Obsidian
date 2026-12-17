export async function getCacheBytes(
  cache: Cache,
  requests: readonly Request[],
) {
  let bytes = 0;
  for (let i = 0; i < requests.length; i += 16) {
    const batch = requests.slice(i, i + 16);
    const sizes = await Promise.all(
      batch.map(async (req) => {
        const res = await cache.match(req);
        if (!res) return 0;
        const rawLen = res.headers.get("content-length");
        if (rawLen !== null && !res.headers.get("content-encoding")) {
          const len = Number(rawLen);
          if (Number.isFinite(len) && len >= 0) return len;
        }
        const blob = await res.blob();
        return blob.size;
      }),
    );
    for (const size of sizes) bytes += size;
  }
  return bytes;
}
