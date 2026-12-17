import { reroutePath } from "#lib/routes.ts";
import type { Reroute } from "@sveltejs/kit/hooks";

export const reroute: Reroute = ({ url }) => reroutePath(url.pathname);
