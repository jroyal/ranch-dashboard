# Workstreams

| Workstream | Status | Scope |
| --- | --- | --- |
| Foundation | Complete | Routing, shared shell, theme, and live overview; implementation `62165ac` |
| Energy | Complete | Energy dashboard extraction and polling; implementation `597de5b` |
| Weather | Iterating on Outlook | Ranch observations and selectable Open-Meteo and NWS forecasts |
| Overview expansion | Backlog | Additional overview information |
| Cameras | Backlog | [Stealth Cam research](game-cameras.md) · Source reviewed. Live access untested. |
| Deployment | Live | [Cloudflare Worker, Access and API routing](production.md) · `57930e7` |
| Map | Live | [Aerial photos, heights, boundary and browser pins](map.md) |
| Alerts | Backlog | Alert views |

## Earlier validation history

Independent QA passed against the live API and simulated HTTP 503 responses.
QA checked keyboard tabs, theme persistence, and layouts at 320, 390, and 1440 pixels.
A Playwright clock check confirmed the five-minute refresh. No deployment was made.

Regression tests: `0408dbd`. Mobile chart fixes: `5514d5a` and `aa19d8c`.

Shared formatting: `ebb1d27`.

Weather validation passed: 18 frontend tests, checks and build, and 47 backend tests.
Independent mobile and desktop QA passed, including failure states. Owner feedback remains pending.
Production does not yet serve Weather. No deployment was made.

Outlook revision uses hourly temperature columns and daily range bars (`4d30ac7`).
Independent mobile and desktop visual review passed.

Right now presents all 22 reported sensor types in expandable groups.
Frontend commits: `240f4dd`, `d646993`, `a7220fc`, and `df7ea16`.
Backend sensor series commit: `1b0919f`.
The build, checks, and 18 frontend tests passed. Browser review checked 320, 390, and 1440 pixels in both themes.
QA reverified wind behavior. The owner preview remains local, with feedback pending.
No deployment was made.

Outlook is the only Weather view. All 16 remaining tests, code checks, and the build passed.
Browser checks confirmed that old Planner links and saved preferences open Outlook.

Right now shows Outdoor, Barn, and Trailer temperatures and humidity. The Trailer location needs confirmation.
All 16 tests, code checks, and the build passed. Each history opened at 320, 390, and 1440 pixels.

Weather shows receipt and forecast retrieval times without availability badges. Stale and missing data warnings remain inline.
All 17 tests, code checks, and the build passed. The browser preview showed both timestamps.

Outdoor humidity shows a percentage. The details explain vapor pressure deficit. All 17 tests, checks, and the build passed.

Rain cards and history use inches. All 17 tests, checks, and the build passed. Browser checks confirmed totals and rates.

Energy now shows solar power, ranch use, battery activity, and estimated daily totals first.
The daily counter scale still needs verification. All 19 tests, code checks, and the build passed.
Independent browser review confirmed both chart lines at 320, 390, and 1440 pixels.
The detailed charts and history tabs passed phone checks. The change is in local preview only.

Weather hides barometric pressure and empty sensor groups. Pressure collection continues. All 20 tests, checks, and the build passed.

Mobile navigation opens only from the menu button. Desktop navigation stays visible.
Touch emulation confirmed that a left-edge swipe leaves the menu closed. The weekly forecast uses equal bar heights.
All 20 tests, checks, and the build passed. Labels fit at 320, 402, and 1440 pixels.

Weekly temperatures use colored bars without background tracks. Mobile dark mode, all 20 tests, checks, and the build passed.

The menu button and all three tap dismissal methods passed in Chromium touch emulation. All 20 tests, checks, and the build passed.

Weather sensor history uses graphs without raw reading tables. The station receipt time appears once.
The Trailer card omits the location note. All 20 tests, checks, and the build passed.
Mobile preview checks confirmed 15 charts and no tables with Trailer and the weather widgets open.

Map preview uses tile renderer `c26e7de` and interface `8231971`. All 22 frontend and three tile tests passed.
Independent browser checks covered layers, zoom and pin management at phone and desktop widths.
Shared pins and additional geometry types remain future work.

Map uses the full viewport with cached USDA and USGS surroundings. All 22 frontend and three map tests passed.
Browser checks confirmed full coverage at 320, 390 and 1440 pixels. The local preview retains pin and layer controls.

## Production launch, 2026-12-23

