# Dashboard Heading Spacing Design

## Goal

Give the customer dashboard heading more breathing room between its eyebrow, title, and supporting copy while preserving the existing layout, typography, and action placement. The requested “padding” will be implemented as vertical `h2` margins inside `.alerts-page__heading`, not container padding.

## Design

- Keep the existing `alerts-page__heading` structure and responsive behavior.
- Increase the `h2` vertical margins from `0.75rem` to `1rem` above and `1.25rem` below.
- Do not add broad container padding or change the business dashboard.
- Preserve the current mobile stacking and avoid horizontal overflow at 360px.

## Verification And Release

- Add a focused computed-style assertion that the heading has a `1rem` top margin and `1.25rem` bottom margin.
- Run `yarn test --exclude='.worktrees/**' src`, `yarn check-types`, and `yarn build`.
- Inspect `/` at desktop and 360px, confirming the spacing and no horizontal overflow.
- Commit to `main`, push, redeploy the linked Vercel project, and smoke-test `https://dist-six-rho-53.vercel.app`.
