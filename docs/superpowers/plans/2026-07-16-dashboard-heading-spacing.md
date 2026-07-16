# Dashboard Heading Spacing Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Increase the vertical breathing room within the customer dashboard heading and redeploy the verified production app.

**Architecture:** Preserve the existing heading markup and responsive layout. Lock the desired spacing with a computed-style assertion, then change only the customer Sass rule.

**Tech Stack:** React 19, Sass, Vitest/Testing Library, Vite, agent-browser, Vercel CLI 56.2.0

---

## Chunk 1: Spacing And Release

### Task 1: Increase Heading Rhythm

**Files:**
- Modify: `src/features/customer/AlertsPage.test.tsx`
- Modify: `src/styles/customer.scss`

- [ ] **Step 1: Write the failing style assertion**

In the existing dashboard presentation test, select the `My reward seat alerts` heading and assert `getComputedStyle(heading).marginTop === '1rem'` and `marginBottom === '1.25rem'`.

- [ ] **Step 2: Verify RED**

Run:

```bash
yarn test --exclude='.worktrees/**' src/features/customer/AlertsPage.test.tsx
```

Expected: FAIL because both current margins are `0.75rem`.

- [ ] **Step 3: Implement the spacing change**

In `.alerts-page__heading h2`, change the margin to `1rem 0 1.25rem`. Do not change container padding, typography, action placement, business styles, or responsive stacking.

- [ ] **Step 4: Verify GREEN and all regressions**

Run:

```bash
yarn test --exclude='.worktrees/**' src/features/customer/AlertsPage.test.tsx
yarn test --exclude='.worktrees/**' src
yarn check-types
yarn build
```

Expected: focused and full tests pass, typecheck exits zero, and production build succeeds.

- [ ] **Step 5: Browser verify**

Run `yarn preview --host 127.0.0.1 --port 4173` in a background terminal. With a named agent-browser session, inspect `http://127.0.0.1:4173/` at 1440x1000 and 360x800. Capture screenshots, confirm the increased heading rhythm, and assert `document.documentElement.scrollWidth === window.innerWidth`.

- [ ] **Step 6: Commit and review**

Run the exact safety and staging checks:

```bash
test "$(git branch --show-current)" = "main"
git status --short --branch
git diff --check
git diff --stat
git add src/features/customer/AlertsPage.test.tsx src/styles/customer.scss
git diff --cached --name-only
git diff --cached --check
git diff --cached --stat
```

Confirm the cached name list contains exactly those two files, then commit:

```bash
git commit -m "style: increase dashboard heading spacing"
```

Request independent review. Resolve blocking findings test-first and rerun full verification.

- [ ] **Step 7: Push and redeploy**

Run the exact pre-push checks, then push:

```bash
git fetch origin
test "$(git branch --show-current)" = "main"
git merge-base --is-ancestor origin/main main
test -z "$(git status --porcelain)"
git push origin main
```

Because `yarn build` recreates `dist`, relink the generated directory to the exact existing Vercel project before deploying:

```bash
yarn dlx vercel@56.2.0 link --yes --team team_BvQ1jbgDxegLy4vkN6IzhGaO --project prj_ImLbS7AjCraHH9rh8ICsUS7T0dfv --cwd dist
DEPLOYMENT_URL=$(yarn dlx vercel@56.2.0 deploy dist --yes --prod 2>/dev/null)
yarn dlx vercel@56.2.0 inspect "$DEPLOYMENT_URL" --wait
yarn dlx vercel@56.2.0 inspect https://dist-six-rho-53.vercel.app --wait
```

Confirm both inspect commands report the same deployment ID and `Ready` production target, proving the stable alias points to the new artifact. Smoke-test `https://dist-six-rho-53.vercel.app/`, confirm the heading spacing, no overflow, and no browser errors. Close browser and preview sessions.
