# Red Seat Alert Final Polish Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Simplify alerts to single travel dates, rename the product to Red Seat Alert, apply the approved logo/spacing/loading polish, then push and deploy a verified preview.

**Architecture:** Make the date change at the canonical domain boundary and propagate it through persistence, matching, selectors, and customer views. Keep `AppLoader` inline by default and add an explicit route-level full-screen mode. Use the published Virgin carrier logo in the existing TanStack business-home link and preserve current route architecture.

**Tech Stack:** React 19, TypeScript, Vite, TanStack Router, Vitest/Testing Library, Sass, Zod, Yarn 4, `@vaad1st` Virgin components, Vercel.

---

## Chunk 1: Single Travel Dates

### Task 1: Rename the canonical alert date model

**Files:**
- Modify: `src/domain/types.ts`
- Modify: `src/domain/stateSchema.ts`
- Modify: `src/domain/seed.ts`
- Modify: `src/domain/validation.ts`
- Modify: `src/domain/validation.test.ts`
- Modify: `src/repository/rewardWatchRepository.test.ts`

- [ ] **Step 1: Update failing domain and repository tests**

Replace fixtures and assertions using `outboundStart`, `outboundEnd`, `returnStart`, and `returnEnd` with `outboundDate` and optional `returnDate`. Add assertions that:

- today is valid and yesterday is rejected;
- a same-day return is valid;
- a return before outbound is rejected;
- one-way drafts omit `returnDate`;
- legacy stored alert records using the four removed fields fail schema validation and reseed.
- malformed JSON silently reseeds and persists the complete deterministic state.

- [ ] **Step 2: Run tests and verify the model is red**

Run: `yarn test src/domain/validation.test.ts src/repository/rewardWatchRepository.test.ts`

Expected: FAIL because production types/schema/validation still require range fields.

- [ ] **Step 3: Implement the canonical rename**

Change both `AlertDraft` and persisted `RewardAlert` to contain:

```ts
outboundDate: string
returnDate?: string
```

Update the strict Zod schema, deterministic seed builder, and validation. Compare date-only strings against the provided `today`; allow `returnDate === outboundDate`; require `returnDate` only for return journeys.

- [ ] **Step 4: Run focused tests and type checking**

Run: `yarn test src/domain/validation.test.ts src/repository/rewardWatchRepository.test.ts && yarn check-types`

Expected: PASS.

### Task 2: Propagate single dates through matching and business intelligence

**Files:**
- Modify: `src/domain/matching.ts`
- Modify: `src/domain/matching.test.ts`
- Modify: `src/domain/selectors.ts`
- Modify: `src/domain/selectors.test.ts`
- Modify: `src/features/business/DemandPage.tsx`
- Modify: `src/features/business/DemandPage.test.tsx`

- [ ] **Step 1: Update tests to the new contract**

Require exact inventory to use `outboundDate`/`returnDate`, nearby-date matching to adjust only outbound, and demand month aggregation to use `outboundDate`.

- [ ] **Step 2: Run focused tests and verify red**

Run: `yarn test src/domain/matching.test.ts src/domain/selectors.test.ts src/features/business/DemandPage.test.tsx`

Expected: FAIL on old field access.

- [ ] **Step 3: Update matching and demand consumers**

Replace all range-field access with the new canonical fields. Preserve current flexibility behavior and selector outputs.

- [ ] **Step 4: Verify focused behavior**

Run: `yarn test src/domain/matching.test.ts src/domain/selectors.test.ts src/features/business/DemandPage.test.tsx`

Expected: PASS.

### Task 3: Simplify customer date entry and display

**Files:**
- Modify: `src/features/customer/AlertForm.tsx`
- Modify: `src/features/customer/AlertForm.test.tsx`
- Modify: `src/features/customer/AlertCard.tsx`
- Modify: `src/features/customer/AlertsPage.test.tsx`
- Modify: `src/features/customer/AlertDetailPage.tsx`
- Modify: `src/features/customer/alertCrud.integration.test.tsx`
- Modify: `src/features/customer/conversion.integration.test.tsx`

