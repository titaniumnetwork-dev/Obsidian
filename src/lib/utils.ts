import { goto } from "$app/navigation";
import { page } from "$app/state";

export function setURLParam(param: string, value: string) {
  const url = new URL(page.url.href);
  url.searchParams.set(param, value);
  goto(url, { replace: true, reset: false });
}

export function removeURLParam(param: string) {
  const url = new URL(page.url.href);
  url.searchParams.delete(param);
  goto(url, { replace: true, reset: false });
}
