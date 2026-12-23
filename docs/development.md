# Development and recovery

## Run locally

1. Enable Corepack with `corepack enable`.
2. Install dependencies with `pnpm install`.
3. Start the API on `127.0.0.1:8765`, or set `VITE_API_BASE_URL` in `.env.local`.
4. Start the dashboard with `pnpm dev`.
5. Open the URL that Vite prints.

The dashboard should load and request API data. If data does not load, check the API and Vite proxy.
Do not commit `.env.local` or credentials.

## Weather local preview

The API preview requires Ecowitt schema revision `20260911_0002` and a running Postgres service.
The migration is a pre-existing uncommitted dependency in `~/ranch-data`. Do not alter or remove it.
Follow `~/ranch-data/docs/specs/weather-dashboard-api.md` for private configuration and API startup.

1. Start the temporary API on `127.0.0.1:8766` as described in the API runbook.
2. Start Vite with `VITE_DEV_API_PROXY_TARGET=http://127.0.0.1:8766 pnpm dev`.
3. Open `/weather`.
4. Check each source status and timestamp.
5. Switch between Open-Meteo and NWS.

The page should show station data and separate provider forecasts.
If a source is unavailable, follow the API runbook troubleshooting steps.
Keep coordinates in private server configuration. Stop the temporary API after validation.

## Current detached preview

The temporary API runs on localhost port `8766` in tmux session `ranch-weather-preview`.
The restricted LAN and Tailscale static preview runs on port `5178` in session `ranch-weather-frontend`.
The launcher at `~/.cache/ranch-dashboard-preview/serve.py` runs `tools/preview.py`. See the [map runbook](map.md).
The [production read service](production.md) runs separately on port 8767.

1. Check `http://127.0.0.1:5178/api/weather` for an HTTP 200 JSON response.
2. If the response fails, inspect both tmux sessions and the API runbook.
3. To stop the frontend preview, run `tmux kill-session -t ranch-weather-frontend`.
4. To stop the temporary API, run `tmux kill-session -t ranch-weather-preview`.

## Validate

1. Run `pnpm build`.
2. Run `pnpm check`.
3. Run `pnpm test`.
4. Check direct navigation to `/`, `/energy`, and `/weather`.
5. Check the affected routes and data states in a browser.

The commands should complete without errors. If a check fails, correct the issue and run it again.

`pnpm test` runs frontend regression tests with Vitest and happy-dom.
Browser checks cover chart layout and the actual refresh timer.

## Roll back

For Weather rollback, revert its frontend changes and API route and modules in dependency order.
Preserve the existing Ecowitt ingestion schema and collector. See the API runbook.

The initial known-good commit is `caeb344`. Later commits have dependencies on earlier commits.
For a full rollback, review later commits and revert dependent commits in reverse chronological order.
Include documentation and test commits when their contents depend on the reverted code.

1. Identify the affected commits with `git log --oneline`.
2. Review the commit with `git show <commit>`.
3. Revert each selected commit with `git revert <commit>`, starting with the newest.
4. Run the validation steps again.
5. Deploy the reverted build through the normal deployment process.

The previous behavior should return. If it does not, inspect the deployment and API routing.
Coordinate production changes with the owner.
