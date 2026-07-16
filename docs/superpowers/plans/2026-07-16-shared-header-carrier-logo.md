# Shared Header Carrier Logo Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the customer header text wordmark with the official carrier-logo component, preserve the business product header, then push and redeploy the verified app.

**Architecture:** Both route families already use shared shell headers. Change only `CustomerShell`; reuse the installed carrier-logo package and global CSS, leaving `BusinessShell` as the approved reference implementation.

**Tech Stack:** React 19, TypeScript, Sass, Vitest/Testing Library, `@vaad1st/component.atom.carrier-logo`, Vite, Vercel

---

## Chunk 1: Header Component And Release

### Task 1: Replace The Customer Text Wordmark

**Files:**
- Create: `src/features/customer/CustomerShell.test.tsx`
- Modify: `src/features/customer/CustomerShell.tsx`
- Modify: `src/styles/customer.scss`

- [ ] **Step 1: Write the failing component contract test**

In `CustomerShell.test.tsx`, render `CustomerShell` through a real in-memory `RewardWatchProvider` and mock `CarrierLogoComponent` with stable `data-code` and `data-optimised` attributes. Assert the existing `Virgin Atlantic home` link contains `customer-carrier-logo` configured with `VS`, `optimised`, and `aria-hidden="true"`, and no longer contains the text wordmark.

- [ ] **Step 2: Verify RED**

Run:

```bash
yarn test --exclude='.worktrees/**' src/features/customer/CustomerShell.test.tsx
```

Expected: FAIL because the customer link still renders text and has no carrier logo.

- [ ] **Step 3: Implement the minimal shell change**

Import `CarrierLogoComponent` and replace the link contents with:

```tsx
<CarrierLogoComponent
  aria-hidden="true"
  className="global-header__logo"
  code="VS"
  optimised
  testId="customer-carrier-logo"
/>
```

Keep `aria-label="Virgin Atlantic home"`. Update customer Sass so `.global-header__logo` is `3.5rem` wide on desktop and `3rem` below `48rem`; remove obsolete text-wordmark styling.

- [ ] **Step 4: Verify GREEN and regressions**

Run:

```bash
yarn test --exclude='.worktrees/**' src/features/customer/CustomerShell.test.tsx src/features/business/BusinessOverviewPage.test.tsx
yarn check-types
```

Expected: customer and business header tests pass; typecheck exits zero.

### Task 2: Verify, Commit, Push, And Redeploy

**Files:**
- Verify: `docs/superpowers/plans/2026-07-16-shared-header-carrier-logo.md`
- Verify: `src/features/customer/CustomerShell.tsx`
- Verify: `src/features/business/BusinessShell.tsx`
- Deploy: `dist/`

- [ ] **Step 1: Run complete local verification**

```bash
yarn test --exclude='.worktrees/**' src
yarn check-types
yarn build
```

Expected: all tests pass, typecheck exits zero, and production build succeeds.

- [ ] **Step 2: Browser-check both shell headers**

Run the production preview in a background terminal:

```bash
yarn preview --host 127.0.0.1 --port 4173
```

With a named `agent-browser` session, verify `http://127.0.0.1:4173/` and `http://127.0.0.1:4173/business` at 1440x1000, 390x844, and 360x800. Confirm both top-left headers use the official carrier logo, business title/subtitle behavior is unchanged, and `document.documentElement.scrollWidth === window.innerWidth`.

- [ ] **Step 3: Commit only intended files**

Confirm `git branch --show-current` is `main`. Inspect `git status --short`, `git diff --check`, and `git diff --stat`. Stage exactly `src/features/customer/CustomerShell.test.tsx`, `src/features/customer/CustomerShell.tsx`, and `src/styles/customer.scss`. Inspect `git diff --cached --check` and `--stat`, then commit:

```bash
git commit -m "feat: use carrier logo across headers"
```

- [ ] **Step 4: Review and push main**

Request independent review of the committed change. Resolve blocking findings test-first, rerun complete verification, run `git fetch origin`, confirm `git branch --show-current` is `main`, confirm `git status --short` is clean, and confirm `origin/main` is an ancestor of local `main`. Then:

```bash
git push origin main
```

- [ ] **Step 5: Redeploy and smoke-test**

Verify `dist/.vercel/project.json` still identifies project `prj_ImLbS7AjCraHH9rh8ICsUS7T0dfv` in organization `team_BvQ1jbgDxegLy4vkN6IzhGaO`. Deploy the rebuilt static bundle to that linked project with the known CLI version:

```bash
yarn dlx vercel@56.2.0 deploy dist --yes --prod
```

Run `yarn dlx vercel@56.2.0 inspect https://dist-six-rho-53.vercel.app --wait` and confirm project `dist`, target `production`, and status `Ready`. Smoke-test direct routes `/`, `/business`, `/business/demand`, and `/business/crm` on that stable alias. Confirm headings, customer/business carrier logos, no page overflow, and no browser errors.
