# Ranch map

The tools host serves the map at [Map](http://100.126.84.77:5178/map) through the existing private preview.
The preview accepts loopback, the home LAN and Tailscale addresses. It has no user login.
Anyone with network access in those ranges can view the imagery. Keep port 5178 off the public internet.
The [production map](https://dashboard.royalranch.net/map) uses the same cache through the [protected read service](production.md).

## Use the map

1. Open **Map**.
2. Select **Layers**.
3. Select the September 2026 drone photo or the May 2022 USDA aerial photo.
4. To compare heights, select **Ground** or **Surface**.
5. Adjust **Opacity** to see the photo below the colors.
6. To see the existing outline, select **Approximate ranch boundary**.
7. Close the panel with **×**.
8. Use the crosshair button to return to the whole ranch.

Ground estimates terrain elevation. Surface includes buildings and vegetation. Both models come from the drone survey.
The colors show approximate elevation in feet. Values outside 220–320 feet use the nearest end color.
The scale uses the source elevations. We have not verified a vertical datum or surveyed the boundary.
The map fills the viewport. Use the top left menu to return to other pages.
USDA and [USGS National Map aerial imagery](https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer) fill the area around the selected photo.
The surrounding photo can differ in date, color and detail from the survey.
The preview uses two local exports. Panning and zooming do not call USGS.

## Manage pins

Pins stay in local storage under `ranch-map-pins-v1` for the current browser and site address.
The LAN and Tailscale addresses have separate storage. Clearing site data removes pins.
Export important pins before changing browsers. Neither address has a shared pin database or import screen.

1. Select **Add pin**.
2. Move the map to center the crosshair on a landmark.
3. Select **Place here**.
4. Select **Feeder**, **Blind**, **Well** or **Other**.
5. Enter a name.
6. Select **Save pin**.

The pin should appear at the selected point. If saving fails, check browser storage permissions.
Select a pin to change its name or type. Select **Layers** to hide pins or jump to a named pin.
Select **Export pins** to save `ranch-pins.geojson`. Keep this file private.

## Rebuild the local cache

The NAS holds the originals. The preview reads local copies and keeps up to 384 rendered tiles in memory.
The tools host needs Python 3, GDAL with Python bindings, NumPy and tmux.
Check available space before copying. The three TIFFs use about 6.3 GiB. Allow additional space when replacing existing files.

1. Open the project with `cd ~/ranch-dashboard`.
2. Check space with `df -h ~`.
3. Set the source path with `src=/mnt/documents/royalranch/maps`.
4. Set the cache path with `cache=$HOME/.cache/ranch-dashboard-preview/maps`.
5. Create the cache with `mkdir -p -m 700 "$cache"`.
6. Copy each completed TIFF to a temporary file before replacing its cached copy.

   ```sh
   for file in "$src"/odm_orthophoto/odm_orthophoto.tif "$src"/odm_dem/dtm.tif "$src"/odm_dem/dsm.tif; do
     name=$(basename "$file")
     cp "$file" "$cache/$name.part" && mv "$cache/$name.part" "$cache/$name" || break
   done
   ```

7. Verify that all three copies match their source file sizes.
8. Run `python3 -B tools/map_tiles.py` to crop the older aerial image.
9. Run `python3 -B tools/map_context.py` to prepare the surrounding imagery.
10. Run `python3 -B tools/test_map_tiles.py`.

The context script requests two square regions with rounded centers from USGS.
It keeps the 16 km regional file `context.tif` if present and refreshes the 5.6 km file `nearby.tif`.
If the download fails, check internet access and retry step 9.
Restart the preview after both files are available.

The crop uses `~/ranch-map/data/ranch_naip_rgb.tif`. The outline uses `~/ranch-map/data/ranch_boundary.geojson`.
If either file is missing, restore it from the original ranch map project.
Keep imagery and geographic files outside Git and the browser build.

## Start and verify

1. Run `pnpm build` from `~/ranch-dashboard`.
2. Check the session with `tmux has-session -t ranch-weather-frontend`.
3. If the session is absent, run `tmux new-session -d -s ranch-weather-frontend 'python3 -B ~/ranch-dashboard/tools/preview.py'`.
4. After a cache or server change, restart the existing preview with `tmux respawn-pane -k -t ranch-weather-frontend 'python3 -B ~/ranch-dashboard/tools/preview.py'`.
5. Run `curl -fsS http://127.0.0.1:5178/api/map/info -o /dev/null`.
6. Open the map and check each layer.

The command should succeed. The four layers should show the same area.
If a layer is blank, check the cached file with `GDAL_PAM_ENABLED=NO gdalinfo` followed by its path.
Reload the browser without cache after replacing imagery. The browser can cache tiles for one hour.
Weather and Energy require the separate API on port 8766. See [development](development.md).

## Rollback

Restarting the preview briefly interrupts dashboard access.
The previous launcher remains at `~/.cache/ranch-dashboard-preview/serve.before-map.py`.

1. Revert changes that depend on the map interface before reverting `8231971`.
2. Run `pnpm build`.
3. Run `tmux respawn-pane -k -t ranch-weather-frontend 'python3 ~/.cache/ranch-dashboard-preview/serve.before-map.py'`.
4. Verify Overview, Weather and Energy.

If the old launcher is unavailable, restore it from a local backup.
Preserve the NAS originals, local cache and browser pin data.

## Preview links

The preview URL retains the photo, elevation overlay, opacity, boundary and pin visibility.
It excludes pin names, coordinates, zoom and map position. Pins stay in the browser for that hostname.
Select **Show more** to see pins after the first five.

## Wind preview

1. Open [Map with wind](https://wind-ranch-dashboard.royal.workers.dev/map?wind=true).
2. Select **Wind** beside **Layers** to turn the overlay off or on.
3. Select **Pause wind animation** to keep the reading without motion.
4. Select **Play wind animation** to resume motion.

The label gives the speed in mph and the direction from which the wind blows.
The arrow and streaks point downwind. A wind from the north moves toward the bottom of the map.
One ranch station supplies the entire map. The animation cannot show local effects from trees or terrain.
The speed of the streaks indicates relative wind strength. Do not use the animation to measure travel time.
The layer starts off unless the link includes `wind=true`. Reduced motion starts the layer paused.
Map panels, pin placement and tile errors suspend the layer.
If the reading is stale or unavailable, check the wind card on Weather. Calm conditions show no motion.