The owner confirmed sign-in. Cloudflare recorded successful homepage, weather and dashboard API requests.
Both hubs supplied five accepted observations each in five consecutive minutes. EG4 collected a new sample.
All five map layers returned PNG images locally. Signed-out requests redirected to Access.
The frontend checks, 22 frontend tests, three map tests, 47 backend tests and deployment dry run passed.
See [recovery and validation](production.md).

## Weather, 2026-12-23

Weather calculates the moon phase and illumination each minute with Astronomy Engine.
The next full and new moon dates use ranch time.
Checks, all 23 tests and the production build passed. Browser review and deployment remain pending.

## Protected moon preview, 2026-12-23

Uploaded version `6135fd32` with sample weather. Production retained 100% of traffic on `73a4ab49`.
Both preview addresses redirected signed-out page, asset and weather requests to Access. Signed-in review remains pending.

## Live preview API, 2026-12-23

The moon alias now serves version `c9d5abb9`. The dashboard and version previews share one Access application.
Production retained version `73a4ab49`. Checks, 29 tests, the build and both deployment dry runs passed.
All 15 signed-out checks redirected to the same Access audience. Local dashboard, weather and map reads returned HTTP 200.
The signed-in browser comparison remains pending.

## Forecast moon icons, 2026-12-23

Hourly and weekly icons use the start time of each forecast period.
Checks, all 29 tests and the build passed. Local Chromium checks passed for both providers at 320 and 1440 pixels.
The moon alias serves version `aa882156`. Both preview URLs required Access for Weather, the API and the JavaScript asset.
Production retained version `73a4ab49`. Signed-in preview review remains pending.

## Weather release, 2026-12-23

Cloudflare serves commit `e4dbffc` as version `fb99e882` for all production traffic.
Checks, 29 frontend tests, three map tests and the deployment dry run passed.
The routes stayed unchanged. Signed-out production and preview requests required Access.
All four local API reads succeeded. The invalid upload returned HTTP 404.
Both hubs supplied one accepted reading per minute during the previous five complete minutes.
Signed-in production review remains pending.

## Standalone rain gauge, 2026-12-23

The rain preview uses version `d3580662`. Production retains the previous frontend.
Checks, 29 frontend tests, 52 backend tests and the build passed.
Chromium showed matching daily totals on Overview and Weather at 320, 390 and 1440 pixels.
Rainfall details opened without overflow. Both preview addresses required Access.
The read service returned both additional totals. Both forecast providers recovered after startup.
Signed-in preview review remains pending.

## Station card layout, 2026-12-23

The rain preview serves version `b7c426ac`. All station cards use one button layout and a shared history selection.
Checks, 29 tests and the build passed. Chromium confirmed aligned readings at 320 and 390 pixels.
All seven primary history panels opened below their rows at 320, 390 and 1440 pixels.
Both preview addresses required Access for Weather, the script and the API. Production remains unchanged.

## Weekly moon phases, 2026-12-23

The rain preview serves version `a994ceca`. Only the weekly forecast shows moon phases.
Checks, all 29 tests and the build passed. Both preview addresses required Access for Weather, the API and the script.
Production remains unchanged.

## Dashboard design review, 2026-12-23

The [protected preview](https://rain-ranch-dashboard.royal.workers.dev/weather) serves version `c4adb061`.
The [design principles](design-principles.md) cover all four views. Production remains unchanged.
Checks, 34 frontend tests, three map tests and the build passed.
Local Chromium checks covered both themes at 320, 390, 1366 and 1440 pixels.
Keyboard controls, shared selections, invalid parameters, stale readings and HTTP 503 recovery passed.
The desktop forecast fits all 24 hours. Phone charts keep watt values and units together.
All 16 signed-out checks required Access. The signed-in preview awaits owner review.

## Dashboard design release, 2026-12-23

Cloudflare deployed commit `3549fac` as version `4e631785` for all production traffic.
Checks, 34 frontend tests, three map tests and the deployment dry run passed.
Signed-out requests to all four pages, three API paths and two version addresses required Access.
The API exclusion stayed active. The invalid upload returned HTTP 404.
All four local reads returned HTTP 200. Both forecast providers reported normal status.
Each hub reported five accepted readings in each of five consecutive checks at one-minute intervals.
Signed-in production review remains unverified.

## Wind layer, 2026-12-23

The protected wind preview serves version `61116899`. Production remains unchanged.
Checks, 41 frontend tests, three map tests and the build passed.
Local Chromium checks covered 320, 390 and 1366 pixels, motion, zoom, pan, pause and reduced motion.
Signed-out requests for Map, weather, map information and JavaScript required Access on both preview addresses.
Signed-in preview review remains pending.
