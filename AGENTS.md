# AGENTS.md

## Stack
- Tauri 2 desktop app + SvelteKit 5 (Svelte 5 runes: `$state`/`$props`/`$effect`/`$derived`) + TypeScript + Tailwind CSS v4.
- SvelteKit uses `adapter-static` (`prerender = true` in `src/routes/+layout.ts`); no SSR. Frontend builds to `build/`.
- Tailwind v4 via the `@tailwindcss/vite` plugin — there is **no `tailwind.config`**; global CSS lives in `src/app.css`.
- Nearly all logic is in the SvelteKit frontend. `src-tauri/src/lib.rs` is still the stock template (only a `greet` command); JS talks to the OS via Tauri plugins (fs, sql, store, dialog, opener).

## Commands
- `npm run dev` — Vite dev server on port 1420 (`strictPort`), frontend only.
- `npm run tauri dev` / `npm run tauri build` — run/build the desktop app (requires Rust toolchain). `beforeDevCommand`/`beforeBuildCommand` already call `npm run dev`/`npm run build`; devUrl is `localhost:1420`.
- `npm run check` — typecheck + Svelte check; the only lint/type gate (no eslint/prettier configured).
- `npm run build` — static frontend build to `build/`.

## Architecture
- `src/routes/+page.svelte` — single-page orchestrator: owns app state, the `<audio>` player, WebSocket lifecycle, and persists config via `LazyStore("config.json")` (e.g. `IP_SERVER`).
- `src/lib/core/db.ts` — SQLite via `@tauri-apps/plugin-sql`; schema is created in `initDB()` (tables `pls`, `music`, `pls_music`). `syncMusic()` also downloads audio to `AppLocalData/music/<id>.mp3` via `core/main.ts`.
- `src/lib/stores/config.ts` — Svelte stores `IP_SERVER`, `API_DOWNLOAD` (derived), `ONLINE`.
- `src/lib/interfaces/` — plain TS types (`Music`, `Playlist`, `MessageRes`, ...).
- `src/lib/sections/` — UI components (sections plus `Modals/`). `src/lib/functionalities/FuncWebSocket.svelte` is a renderless WebSocket message handler.

## External server (not in this repo)
The app is a client for a separate backend (IP configurable in-app). `IP_SERVER` accepts `host` (defaults to port `8000`) or `host:port`. Base URLs come from derived stores in `src/lib/stores/config.ts` (`API_BASE`, `API_DOWNLOAD`, `WS_BASE`) — never hardcode `:8000` in components. Online flows use:
- REST: `GET /`, `GET /get_musics/?value_search=&playlist_id=`, `GET /get_playlists/`, `GET /download/<id>`
- WebSocket `ws://<IP_SERVER>:8000` — outgoing `{command, content}`, incoming `{command_received, message, response}`
- `ONLINE` store reflects server reachability; when offline, playback/listing falls back to local SQLite + files in `AppLocalData`. Online flows can't be tested in dev without that server running.

## Gotchas
- `src/routes_copy/` is a stale abandoned duplicate of `src/routes` (untouched since the first commit). Do not edit; it is not part of the app.
- `src-tauri/2` is an accidental tracked file containing `npm install` output — ignore it.
- `src-tauri/target/` (Rust artifacts) and `src-tauri/gen/` (Tauri mobile codegen, produced by `tauri android`/`ios` commands) are untracked build output that pollute `git status`; they are not in `.gitignore`.
- Vite is configured to not watch `src-tauri/`.
- UI strings and comments are Spanish (mixed with English); keep that when editing copy.
- `tsconfig.json` extends `.svelte-kit/tsconfig.json` with `strict` + `checkJs`. Run `svelte-kit sync` (already part of `npm run check`) after changing routes/aliases.