- [ ] **Step 1: Update failing customer tests**

Assert one Outbound date field, one conditional Return date field, return-to-one-way clearing, required re-entry when switching back, individual-date card output in `AlertsPage.test.tsx`, detail output in `alertCrud.integration.test.tsx`, and notification/booking deep links whose `outbound` and optional `return` values come from the renamed fields.

- [ ] **Step 2: Run tests and verify red**

Run: `yarn test src/features/customer/AlertForm.test.tsx src/features/customer/AlertsPage.test.tsx src/features/customer/alertCrud.integration.test.tsx src/features/customer/conversion.integration.test.tsx`

Expected: FAIL because the form still renders four range fields.

- [ ] **Step 3: Implement the simplified form and views**

Remove both end-date controls and range formatters. Clear `returnDate` when one-way is selected. Render outbound and return as individual formatted dates.

- [ ] **Step 4: Verify the complete date change**

Run: `yarn test src/domain src/repository src/features/customer src/features/business`

Expected: PASS with no removed date-field references.

- [ ] **Step 5: Commit the date change**

Inspect and stage only the listed date-model files, then commit:

```bash
git status --short
git diff --check
git add -p src
git diff --cached --check
git commit -m "feat: simplify alert travel dates"
```

## Chunk 2: Red Seat Alert Product Polish

### Task 4: Rename product surfaces and storage

**Files:**
- Modify: `package.json`
- Modify: `index.html`
- Modify: `README.md`
- Modify: `src/repository/rewardWatchRepository.ts`
- Modify: `src/repository/rewardWatchRepository.test.ts`
- Modify: `src/components/PrototypeToolbar.tsx`
- Modify: `src/features/customer/CustomerShell.tsx`
- Modify: `src/features/customer/AlertsPage.tsx`
- Modify: `src/features/customer/AlertFormPage.tsx`
- Modify: `src/features/customer/NotificationPage.tsx`
- Modify: `src/features/customer/BookingPage.tsx`
- Modify: `src/features/customer/AlertsPage.test.tsx`
- Modify: `src/features/customer/alertCrud.integration.test.tsx`
- Modify: `src/features/customer/conversion.integration.test.tsx`
- Modify: `src/features/business/BusinessOverviewPage.tsx`
- Modify: `src/features/business/BusinessOverviewPage.test.tsx`

- [ ] **Step 1: Add failing rename assertions**

Update shell/page tests to expect Red Seat Alert. Repository tests must prove the new key is `red-seat-alert:v1`, old `reward-seat-watch:v1` data is ignored, initialization writes a deterministic seed to the new key, and no migration path copies old records.

- [ ] **Step 2: Run tests and verify red**

Run: `yarn test src`

Expected: FAIL on old product copy/storage key.

- [ ] **Step 3: Complete the rename**

Set package name to `red-seat-alert`, browser title to Red Seat Alert, storage key to `red-seat-alert:v1`, and update README/customer/business copy. Keep route paths and internal module names unchanged.

- [ ] **Step 4: Verify rename**

Run: `yarn test src && yarn check-types`

Expected: PASS and `grep` finds no user-visible Reward Seat Watch references outside historical design/plan docs.

### Task 5: Add the official business carrier logo

**Files:**
- Modify: `package.json`
- Modify: `yarn.lock`
- Modify: `src/styles/global.scss`
- Modify: `src/features/business/BusinessShell.tsx`
- Modify: `src/features/business/BusinessOverviewPage.test.tsx`
- Modify: `src/styles/business.scss`

- [ ] **Step 1: Write the failing logo/navigation test**

Mock or inspect the component contract and assert `business-carrier-logo` receives `code="VS"`, `optimised`, and `aria-hidden="true"` inside the link named `Virgin Atlantic Red Seat Alert intelligence home`. Click that exact link and assert the router prevents default document navigation.

