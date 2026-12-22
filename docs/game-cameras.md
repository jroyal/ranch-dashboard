# Stealth Cam Command photos

**Backlog · Research only · 22 December 2026**

The first goal is to show the latest photo and capture time for each ranch camera.
The ranch already uses [Stealth Cam Command](https://www.stealthcamcommand.com/).
We reviewed the community integration's source code. We did not sign in or test a camera.

## How the Home Assistant integration works

The integration is an API client with an image cache.
It retrieves structured data directly from Command. The reviewed photo retrieval code does not parse web pages or automate a browser.

- The [Python client](https://github.com/Malklor/ha_command_integration/blob/main/custom_components/stealthcam_command/stealthcam_api/client.py) signs in with an account email and password. It uses an access token to request camera status and photo metadata.
- The [coordinator](https://github.com/Malklor/ha_command_integration/blob/main/custom_components/stealthcam_command/coordinator.py) checks for updates at regular intervals.
- The [camera component](https://github.com/Malklor/ha_command_integration/blob/main/custom_components/stealthcam_command/camera.py) downloads photos from the returned URLs. It caches image data in memory and serves it through Home Assistant.

The [community project](https://github.com/Malklor/ha_command_integration) also supports actions such as requesting HD photos. The ranch dashboard only needs read access.

## What remains open

Stealth Cam [lists partner integrations](https://www.stealthcam.com/app/). We found no public developer documentation for this API.
The [Command terms](https://www.stealthcam.com/command-terms/) prohibit scraping. Direct API access alone does not establish permission for automated use.
The unofficial client could stop working if Command changes its API.

## When work resumes

1. Confirm which automated photo access methods Stealth Cam permits.
2. Check whether [camera sharing](https://www.stealthcam.com/camera-sharing-feature/) allows a dedicated account to view photos without camera controls.
3. If permitted, test one camera with a read-only collector in `ranch-data`.
4. Verify that the latest photo, camera name, and capture time match Command.

Keep credentials and provider image URLs on the server. Restrict photo access to authorized dashboard users.
A direct Python integration could avoid a Home Assistant dependency.
If supported access is unavailable, consider importing owner-exported photos.
