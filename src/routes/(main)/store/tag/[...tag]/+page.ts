import { resolveTag } from "#lib/tags.ts";
import type { PageLoadEvent } from "./$types";

export async function load({ params }: PageLoadEvent) {
  return { tag: resolveTag(params.tag) };
}
