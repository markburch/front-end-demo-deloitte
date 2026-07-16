# Dashboard Heading Spacing Design

## Goal

Give the customer dashboard heading more breathing room between its eyebrow, title, and supporting copy while preserving the existing layout, typography, and action placement.

## Design

- Keep the existing `alerts-page__heading` structure and responsive behavior.
- Increase the `h2` vertical margins from `0.75rem` to `1rem` above and `1.25rem` below.
- Do not add broad container padding or change the business dashboard.
- Preserve the current mobile stacking and avoid horizontal overflow at 360px.

## Verification And Release

- Add a focused style-contract test for the customer dashboard heading class structure.
- Run the full test suite, typecheck, and production build.
- Inspect `/` at desktop and 360px, confirming the spacing and no horizontal overflow.
- Commit to `main`, push, redeploy the linked Vercel project, and smoke-test the stable production alias.
