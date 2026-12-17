import { bindings, defineConfig } from "cf/config";

export default defineConfig((ctx) => {
  const remote = ctx.mode !== "offline";

  return {
    worker: {
      name: "obsidian",
      compatibilityDate: "2026-12-04",
      env: {
        FILES: bindings.r2({ name: "files", dev: { remote } }),
        DISCORD_SESSIONS: bindings.kv({
          id: "81c3d4cbe1a44af186cc2d95808ccfe7",
          dev: { remote },
        }),
      },
    },
  };
});
