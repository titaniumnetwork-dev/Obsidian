<p align="center">
  <kbd>
    <img width="100px" src="https://raw.githubusercontent.com/titaniumnetwork-dev/Obsidian/refs/heads/main/static/assets/logo-180.png">
  </kbd>
</p>

<h1 align="center">
  Obsidian
</h1>

<p align="center">
  An u‍nblocked games website with full web ports, preserved Flash titles, and retro console emulators. Your save data and playtime are stored locally.
</p>

## Features

- Store for browsing games and adding them to your library
- Favorites, tags and collections
- Run several games at once, like Steam
- Playtime tracking
- Gameplay recording and custom keybinds
- Backup export and import
- Tab cloaking
- A few hidden secrets

To request games, report bugs or talk to other players, join the [TitaniumNetwork Discord](https://discord.gg/unblock).

## Development

Install the dependencies, then generate the Ruffle and EmulatorJS files. You only need to do this once.

```bash
pnpm install
pnpm build-assets
```

Start the dev server:

```bash
pnpm dev
```

`pnpm local` starts it in offline mode with placeholder game data and opens the browser.

To build for production and preview the result:

```bash
pnpm build
pnpm preview
```

## Deploying

Obsidian runs on [Cloudflare Workers](https://workers.cloudflare.com/). The Worker's settings and bindings are in `cloudflare.config.ts`. Set up the R2 bucket and rclone (below) before your first deploy, then log in and deploy:

```bash
pnpm exec cf auth login
pnpm run deploy
```

This runs `pnpm sync-art` first, which copies game art from R2 into `static/cdn` so it's served as free static files. Art for new games loads from R2 until the next deploy. If you replace existing art, you have to deploy again for it to show up.

Variables starting with `PUBLIC_` are read from `.env` at build time, so deploy again after changing one. Copy `.env.example` to `.env` to get started.

## Game files

Games are stored in an R2 bucket and uploaded with [rclone](https://rclone.org/).

### Create the bucket

1. In the Cloudflare dashboard, create an R2 bucket named `files`.
2. Go back to the R2 overview, click Manage API Tokens and copy the S3 API URL.
3. Create an account API token with "Object Read & Write" permission, applied only to the `files` bucket.
4. Save the Access Key ID and Secret Access Key.

### Set up rclone

On macOS:

```bash
brew install rclone
```

On Linux:

```bash
sudo -v ; curl https://rclone.org/install.sh | sudo bash
```

On Windows, get it from the [rclone downloads page](https://rclone.org/downloads/).

Run `rclone config`, choose `n` for a new remote and answer the prompts. The option numbers can change between rclone versions.

| Prompt               | Answer                                  |
| -------------------- | --------------------------------------- |
| Name                 | `files`                                 |
| Type of storage      | S3 (4)                                  |
| Provider             | Cloudflare R2 (7)                       |
| env_auth             | `false`                                 |
| access_key_id        | Your Access Key ID                      |
| secret_access_key    | Your Secret Access Key                  |
| Region               | Auto (1)                                |
| Endpoint             | Your S3 API URL, including the https:// |
| Edit advanced config | `n`                                     |
| Keep this remote     | `y`                                     |

Then quit with `q`.

### Upload games

Add a `.rclone-ignore` file to your games folder:

```
.DS_Store
**/.DS_Store
README.md
.rclone-ignore
.gitignore
```

Then run this from the same folder:

```bash
rclone sync ./ files:files --checksum --progress --transfers 32 --checkers 64 --fast-list --buffer-size 64M --exclude-from .rclone-ignore
```

`sync` also deletes anything in the bucket that isn't in your folder.

### Serve games straight from R2

By default every game file goes through the Worker and counts as a billed request. If you set `PUBLIC_GAME_CDN` to a public R2 domain, most game files load from there instead. HTML and a few loader files still use the Worker, and so does anything R2 can't serve.

One R2 domain covers every domain the site runs on. Game URLs don't change, so saves aren't affected.

1. In the `files` bucket, go to Settings -> Custom Domains and add a domain such as `files.example.com`. This makes the whole bucket public.
2. If that zone has a wildcard Workers route such as `*/*`, go to Workers Routes and add `files.example.com/*` with the Worker set to None. Otherwise the Worker answers on this domain too.
3. Add a Response Header Transform Rule where the hostname equals `files.example.com`. Set `Access-Control-Allow-Origin` and `Access-Control-Expose-Headers` to `*`.
4. Add a Cache Rule for the same hostname. Make it eligible for cache, ignore the origin's cache headers and set the edge and browser TTL to 30 days. Set the TTL for 404s to 1 minute.
5. Turn on Smart Tiered Cache under Caching -> Tiered Cache.
6. Set `PUBLIC_GAME_CDN="https://files.example.com"` in `.env` and deploy.

## Main domains

Set `PUBLIC_MAIN_DOMAINS` in `.env` to a comma-separated list, for example `"example.com,*.example.org"`. `example.com` also matches `www.example.com`, and `*` matches every domain.

Main domains skip the Workspace gate, show plain text instead of the cipher font and can be indexed by search engines. All other domains keep the gate and the cipher font, block crawlers in `/robots.txt` and mark pages `noindex`.

## Ads

Ads use Adsterra. Fill in the `PUBLIC_ADSTERRA_*` values in `.env` and list the domains that should show ads in `PUBLIC_AD_DOMAINS`.

## Discord Rich Presence

This is optional. The setting stays hidden until the KV namespace and the three required secrets are set.

1. Create an application in the [Discord Developer Portal](https://discord.com/developers/applications). Under OAuth2 -> Redirects, add:
   - `https://<your-main-domain>/api/discord/callback` for production
   - `https://localhost:5173/api/discord/callback` for local development
2. Create a KV namespace and put its ID under `DISCORD_SESSIONS` in `cloudflare.config.ts`:
   ```bash
   pnpm exec cf kv namespaces create --title discord-sessions
   ```
3. Set `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET` and `SESSION_SECRET` in `.env` for local development, and on the Worker under Settings -> Variables and Secrets for production. Generate `SESSION_SECRET` with `openssl rand -hex 32`.

These are optional and go in the same places:

- `DISCORD_PUBLIC_ORIGIN`: your main `https://` domain, used for Rich Presence icons, store links and the OAuth callback on mirror domains. Defaults to the domain of the current request.
- `DISCORD_REDIRECT_URI`: the full callback URL, if it isn't `<DISCORD_PUBLIC_ORIGIN>/api/discord/callback`.
- `DISCORD_ALLOWED_ORIGINS`: comma-separated mirror origins that can use the login, for example `https://example.com,https://*.example.com`. If unset, any `https://` origin can.
- `DISCORD_API_PROXY_URL`: defaults to `https://discord.com/api/v10`.

## Credits

Made by [Nebelung](https://github.com/Nebelung-Dev). Licensed under AGPL-3.0.