- [ ] **Step 2: Run test and verify red**

Run: `yarn test src/features/business/BusinessOverviewPage.test.tsx`

Expected: FAIL because the header still contains the temporary `VA` mark.

- [ ] **Step 3: Install and implement**

Add pinned dependency `@vaad1st/component.atom.carrier-logo: 6.5.13`, run `yarn install`, import distributed CSS once in `global.scss`, and render the approved `CarrierLogoComponent` contract. Add explicit title/subtitle classes; hide only subtitle below 48rem.

- [ ] **Step 4: Verify**

Run: `yarn test src/features/business/BusinessOverviewPage.test.tsx && yarn check-types`

Expected: PASS.

Record browser acceptance for the final chunk: at desktop the logo is approximately 3.5rem and title/subtitle are visible; at 390px and 360px the logo is approximately 3rem, the title remains visible, and only the subtitle is hidden.

### Task 6: Add customer spacing and route-level full-screen loading

**Files:**
- Modify: `src/styles/customer.scss`
- Modify: `src/components/AppLoader.tsx`
- Modify: `src/components/AppLoader.test.tsx`
- Modify: `src/features/customer/AlertsPage.tsx`
- Modify: `src/features/customer/AlertFormPage.tsx`
- Modify: `src/features/customer/AlertDetailPage.tsx`
- Modify: `src/features/customer/NotificationPage.tsx`
- Modify: `src/features/customer/BookingPage.tsx`
- Modify: `src/features/business/BusinessOverviewPage.tsx`
- Modify: `src/features/business/DemandPage.tsx`
- Modify: `src/features/business/CrmPage.tsx`
- Modify: `src/features/customer/customerRouteErrors.test.tsx`
- Modify: `src/features/business/BusinessOverviewPage.test.tsx`
- Modify: `src/features/business/CrmPage.test.tsx`
- Modify: `src/test/accessibility.integration.test.tsx`
- Modify: `src/styles/global.scss`

- [ ] **Step 1: Write failing loader tests**

Require `fullscreen` mode to apply a distinct overlay class, lock body scroll while mounted, restore the exact pre-existing overflow value on unmount, and retain the accessible status label. Assert default/action loader rendering does not apply the overlay or scroll lock.

- [ ] **Step 2: Run tests and verify red**

Run: `yarn test src/components/AppLoader.test.tsx src/test/accessibility.integration.test.tsx`

Expected: FAIL because `fullscreen` does not exist.

- [ ] **Step 3: Implement loader mode and route opt-in**

Add `fullscreen?: boolean` to `AppLoader`. Use fixed inset overlay, z-index above toolbar/modal, opaque surface, pointer interception, and body-scroll restoration. Pass `fullscreen` only from initial customer/business route loading branches; leave action loaders unchanged.

- [ ] **Step 4: Apply approved spacing**

Set dashboard eyebrow/title/copy spacing and increase Flying Club hero desktop/mobile vertical padding exactly as approved in the design spec.

- [ ] **Step 5: Verify UI behavior**

Run: `yarn test src && yarn check-types && yarn build`

Expected: all checks pass; only the known non-blocking bundle-size warning may remain.

- [ ] **Step 6: Commit product polish**

Inspect status and stage only the explicit Task 4-6 files, then commit:

```bash
git status --short
git diff --check
git add package.json yarn.lock index.html README.md src/repository/rewardWatchRepository.ts src/repository/rewardWatchRepository.test.ts src/components/AppLoader.tsx src/components/AppLoader.test.tsx src/components/PrototypeToolbar.tsx src/features/customer/CustomerShell.tsx src/features/customer/AlertsPage.tsx src/features/customer/AlertFormPage.tsx src/features/customer/AlertDetailPage.tsx src/features/customer/NotificationPage.tsx src/features/customer/BookingPage.tsx src/features/customer/AlertsPage.test.tsx src/features/customer/alertCrud.integration.test.tsx src/features/customer/conversion.integration.test.tsx src/features/customer/customerRouteErrors.test.tsx src/features/business/BusinessShell.tsx src/features/business/BusinessOverviewPage.tsx src/features/business/BusinessOverviewPage.test.tsx src/features/business/DemandPage.tsx src/features/business/CrmPage.tsx src/features/business/CrmPage.test.tsx src/styles/global.scss src/styles/customer.scss src/styles/business.scss src/test/accessibility.integration.test.tsx
git diff --cached --check
git diff --cached --stat
git commit -m "feat: polish Red Seat Alert experience"
```

