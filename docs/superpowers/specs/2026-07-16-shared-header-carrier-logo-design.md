# Shared Header Carrier Logo Design

## Goal

Use the official Virgin Atlantic carrier-logo component for the top-left brand mark in every shared application header, replacing the customer header's text wordmark while preserving the business header's product context.

## Scope

The application has two shared shell headers:

- `CustomerShell` serves every customer route.
- `BusinessShell` serves every internal business route.

Page-local analytical `<header>` elements are content headings, not global brand headers, and do not receive a carrier logo.

## Component Contract

The customer home link will render:

```tsx
<CarrierLogoComponent
  aria-hidden="true"
  className="global-header__logo"
  code="VS"
  optimised
  testId="customer-carrier-logo"
/>
```

The existing link remains labelled `Virgin Atlantic home`, so the decorative logo does not duplicate its accessible name. The existing `@vaad1st/component.atom.carrier-logo` dependency and global distributed CSS import remain the single package integration.

The business header keeps its existing carrier logo, `Red Seat Alert intelligence` title, and `Commercial decision workspace` subtitle.

## Visual Behavior

The customer logo occupies the current wordmark footprint without changing header height or tool alignment. It uses a `3.5rem` desktop width and `3rem` width below `48rem`, matching the business logo scale. Header links remain keyboard accessible and no page-level horizontal overflow is introduced at 390px or 360px.

## Testing And Release

- Add a customer shell test that asserts the labelled home link contains the carrier component configured with `VS`, `optimised`, and `aria-hidden`.
- Preserve existing business carrier-logo tests.
- Run the complete root test suite excluding the nested worktree, typecheck, and production build.
- Browser-check customer and business headers at desktop, 390px, and 360px, including page overflow.
- Commit directly to local `main`, push `origin/main`, rebuild `dist`, and redeploy the existing Vercel project.
- Smoke-test `/`, `/business`, `/business/demand`, and `/business/crm` on the public URL.
