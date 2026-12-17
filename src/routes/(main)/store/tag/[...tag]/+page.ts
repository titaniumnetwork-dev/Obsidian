import { resolveTag } from "#lib/tags.ts";

export async function load({ params }) {
  return { tag: resolveTag(params.tag) };
}
