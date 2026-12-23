# Dashboard design

Help the owner check the ranch quickly on a phone or laptop.

## Content

- Show each fact once. Use short headings and familiar terms.
- Remove introductory copy, decorative labels, manufacturer names and routine status badges.
- Name actions explicitly. Use one label per input. Keep necessary warnings visible.
- Put optional explanations in accessible tooltips. Separate facts with layout instead of punctuation.
- Show the latest reading time beside its heading in ranch time. Include the date for older readings.
- Show stale, offline and unavailable states. Keep valid readings visible during refresh.

## Layout

- Use the shared shell, PageHeader, Updated and dashboard styles. Keep the primary readings above the fold.
- Use 30px page titles and readings, 24px section titles, 14px labels and 12px secondary text.
- Use 16px icons and card padding, 12px card gaps and 24px section gaps. Reduce spacing on narrow screens.
- Use neutral surfaces. Reserve color for meaning. Avoid nested borders, decorative icons, gradients and glows.
- Align sibling controls. Keep labels, controls and readings together. Keep the selected font weight stable.
- Use the body font for labels. Reserve monospace for machine text.

## Interaction

- Make the entire disclosure row clickable. Show a chevron before hover. Support keyboard and touch.
- Keep one prominent action when needed. Hide irrelevant sections. Offer recovery actions for errors.
- Show summaries first. Use Show more for long lists. Avoid nested dialogs.
- Keep shareable filters in the URL. Keep private pins in local storage.
- Reserve space during loading. Use one skeleton matching the content. Avoid empty states during refresh.
- Draw straight chart segments and square marks. Show isolated readings. Keep gaps where data is missing.

## Review

1. Check widths of 320, 390, 1366 and 1440 pixels in both themes.
2. Check keyboard access, stale data, missing data, loading, errors and long labels.
3. Check related pages after each shared component change.
4. If readings overlap or controls move, correct the layout before release.
