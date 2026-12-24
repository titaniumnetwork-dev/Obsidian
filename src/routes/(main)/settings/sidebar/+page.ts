import { browser } from "$app/env";
import { redirect } from "@sveltejs/kit";

export function load() {
  if (browser && !window.matchMedia("(min-width: 48rem)").matches) {
    redirect(307, "/settings/general");
  }
}
