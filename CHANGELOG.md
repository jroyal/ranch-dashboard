# Changelog

## 2026-12-23

Added an optional wind layer to Map. Select Wind to see the station reading and downwind motion. No configuration change is necessary.

Simplified Overview, Energy, Weather and Map. Shared cards and inline update times make current readings easier to compare.
Weather calculates dew point from outdoor readings. Links retain forecast, energy history and map selections.
Released the reviewed design to production. No operator action is necessary.

Weather now shows moon phases only in This week. The hourly strip has more room for forecasts. No configuration change is necessary.

Unified station card icons, type and history controls. Tap any card to open its history. Rainfall keeps all eight readings in a smaller layout. No configuration change is necessary.

Added WH40 rain today to Overview and eight rainfall readings to Weather. Use the updated read service for hourly and 24-hour totals. The production release includes these readings.

Hourly and weekly forecasts show the moon phase beside each weather icon. Hover over the moon for illumination and phase details. No configuration change is necessary.

Version previews now use dashboard Access and live production reads. Use `pnpm run preview:upload moon` to update the preview.

Added the moon phase, illumination and upcoming full and new moons to Weather for planning nights at the ranch. The production release requires no operator action.
