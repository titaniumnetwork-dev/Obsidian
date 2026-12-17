export type LinkId =
  "email" | "github" | "discord" | "youtube" | "tiktok" | "patreon";

const encoded: Record<LinkId, string> = {
  email: "t92Yu4WYpRWazJ2b5FGbwBEdy9GcwV3c",
  github: "==gbhlGZpNnYP9idlRWLrJ3b3RXZu1Wdp5WY0lGdv02bj5iY1hGdpd2LvoDc0RHa",
  discord: "==waj9Gbi5Wdvc2ZuQmcvN2cpR2LvoDc0RHa",
  youtube: "=smcvdHdl5ULtVXauFGdpRFQv02bj5SZiVHd19Weuc3d39yL6MHc0RHa",
  tiktok: "==wZy9mLrJ3b3RXZu1Wdp5WY0lGdA9SbvNmLr9GdrlGduc3d39yL6MHc0RHa",
  patreon: "=8SbvNmLu9WZyRXYw9yL6MHc0RHa",
};

export function getLink(id: LinkId) {
  const raw = encoded[id];
  return raw ? atob([...raw].reverse().join("")) : "";
}

export function openLink(id: LinkId) {
  if (typeof window === "undefined") return;
  const target = getLink(id);
  if (target) {
    window.location.assign(id === "email" ? `mailto:${target}` : target);
  }
}
