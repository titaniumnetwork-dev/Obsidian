import { goto } from "$app/navigation";
import { page } from "$app/state";

export function setURLParam(param, value) {
  const url = new URL(page.url.href);
  url.searchParams.set(param, value);
  goto(url, { replace: true, reset: false });
}

export function removeURLParam(param) {
  const url = new URL(page.url.href);
  url.searchParams.delete(param);
  goto(url, { replace: true, reset: false });
}
