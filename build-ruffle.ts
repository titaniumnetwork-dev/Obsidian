import { cpSync, mkdirSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname } from "node:path";

const require = createRequire(import.meta.url);
const ruffleDir = dirname(require.resolve("@ruffle-rs/ruffle/package.json"));

rmSync("static/rt/r", { recursive: true, force: true });
mkdirSync("static/rt", { recursive: true });
cpSync(ruffleDir, "static/rt/r", {
  recursive: true,
  filter: (src) => !src.endsWith(".map"),
});

console.log("Copied runtime files to static/rt/r/");