## Chunk 3: Release Verification and Deployment

### Task 7: Browser verification

**Files:**
- No production files expected

- [ ] **Step 1: Start a production-like preview**

All release commands run from `/Users/markburch/git/front-end-demo-deloitte`. First assert the expected integration state:

```bash
test "$(git rev-parse --show-toplevel)" = "/Users/markburch/git/front-end-demo-deloitte"
test "$(git branch --show-current)" = "main"
git status --short --branch
```

The user explicitly requested direct completion on the already-fast-forwarded local `main`; do not operate in or stage files from `.worktrees/reward-seat-watch`.

Terminal A:

```bash
yarn build
yarn preview --host 127.0.0.1 --port 4173
```

Terminal B runs browser and automated checks while preview remains active.

- [ ] **Step 2: Verify desktop and mobile with agent-browser**

At desktop, 390x844, and 360x800, capture evidence for:

- Red Seat Alert naming;
- official business carrier logo and title/subtitle behavior;
- dashboard heading and Flying Club hero spacing;
- full-screen route loading and accessible status;
- no page-level horizontal overflow;
- complete create-to-book and business dashboard flow.

For each viewport, save a screenshot and run:

```js
document.documentElement.scrollWidth === window.innerWidth
```

Record the computed logo dimensions, title/subtitle visibility, hero and dashboard-heading spacing, full viewport overlay bounds, and accessible loader label.

- [ ] **Step 3: Run final automated evidence**

Run:

```bash
yarn test src
yarn check-types
yarn build
git diff --check
```

Expected: all commands exit 0.

### Task 8: Review, push, and deploy

**Files:**
- Create: `public/vercel.json`
- No other production files expected unless review finds an issue

- [ ] **Step 1: Request independent review**

Review the committed date/model/UI changes against both approved specs. Resolve all Critical and Important findings test-first, then re-run final evidence.

- [ ] **Step 2: Configure static SPA routing**

Add `public/vercel.json` so Vite copies this deployment-root configuration into `dist`:

```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

Rebuild and verify `dist/vercel.json` exists. Commit this isolated deployment config after `git diff --check`.

- [ ] **Step 3: Push main**

The approved feature branch is already fast-forwarded into local `main`, and these final commits are intentionally being made directly on `main` per the user's request. Reassert the root/branch guard, verify the SPA config commit is included, then run: `git push origin main`.

Expected: `origin/main` advances to the same verified commit that will be deployed.

- [ ] **Step 4: Deploy a Vercel preview**

From the guarded root checkout, deploy the already-built static directory without a remote dependency install:

```bash
DEPLOYMENT_URL=$(yarn dlx vercel@latest deploy dist --yes --target preview)
yarn dlx vercel@latest inspect "$DEPLOYMENT_URL" --wait
```

Expected: inspect reports `Ready`. Preserve the printed HTTPS deployment URL. If CLI authentication is unavailable, use the authenticated Vercel integration to deploy the same `dist` contents and inspect readiness.

- [ ] **Step 5: Smoke-test the deployed URL**

Verify `/`, `/business`, `/business/demand`, and `/business/crm` load directly and client-side navigation works. If Vercel authentication protects the preview, generate a temporary share URL.

- [ ] **Step 6: Report outcome**

Return the pushed commit, deployment URL, automated verification counts, and any non-blocking warnings.
