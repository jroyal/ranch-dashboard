# Royal Ranch production

Open [Royal Ranch Dashboard](https://dashboard.royalranch.net) and sign in through Cloudflare Access.
The Worker serves only the Vite build. The tools host serves data through the existing Cloudflare Tunnel.
The private preview remains available at port 5178. Browser pins stay with the original address.

## Routing and access

Keep the proxied tunnel CNAME for `dashboard.royalranch.net`.
The Worker route `dashboard.royalranch.net/*` serves `ranch-dashboard`.
The more specific route `dashboard.royalranch.net/api/*` has no Worker.
Keep the production workers.dev route disabled. Enable version URLs only with the dashboard Access application protecting previews.

Royal Ranch Dashboard protects the entire hostname for 720 hours per login.
Its allow policy copies the group and explicit email from Royal Ranch Uploads at launch.
Royal Ranch Dashboard Family is a separate Allow policy with three individual email addresses at precedence 2.
It covers the dashboard and its version previews. The original Allow policy remains at precedence 1.
To change family access, edit the email list in Cloudflare Access under Royal Ranch Dashboard.
To roll back this addition, remove only Royal Ranch Dashboard Family from the dashboard.
Confirm the original policy remains and repeat the signed-out and upload checks.

Review both applications when membership rules change. Policy changes do not automatically propagate.
Royal Ranch Ecowitt uploads bypasses Access only for `/api/ingest/ecowitt/*`.
The origin checks each hub token. Capture stays disabled.

Keep these tunnel rules in order on this hostname.

1. Send `^/api/ingest/ecowitt/[a-zA-Z0-9_-]{32}$` to `http://localhost:8765`.
2. Send `^/api` to `http://127.0.0.1:8767`.
3. Require Access verification on the second rule with the account team name and dashboard application audience.

The first rule accepts the current token format. Only POST can submit observations.
Before changing token formats, update the first rule. Never put a token in Cloudflare settings or logs.
Cloudflared verifies the Access token. Local processes can reach port 8767 without Access.
The read service disables ingestion and capture. It uses GET and defaults PostgreSQL transactions to read-only.
Keep ports 8765, 8766, 8767 and 5178 off the public internet.

## Read service on tools

The service uses the ranch-data Python 3.11 environment and Debian GDAL.
It reads the database URL and forecast coordinates from the private ranch-data environment file.
Keep the [map cache](map.md) available for production and preview.

1. From `~/ranch-data`, run `uv --cache-dir .uv-cache sync --frozen` if the environment is missing.
2. Confirm that PostgreSQL, the Docker API and cloudflared are running.
3. From `~/ranch-dashboard`, run `systemctl --user enable --now "$PWD/tools/ranch-dashboard-api.service"`.
4. After unit changes, run `systemctl --user daemon-reload`.
5. After code or unit changes, run `systemctl --user restart ranch-dashboard-api`.
6. Check `systemctl --user is-active ranch-dashboard-api`. Expect `active`.
7. Check `loginctl show-user "$USER" -p Linger`. Expect `Linger=yes` for startup without login.

## Release

Use the tools host with the authenticated Cloudflare CLI. Keep the API base URL unset.
The deployment directory isolates Cloudflare dependencies from Vite. The CLI deploys assets only.
Maintain Access, tunnel settings and zone routes separately.

1. From `~/ranch-dashboard`, run `pnpm check`.
2. Run `pnpm test`.
3. Run `python3 -B tools/test_map_tiles.py`.
4. Run `pnpm run deploy --dry-run`. Expect an assets-only build without bindings.
5. Confirm both Access applications and the API route exclusion before publishing.
6. Run `pnpm run deploy`.
7. Check both routes and verify Access on version URLs after each release.

## Validation

1. Open the dashboard, Weather, Map and `/api/dashboard` in a signed-out browser. Expect Access login for each request.
2. Sign in with an allowed account. Check energy, station time, forecasts and map tiles.
3. If data is missing, check `curl -fsS http://127.0.0.1:8767/api/health`. Expect JSON with status ok.
4. Check `/api/weather`, `/api/dashboard` and `/api/map/info` on the same listener. Expect HTTP 200.
5. If local reads succeed, check the tunnel audience and Access applications.
6. Send a POST with an invalid 32-character token of zeros to the upload path. Expect HTTP 404.
7. If login appears, check the specific bypass and rule order immediately.
8. In `~/ranch-data`, run this check each minute for five minutes.

```sh
docker compose exec -T postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"' <<'SQL'
SELECT h.slug, now() - max(received_at) AS age,
       count(*) FILTER (WHERE received_at > now() - interval '5 minutes') AS accepted
FROM weather_hubs h LEFT JOIN weather_ingest_receipts r
ON r.hub_id = h.id AND r.parse_status = 'accepted'
GROUP BY h.slug;
SQL
```

Expect about five accepted readings per hub. If either stops, check the Docker API before changing hub settings.

## Recovery

The launch backup is private at `~/.local/state/ranch-dashboard/deploy-20261223/` on tools.
It contains the previous tunnel, DNS, Access and route settings. Never publish it.

1. For a frontend regression, restore the last working Worker version from Deployments.
2. To withdraw the initial release, remove only the dashboard Worker catch-all route.
3. Keep the API exclusion and both Access applications active.
4. For an upload outage, compare current tunnel rules with `tunnel.json` in the backup.
5. If necessary, restore only this hostname's previous `^/api` rule to `http://localhost:8765`.
6. Preserve other hosts and confirm the current tunnel version before saving.
7. Repeat the validation checks. The previous Docker API lacks weather and map reads.
8. After restoring the original API routing, stop the read service with `systemctl --user disable --now ranch-dashboard-api`.

Never remove dashboard protection while the original API is routed publicly.
Do not revert the ingestion schema or stop the Docker API for a dashboard rollback.

## Protected version previews

Royal Ranch Dashboard protects both `dashboard.royalranch.net` and the `preview_worker` destination for `ranch-dashboard`.
Both destinations use the same Access audience and membership policies.
Keep the Ecowitt upload exception on the production hostname only.

1. Check both destinations in Royal Ranch Dashboard under Cloudflare Access.
2. Check that Version URLs are enabled for the existing Worker.
3. From `~/ranch-dashboard`, run `pnpm run preview:upload moon --dry-run`. Expect the ASSETS binding.
4. Run `pnpm run preview:upload moon`. Expect a new version and the moon alias.
5. Open both returned URLs in a signed-out browser.
6. Check `/weather`, `/api/weather`, and a JavaScript asset. Expect Access login for each request.
7. If a request bypasses login, disable Version URLs immediately in Workers & Pages under Settings > Domains & Routes.
8. Sign in to the [moon preview](https://moon-ranch-dashboard.royal.workers.dev/weather).
9. Compare Weather, Overview and Map with production. Expect current observations and map tiles.
10. If a read returns 401, sign in again. If the problem continues, check both destinations and the tunnel audience.

The upload command uses `cf workers versions create --mode preview --preview-alias moon`.
Use a different alias for another review. The production release command builds without the preview proxy.
Browser storage stays separate for each hostname.

To roll back a preview, upload the previous reviewed source with the same alias.
To stop all previews, disable Version URLs first. Set `previewUrls` to `false` in the deployment configuration.
Confirm the preview addresses stop serving the application. Keep the production hostname and API exclusion active.

## Standalone rainfall

The [rain preview](https://rain-ranch-dashboard.royal.workers.dev/weather) uses the WH40 gauge.
Overview shows today's rain. Weather shows the rain rate and seven totals in inches.
The current day and the last 24 hours cover different periods.

1. Check the observation fields in `~/ranch-data/docs/specs/weather-dashboard-api.md`.
2. Compare the dashboard with Rainfall in Ecowitt at the same station time.
3. If a dash appears, check the gauge and the latest gateway receipt.
4. If the hourly totals are missing, check the read service revision.
5. To roll back the display, deploy the previous frontend. The additional API fields can stay active.
