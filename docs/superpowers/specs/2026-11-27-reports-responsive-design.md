# Reports Responsive Design

## Intent

Make the Reports page comfortable to read and use on phones without changing report data or desktop behavior.

## Goals

- Stack summary cards and chart/form sections on narrow screens.
- Reduce mobile padding and prevent page-level horizontal overflow.
- Keep dense team chart data scrollable within its own chart area.
- Keep form controls usable at phone widths.

## Non-goals and constraints

- Do not change report calculations, API calls, CSV contents, or desktop layout.
- Use the existing React and Tailwind patterns; do not add dependencies.
- Keep project filters and report controls accessible.

## Approaches

- **Selected: adapt layout and contain overflow.** Stack content on mobile, tune spacing and control widths, and keep only dense chart content horizontally scrollable. This preserves legibility and avoids shrinking data labels.
- **Alternative: compress charts into the viewport.** Avoids internal scrolling but makes labels and bars difficult to read on phones.

## Verification

Check the Reports page at 320px, 375px, 768px, and desktop widths; run the full tests and production build. Commit and push the verified change to `main`.
