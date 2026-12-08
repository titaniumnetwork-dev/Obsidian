import adapter from "@sveltejs/adapter-cloudflare";
import { sveltekit } from "@sveltejs/kit/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import mkcert from "vite-plugin-mkcert";

export default defineConfig(({ mode }) => ({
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
        server.middlewares.use((req, res, next) => {
          res.setHeader("Cross-Origin-Embedder-Policy", "credentialless");
          res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
          res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
          next();
        });
      },
      configurePreviewServer(server) {
        server.middlewares.use((req, res, next) => {
          res.setHeader("Cross-Origin-Embedder-Policy", "credentialless");
          res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
          res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
          next();
        });
      },
    },
    mkcert(),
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
      adapter: adapter({
        platformProxy:
          mode === "offline"
            ? { configPath: "wrangler.json", remoteBindings: false }
            : { configPath: "wrangler.json" },
      }),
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
}));
