import { reroutePath } from "#lib/routes.js";

export function reroute({ url }) {
  return reroutePath(url.pathname);
}
