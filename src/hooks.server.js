import { ISOLATION_HEADERS } from "#lib/cache.js";
import { getMetaDataForRoute } from "#lib/metadata.js";
import { sequence } from "@sveltejs/kit/hooks";
import { env, waitUntil } from "cloudflare:workers";

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function withHeaders(response, headers) {
  const apply = (target) => {
    for (const [name, value] of Object.entries(headers)) {
      target.headers.set(name, value);
    }
    return target;
  };
  try {
    return apply(response);
  } catch {
    return apply(new Response(response.body, response));
  }
}

async function securityHeaders({ event, resolve }) {
  event.platform ??= {};
  event.platform.env ??= env;
  event.platform.caches ??= globalThis.caches;
  event.platform.ctx ??= event.platform.context ??
    event.context ?? { waitUntil };

  const response = await resolve(event);
  if (response.headers.has("Cross-Origin-Resource-Policy")) {
    return response;
  }

  return withHeaders(response, ISOLATION_HEADERS);
}

async function handleSocialBots({ event, resolve }) {
  const url = event.url;
  if (url.pathname.startsWith("/cdn/") || url.pathname.startsWith("/api/")) {
    return resolve(event);
  }

  const userAgent = event.request.headers.get("user-agent") || "";

  const isSocialBot =
    /Discordbot|Twitterbot|facebookexternalhit|LinkedInBot/i.test(userAgent);
  const isGoogleBot =
    /Googlebot|Google-InspectionTool|Storebot-Google|GoogleOther/i.test(
      userAgent,
    );

  if (!isSocialBot && !isGoogleBot) {
    return resolve(event);
  }

  const pathSegments = url.pathname.split("/").filter(Boolean);
  const metaData = await getMetaDataForRoute(pathSegments, url, event.platform);

  if (metaData) {
    const safeTitle = escapeHtml(metaData.title);
    const safeDescription = escapeHtml(metaData.description);
    const safeImage = escapeHtml(metaData.image);
    const safeSiteName = escapeHtml(metaData.siteName);
    const safeUrl = escapeHtml(url.href);
    const safeOrigin = escapeHtml(url.origin);

    if (isSocialBot) {
      const html = `<!DOCTYPE html>
            <html lang="en">
            <head>
                <meta charset="utf-8" />
                <title>${safeTitle}</title>
                <meta property="og:title" content="${safeTitle}" />
                ${safeDescription ? `<meta property="og:description" content="${safeDescription}" />` : ""}
                <meta property="og:image" content="${safeImage}" />
                <meta property="og:url" content="${safeUrl}" />
                <meta property="og:type" content="website" />
                ${safeSiteName ? `<meta property="og:site_name" content="${safeSiteName}" />` : ""}
                <meta name="twitter:title" content="${safeTitle}" />
                ${safeDescription ? `<meta name="twitter:description" content="${safeDescription}" />` : ""}
                <meta name="twitter:image" content="${safeImage}" />
                ${metaData.large ? `<meta name="twitter:card" content="summary_large_image">` : ""}
                <meta name="theme-color" content="#e5e5e5">
            </head>
            <body></body>
            </html>`;

      return new Response(html, {
        headers: { "content-type": "text/html;charset=UTF-8" },
      });
    }

    if (isGoogleBot) {
      const googleHeadTags = `
          <title>${safeTitle}</title>
          ${safeDescription ? `<meta name="description" content="${safeDescription}" />` : ""}
          <link rel="icon" type="image/png" href="${safeOrigin}/assets/logo.png" />
          <link rel="apple-touch-icon" href="${safeOrigin}/assets/logo.png" />
          <meta property="og:title" content="${safeTitle}" />
          ${safeDescription ? `<meta property="og:description" content="${safeDescription}" />` : ""}
          <meta property="og:image" content="${safeImage}" />
          <meta property="og:url" content="${safeUrl}" />
          <meta property="og:type" content="website" />
          <meta property="og:site_name" content="${safeSiteName || "Obsidian"}" />
        `;

      return resolve(event, {
        transformPageChunk: ({ html }) =>
          html
            .replace(/<title>.*?<\/title>/is, "")
            .replace(
              /<meta[^>]+(?:name|property)=["'](?:description|og:[^"']+)["'][^>]*>/gi,
              "",
            )
            .replace(
              /<link[^>]*rel=["'](?:shortcut |apple-touch-)?icon["'][^>]*>/gi,
              "",
            )
            .replace("<head>", `<head>${googleHeadTags}`),
      });
    }
  }

  return resolve(event);
}

export const handle = sequence(securityHeaders, handleSocialBots);
