import adapter from "@sveltejs/adapter-cloudflare";
import { sveltekit } from "@sveltejs/kit/vite";
import tailwindcss from "@tailwindcss/vite";
import crypto from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import { defineConfig, loadEnv } from "vite";
import mkcert from "vite-plugin-mkcert";
import { cipherFontPlugin } from "./src/lib/build/cipher-font.ts";

function applyHeaders(
  req: IncomingMessage,
  res: ServerResponse,
  next: () => void,
) {
  res.setHeader("Cross-Origin-Embedder-Policy", "credentialless");
  res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
  res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
  if (req.url?.split("?")[0] === "/sw-cache.js") {
    res.setHeader("Service-Worker-Allowed", "/");
  }
  next();
}

export default defineConfig(({ command, mode }) => {
  if (command === "serve") {
    Object.assign(
      process.env,
      loadEnv(mode, process.cwd(), ["DISCORD_", "SESSION_"]),
    );
  }

  const buildSalt = crypto.randomBytes(6).toString("hex");

  return {
    envPrefix: ["VITE_", "PUBLIC_"],
    environments: {
      ssr: {
        optimizeDeps: {
          exclude: [
            "@sveltejs/kit",
            "@sveltejs/kit/hooks",
            "@sveltejs/kit/internal/server",
          ],
        },
      },
    },
    plugins: [
      {
        name: "headers",
        configureServer(server) {
          server.middlewares.use(applyHeaders);
        },
        configurePreviewServer(server) {
          server.middlewares.use(applyHeaders);
        },
      },
      mkcert(),
      cipherFontPlugin(),
      {
        name: "css-build-salt",
        apply: "build",
        generateBundle(_, bundle) {
          for (const [fileName, asset] of Object.entries(bundle)) {
            if (asset.type === "asset" && fileName.endsWith(".css")) {
              const suffix = `\n:root{--b-${buildSalt}:0}\n`;
              asset.source =
                typeof asset.source === "string"
                  ? asset.source + suffix
                  : Buffer.concat([
                      Buffer.from(asset.source),
                      Buffer.from(suffix),
                    ]);
            }
          }
        },
      },
      tailwindcss(),
      sveltekit({
        paths: {
          relative: false,
        },
        compilerOptions: {
          // Force runes mode for the project, except for libraries. Can be removed in svelte 6.
          runes: ({ filename }) =>
            filename.split(/[/\\]/).includes("node_modules") ? undefined : true,
        },
        adapter: adapter({ remoteBindings: mode !== "offline" }),
      }),
    ],
    resolve: {
      dedupe: [
        "svelte",
        "@codemirror/state",
        "@codemirror/view",
        "@codemirror/language",
      ],
    },
    optimizeDeps: {
      exclude: [
        "svelte-codemirror-editor",
        "codemirror",
        "@codemirror/lang-css",
        "@codemirror/language",
        "@codemirror/state",
        "@codemirror/view",
        "@lezer/highlight",
      ],
    },
  };
});
