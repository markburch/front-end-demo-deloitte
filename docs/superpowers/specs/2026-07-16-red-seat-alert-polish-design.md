# Red Seat Alert Polish Design

## Goal

Rename the product to **Red Seat Alert** and complete the requested header, spacing, and loading-state polish before deployment.

## Product Rename

All user-visible references to **Reward Seat Watch** will become **Red Seat Alert**, including the customer shell, dashboard and supporting copy, business-dashboard product references, browser title, package name, and README. The internal business brand becomes **Red Seat Alert intelligence**.

The package name becomes `red-seat-alert` and the localStorage key becomes `red-seat-alert:v1`. The key change intentionally starts a fresh deterministic demo state. Existing route paths and internal TypeScript module/type names remain stable because changing them provides no product value.

## Official Carrier Logo

The business header will replace its temporary `VA` text mark with `CarrierLogoComponent` using carrier code `VS`. It remains inside the existing TanStack business-home link with `aria-label="Virgin Atlantic Red Seat Alert intelligence home"`.

Implementation will use the pinned `@vaad1st/component.atom.carrier-logo` version `6.5.13`. Its distributed CSS will be imported once from `src/styles/global.scss` as `@import '@vaad1st/component.atom.carrier-logo/dist/index.css';`, matching other globally shared Virgin assets. The exact component contract is:

```tsx
<CarrierLogoComponent
  code="VS"
  optimised
  aria-hidden="true"
  className="business-brand__logo"
  testId="business-carrier-logo"
/>
```

The enclosing link supplies the accessible name, so the decorative logo is hidden from assistive technology.

The logo will be constrained to approximately 3.5rem wide on desktop and 3rem on screens below 48rem. The DOM will identify the title as `.business-brand__title` and subtitle as `.business-brand__subtitle`. The Red Seat Alert intelligence title remains visible beside the logo at every width; only the subtitle hides below 48rem to preserve the compact header without wrapping.

A component test will assert the `business-carrier-logo` configured with code `VS` appears inside the labelled business-home link. It will click that specific link and assert React Router prevented the browser's default full-document navigation.

## Customer Spacing

The alerts dashboard heading will use explicit vertical rhythm rather than tightly packed text: approximately 0.75rem between the eyebrow and title and 0.75rem between the title and supporting copy. The create action remains aligned to the heading block on desktop and stacked on mobile.

The Flying Club hero will gain balanced top and bottom inset: approximately 3.5rem top and 4rem bottom on desktop, reducing to approximately 2.75rem top and 3rem bottom below 48rem. Existing responsive typography remains unchanged.

## Full-Screen Route Loading

`AppLoader` will gain an explicit full-screen presentation used only for initial route/page loading. It will use a fixed `inset: 0` overlay with a z-index above the fixed prototype toolbar and modal surfaces, an opaque branded surface, and pointer-event interception. While mounted, it will set `document.body.style.overflow = 'hidden'` and restore the previous value on unmount. The animated Tailfin remains centered with its accessible `role="status"` label.

Create, update, cancel, delete, match, booking, and reset action loaders remain inline so users retain task context. Route components must opt into full-screen mode explicitly; inline remains the default.

Reduced-motion behavior remains understandable: animation may be suppressed by existing media rules, but the visible Tailfin and accessible loading label remain.

## Verification

Tests will be written or updated first to verify:

- the complete product rename and new storage key;
- repository fixtures and assertions updated from `reward-seat-watch:v1` to `red-seat-alert:v1`, with no backward-compatibility migration and an intentional deterministic reseed;
- the official `VS` carrier logo, labelled business-home link, and client-side navigation for that exact link;
- full-screen route loaders and unchanged inline action loaders;
- responsive logo/header behavior and requested spacing through browser checks at desktop, 390px, and 360px widths;
- no horizontal overflow or inaccessible loading state.

Browser checks will use the `agent-browser` workflow against the production build or Vite preview. Evidence will include desktop, 390px, and 360px screenshots plus scripted checks that `document.documentElement.scrollWidth === window.innerWidth`. The checklist will record visible title spacing, balanced hero inset, title/subtitle behavior, logo dimensions, route overlay coverage, and an accessible loading status.

The scoped test suite, full root-source test suite, type checking, production build, and documented browser walkthrough must pass before `main` is pushed and deployed to a shareable Vercel preview.
