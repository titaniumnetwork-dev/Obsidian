import { resolveTag } from "#lib/tags.js";

export async function load({ params }) {
  return { tag: resolveTag(params.tag) };
}
