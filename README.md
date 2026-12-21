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

- Large catalog of popular games and retro emulators
- Store to browse and add games to your personal library
- Favorites, tags, and game collections
- Run multiple games at once in a Steam-like UI
- Playtime tracking
- Gameplay recording and custom keybinds
- Export and import local backups
- Tab cloaking
- Extra settings and hidden secrets!

## Community

Request new games, report bugs, participate in events, and hang out with other players in the [TitaniumNetwork Discord](https://discord.gg/unblock).

### Building assets

Before running or building for the first time, generate the Ruffle and EmulatorJS assets:

```bash
pnpm build-assets
```

### Running locally

Run Obsidian in development mode:

```bash
pnpm dev
```

Or run in offline mode (with temp game data) and open it in your browser automatically:

```bash
pnpm local
```

### Building & previewing

Create a production build:

```bash
pnpm build
```

Preview the production build locally:

```bash
pnpm preview
```

### Deploying

Obsidian deploys to [Cloudflare Workers](https://workers.cloudflare.com/) with the Cloudflare CLI. Worker settings and bindings live in `cloudflare.config.ts`. Make sure you're logged in (`pnpm exec cf auth login`), then run:

```bash
pnpm deploy
```

Deploying first runs `pnpm sync-art`, which copies game art from R2 into `static/cdn` with the `files` rclone remote below. Art deployed this way is served as free static files. Art that isn't in the build still loads from R2, so new games work without a deploy, but replacing existing art needs one.

### Setup Cloudflare R2 Bucket

- Create Bucket
- Bucket name "files"
- Back to R2 overview
- Click Manage API Tokens
- Copy "S3 API" URL
- Create Account API Token
- Name: File uploader (or whatever)
- Permissions: "Object Read & Write"
- Apply to specific buckets only: "files"
- Save "Access Key ID" and "Secret Access Key"
- Download Rclone

Windows

```bash
sudo -v ; curl https://rclone.org/install.sh | sudo bash
```

MacOS

```bash
brew install rclone
```

### Setup Rclone Conenction to Cloudflare R2

- Run `rclone config`
- New remote (n)
- Name: files
- Type of storage: S3 (Option 4)
- Provider: Cloudfare R2 (Option 7)
- env_auth: Type false
- access_key_id: Paste your Access Key ID.
- secret_access_key: Paste your Secret Access Key.
- Region: Auto (1)
- Endpoint: Paste your S3 API URL (keep the https://).
- Edit advance config: No (n)
- Keep this "files" remote: Yes this is OK (y)
- Quit (q)

### Upload Games

Run `rclone sync ./ files:files --checksum --progress --transfers 32 --checkers 64 --fast-list --buffer-size 64M --exclude-from .rclone-ignore` in the games folder directory

.rclone-ignore

```
.DS_Store
**/.DS_Store
README.md
.rclone-ignore
.gitignore
```

## Main domains

Set `PUBLIC_MAIN_DOMAINS` in `.env` (and on the Worker) to a comma-separated list of your main domains, for example `PUBLIC_MAIN_DOMAINS="example.com,*.example.org"`. Use `*` to match every domain. A bare domain also matches its `www.` subdomain.

On a main domain:

- the Workspace entry gate is skipped
- text is shown as plain text instead of the cipher font
- search engines are allowed: `/robots.txt` permits crawling and pages get a description, canonical link and Open Graph tags

Every other domain keeps the gate and obfuscation, serves `Disallow: /` in `/robots.txt` and marks pages `noindex`.

## Adsterra

Rename `.env.example` to `.env` and configure values

## Discord Rich Presence

Obsidian supports Discord Rich Presence via Discord's Headless Sessions REST API. If the Discord environment variables or KV namespace are not configured, the Discord Rich Presence setting is automatically hidden.

1. Create a Discord Application in the [Discord Developer Portal](https://discord.com/developers/applications) and add your central OAuth2 Redirect URI under **OAuth2 -> Redirects**:
   - Production: `https://<your-main-domain>/api/discord/callback`
   - Local dev: `https://localhost:5173/api/discord/callback`
2. Create the KV namespace for encrypted Discord sessions and put the returned ID in `cloudflare.config.ts` (`DISCORD_SESSIONS`):
   ```bash
   pnpm exec cf kv namespaces create
   ```
3. Configure secrets locally in `.env` (see `.env.example`) and on the Worker under **Settings -> Variables and Secrets** in the Cloudflare dashboard before deploying (generate a 32-byte hex `SESSION_SECRET` with `openssl rand -hex 32`):
   - `DISCORD_CLIENT_ID`
   - `DISCORD_CLIENT_SECRET`
   - `SESSION_SECRET`
     Optional Worker secrets / vars:
   - `DISCORD_PUBLIC_ORIGIN` (your main `https://` domain, used for Rich Presence icons/store links and as the default central OAuth callback origin across mirror domains; defaults to the current request origin if unset)
   - `DISCORD_REDIRECT_URI` (explicit OAuth callback URL override; defaults to `<DISCORD_PUBLIC_ORIGIN>/api/discord/callback`)
   - `DISCORD_ALLOWED_ORIGINS` (comma-separated allowed mirror origins/patterns for KV handoff, e.g. `https://example.com,https://*.example.com`)
   - `DISCORD_API_PROXY_URL` (defaults to `https://discord.com/api/v10`)

## Developers

[Nebelung](https://github.com/Nebelung-Dev) - Creator and developer

## License

Obsidian uses the AGPL-3.0 license.
