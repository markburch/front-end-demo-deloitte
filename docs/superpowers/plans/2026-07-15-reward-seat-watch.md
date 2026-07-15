# Reward Seat Watch Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a locally runnable Virgin Atlantic Reward Seat Watch demo that connects a complete customer alert-to-booking journey with live internal demand and CRM dashboards.

**Architecture:** A single React 19/Vite application uses TanStack Router for separate customer and business shells. A typed, versioned `localStorage` repository owns deterministic mock records and exposes commands plus pure selectors, so every customer mutation immediately changes business metrics without duplicated state. Feature folders own focused components while Virgin Atlantic packages provide the branded primitives and Tailfin loading state.

**Tech Stack:** React 19.1, TypeScript 5.8, Vite 6, TanStack Router 1.132, Sass, Zod, date-fns, Vitest, Testing Library, Yarn 4.15, and published `@vaad1st` components.

**Design spec:** `docs/superpowers/specs/2026-07-15-reward-seat-watch-design.md`

---

## File Map

- `package.json`, `.yarnrc.yml`, `tsconfig*.json`, `vite.config.ts`, `index.html`: standalone Yarn/Vite application and test configuration.
- `src/main.tsx`, `src/router.tsx`, `src/app/AppProvider.tsx`: entry point, typed routes, and repository subscription context.
- `src/styles/`: Virgin theme imports, design tokens, shared layout, responsive rules, and reduced-motion handling.
- `src/domain/types.ts`: canonical member, airport, alert, match, notification, booking, CRM, and repository types.
- `src/domain/seed.ts`: fixed IDs and relative future dates generated from a fixed demo clock.
- `src/domain/validation.ts`: pure alert draft validation and Zod schema.
- `src/domain/matching.ts`: preference-gated exact and alternative match eligibility.
- `src/domain/selectors.ts`: pure KPI, demand, route-pressure, distribution, and CRM selectors.
- `src/repository/rewardWatchRepository.ts`: versioned storage, deterministic async commands, cascade deletion, and reset.
- `src/repository/RewardWatchContext.tsx`: React subscription/command boundary over the repository.
- `src/components/`: shared branded button/link, loader, status badge, confirmation dialog, empty state, and prototype toolbar.
- `src/features/customer/`: account shell, alert list/card/form/detail, simulation, notification, and booking pages.
- `src/features/business/`: internal shell, KPI cards, charts, demand filters/table, CRM segments, and offer previews.
- `src/test/`: jsdom setup, in-memory storage, fixtures, and integration test render helper.

## Chunk 1: Foundation And Domain

### Task 1: Scaffold The Branded Application

**Files:**
- Create: `package.json`
- Create: `.yarnrc.yml`
- Create: `tsconfig.json`
- Create: `tsconfig.app.json`
- Create: `vite.config.ts`
- Create: `index.html`
- Create: `src/vite-env.d.ts`
- Create: `src/main.tsx`
- Create: `src/router.tsx`
- Create: `src/app/AppProvider.tsx`
- Create: `src/components/AppLoader.tsx`
- Create: `src/styles/_tokens.scss`
- Create: `src/styles/global.scss`
- Create: `src/test/setup.ts`
- Test: `src/components/AppLoader.test.tsx`

- [ ] **Step 1: Create the runnable Yarn/Vite test harness and private registry configuration**

Use `packageManager: "yarn@4.15.0"`, Node `>=22`, and scripts `dev`, `build`, `test`, `test:watch`, `check-types`, and `preview`. Pin React to `19.1.2` and follow the compatible versions already used by `ai-frontend`; include the Virgin button, typography, badge, text field, select, radio, checkbox, alert, modal, container, theming, design-token, and Tailfin packages. Configure `.yarnrc.yml` with `nodeLinker: node-modules` and the authenticated `vaad1st` GitHub Packages scope using `${NODE_AUTH_TOKEN}`. Before the first red test, create `tsconfig.json`, `tsconfig.app.json`, `vite.config.ts` with `test.environment = 'jsdom'` and `setupFiles: ['./src/test/setup.ts']`, `src/vite-env.d.ts`, and `src/test/setup.ts` importing `@testing-library/jest-dom/vitest`, so `yarn test <path>` is already executable.

- [ ] **Step 2: Install dependencies with Yarn**

Run: `yarn install`

Expected: `yarn.lock` is generated and all `@vaad1st` packages resolve from GitHub Packages. If authentication fails, stop and report the missing `NODE_AUTH_TOKEN`; do not replace the required components with lookalikes.

- [ ] **Step 3: Write the failing Tailfin loader test**

```tsx
it('labels the Virgin loading state', () => {
  render(<AppLoader label="Loading reward alerts" />)
  expect(screen.getByRole('status', { name: 'Loading reward alerts' })).toBeVisible()
  expect(screen.getByTestId('tailfin-loader-component')).toBeVisible()
})
```

- [ ] **Step 4: Run the focused test to verify it fails**

Run: `yarn test src/components/AppLoader.test.tsx`

Expected: FAIL because `AppLoader` does not exist.

- [ ] **Step 5: Implement the app entry, router skeleton, theme, and loader**

`AppLoader` must import `TailfinLoaderComponent` plus its distributed CSS and wrap it in `<div role="status" aria-label={label}>`. The router initially renders lightweight customer and business shell placeholders at `/` and `/business`. Import component-library theme/CSS once from `src/main.tsx`; use `global.scss` for the reset, Virgin palette, page background, focus ring, and a `prefers-reduced-motion` override.

- [ ] **Step 6: Run the test, type check, and build**

Run: `yarn test src/components/AppLoader.test.tsx && yarn check-types && yarn build`

Expected: PASS and Vite emits `dist/`.

- [ ] **Step 7: Commit the scaffold**

```bash
git add package.json yarn.lock .yarnrc.yml tsconfig.json tsconfig.app.json vite.config.ts index.html src
git commit -m "build: scaffold reward watch app"
```

### Task 2: Build The Versioned Repository

**Files:**
- Create: `src/domain/types.ts`
- Create: `src/domain/seed.ts`
- Create: `src/repository/rewardWatchRepository.ts`
- Create: `src/test/memoryStorage.ts`
- Test: `src/repository/rewardWatchRepository.test.ts`

- [ ] **Step 1: Write repository tests for seed, persistence, CRUD, lifecycle, cascade deletion, and reset**

Cover these exact contracts, including every transition later UI work depends on:

```ts
const repository = createRewardWatchRepository(memoryStorage, { delayMs: 0 })
expect((await repository.getSnapshot()).version).toBe(1)

const created = await repository.createAlert(validDraft)
expect(created.status).toBe('Watching')

const cancelled = await repository.cancelAlert(created.id)
expect(cancelled.status).toBe('Cancelled')

const updated = await repository.updateAlert(created.id, { ...validDraft, seats: 4 })
expect(updated.seats).toBe(4)

await expect(repository.simulateMatch(created.id, 'nearby-date')).rejects.toThrow('not eligible')
const matched = await repository.simulateMatch(exactEligibleAlert.id, 'exact')
expect(matched.alert.status).toBe('Match found')
expect(matched.match.alertId).toBe(exactEligibleAlert.id)
expect(matched.notification.alertId).toBe(exactEligibleAlert.id)

const booking = await repository.completeBooking(matched.notification.id, bookingDraft)
expect(booking.alertId).toBe(exactEligibleAlert.id)
expect((await repository.getSnapshot()).alerts.find(a => a.id === exactEligibleAlert.id)?.status).toBe('Booked')
expect((await repository.getSnapshot()).bookings.filter(b => b.alertId === exactEligibleAlert.id)).toHaveLength(1)

await repository.deleteAlert('alert-with-match')
const snapshot = await repository.getSnapshot()
expect(snapshot.alerts.some(({ id }) => id === 'alert-with-match')).toBe(false)
expect(snapshot.matches.some(({ alertId }) => alertId === 'alert-with-match')).toBe(false)
expect(snapshot.notifications.some(({ alertId }) => alertId === 'alert-with-match')).toBe(false)

await repository.reset()
expect(await repository.getSnapshot()).toEqual(createSeedState())
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `yarn test src/repository/rewardWatchRepository.test.ts`

Expected: FAIL because domain and repository modules do not exist.

- [ ] **Step 3: Define focused domain records and deterministic seed data**

Use string-literal unions for `Cabin`, `JourneyType`, `AlertStatus`, `MatchType`, and `NotificationChannel`. Store ISO date strings only. Seed one current customer plus at least nine additional members and at least 18 alerts across all statuses. The member set must deterministically include consenting and opted-out members, family party sizes, Premium/Upper intenders, school-holiday windows, repeat non-bookers, low-points high-intent members, and prior bookers so every required CRM segment has aggregate, excluded, and addressable examples. Include enough inventory/booking records for meaningful metrics, UK/US/Caribbean airports with nearby groups, and demand spanning six travel months. Use a fixed `DEMO_TODAY = '2026-07-15'` so tests and screenshots never drift.

- [ ] **Step 4: Implement the repository interface and storage adapter**

Expose `getSnapshot`, `subscribe`, `createAlert`, `updateAlert`, `cancelAlert`, `deleteAlert`, `simulateMatch`, `completeBooking`, and `reset`. Initialize or migrate to storage key `reward-seat-watch:v1`; clone snapshots at the boundary; serialize every mutation; notify subscribers after persistence; and apply one deterministic delay per public async operation. `cancelAlert` preserves history, while `deleteAlert` removes linked matches and notifications as specified.

- [ ] **Step 5: Run repository tests**

Run: `yarn test src/repository/rewardWatchRepository.test.ts`

Expected: PASS.

- [ ] **Step 6: Commit the repository**

```bash
git add src/domain src/repository src/test/memoryStorage.ts
git commit -m "feat: add deterministic reward watch store"
```

### Task 3: Add Validation, Matching, And Business Selectors

**Files:**
- Create: `src/domain/validation.ts`
- Create: `src/domain/matching.ts`
- Create: `src/domain/selectors.ts`
- Test: `src/domain/validation.test.ts`
- Test: `src/domain/matching.test.ts`
- Test: `src/domain/selectors.test.ts`

- [ ] **Step 1: Write table-driven validation tests**

Test valid one-way and return drafts plus identical airports, past dates, reversed windows, return-before-outbound, seats outside `1..9`, and both service channels disabled. Assert errors by field key so the form can connect them with `aria-describedby`.

- [ ] **Step 2: Write all six match-scenario eligibility tests**

Assert exact is always eligible. Assert nearby date, nearby airport, next-lower cabin, split seats, and outbound-only are each disabled with a human-readable required-preference rationale until the matching flexibility flag is enabled. Also reject airport groups that do not match and cabins that are not the next lower cabin.

- [ ] **Step 3: Write deterministic KPI and consent tests**

```ts
expect(selectOverview(seed)).toMatchObject({
  totalAlerts: seed.alerts.length,
  activeAlerts: seed.alerts.filter(a => ['Watching', 'Match found'].includes(a.status)).length,
  fulfilledAlerts: seed.alerts.filter(a => ['Match found', 'Booked'].includes(a.status)).length,
  expiredAlerts: seed.alerts.filter(a => a.status === 'Expired').length,
  bookings: seed.bookings.length,
  conversionRate: seed.bookings.length / seed.alerts.length,
  revenue: seed.bookings.reduce(
    (sum, booking) => sum + booking.taxes + booking.fees + booking.ancillaryRevenue,
    0,
  ),
})
expect(selectCrmSegments(seed).every(segment =>
  segment.addressableMemberIds.every(id => seed.members.find(member => member.id === id)?.marketingConsent),
)).toBe(true)
```

- [ ] **Step 4: Run the domain tests to verify they fail**

Run: `yarn test src/domain/validation.test.ts src/domain/matching.test.ts src/domain/selectors.test.ts`

Expected: FAIL because the pure functions do not exist.

- [ ] **Step 5: Implement the pure functions**

`validateAlertDraft` returns a typed field-error map. `getMatchScenarios` returns ordered scenario view models with `eligible`, `label`, `rationale`, and normalized inventory changes. `selectOverview` uses only the formulas in the design; revenue is `taxes + fees + ancillaryRevenue`. Additional selectors return top routes, cabin mix, demand by month, party-size distribution, route pressure, filtered demand rows, and consent-safe CRM segment/offer models. Never store selector output.

- [ ] **Step 6: Run all domain and repository tests**

Run: `yarn test src/domain src/repository`

Expected: PASS.

- [ ] **Step 7: Commit domain behavior**

```bash
git add src/domain
git commit -m "feat: add matching and demand intelligence"
```

## Chunk 2: Customer Journey

### Task 4: Create The Account Shell And Alert Management Page

**Files:**
- Create: `src/repository/RewardWatchContext.tsx`
- Create: `src/components/PrototypeToolbar.tsx`
- Create: `src/components/StatusBadge.tsx`
- Create: `src/components/ConfirmDialog.tsx`
- Create: `src/components/EmptyState.tsx`
- Create: `src/features/customer/CustomerShell.tsx`
- Create: `src/features/customer/AlertsPage.tsx`
- Create: `src/features/customer/AlertCard.tsx`
- Create: `src/styles/customer.scss`
- Modify: `src/app/AppProvider.tsx`
- Modify: `src/router.tsx`
- Test: `src/features/customer/AlertsPage.test.tsx`
- Test: `src/components/PrototypeToolbar.test.tsx`

- [ ] **Step 1: Write the management-page tests**

Render with a fresh in-memory repository. Assert the Flying Club hero, member greeting, compact account navigation, active and historical sections, route/date/cabin/seat metadata, status labels, `Create new alert`, business-experience switcher, and reset confirmation. Add an empty-state test after deleting every alert.

- [ ] **Step 2: Run tests to verify they fail**

Run: `yarn test src/features/customer/AlertsPage.test.tsx src/components/PrototypeToolbar.test.tsx`

Expected: FAIL because the shell and page do not exist.

- [ ] **Step 3: Implement the provider and reusable primitives**

Use `useSyncExternalStore` in `RewardWatchContext` so both shells rerender from the same repository. Keep pending action names in context and render `AppLoader` for route loads and an inline `AppLoader` beside or within the disabled action region for every pending reset, create, update, cancel, permanent-delete, match-simulation, and booking-completion command. Tests must assert the Tailfin test ID during each pending command. `ConfirmDialog` must trap focus through the Virgin modal, restore focus when closed, and require explicit destructive confirmation.

- [ ] **Step 4: Implement the customer account shell and alert cards**

Match the approved account visual: light global header, purple Flying Club hero, desktop left account navigation, white content surface, red primary actions, and compact mobile menu below 768px. Use Virgin typography, button, badge, container, and modal components with their distributed CSS. Sort active alerts before historical alerts and use semantic headings/lists.

- [ ] **Step 5: Run focused tests and accessibility assertions**

Run: `yarn test src/features/customer/AlertsPage.test.tsx src/components/PrototypeToolbar.test.tsx`

Expected: PASS with no React act warnings.

- [ ] **Step 6: Commit customer management**

```bash
git add src/app src/components src/features/customer src/repository/RewardWatchContext.tsx src/router.tsx src/styles/customer.scss
git commit -m "feat(customer): add alert management dashboard"
```

### Task 5: Implement Alert Creation, Editing, And Detail

**Files:**
- Create: `src/features/customer/AlertForm.tsx`
- Create: `src/features/customer/AlertFormPage.tsx`
- Create: `src/features/customer/AlertDetailPage.tsx`
- Create: `src/features/customer/AlertSummary.tsx`
- Create: `src/features/customer/NotFoundPage.tsx`
- Modify: `src/router.tsx`
- Modify: `src/styles/customer.scss`
- Test: `src/features/customer/AlertForm.test.tsx`
- Test: `src/features/customer/alertCrud.integration.test.tsx`

- [ ] **Step 1: Write failing accessible form tests**

Assert all fields from the design, conditional return dates, per-field validation, preserved values after errors, and separate service-notification versus marketing language. Explicitly switch both email and push off and assert submission is blocked with an accessible channel-group error connected by `aria-describedby`; then leave marketing consent off while enabling one service channel and assert submission succeeds. Submit a complete alert and assert the repository receives normalized values. Use the Virgin select, text field, radio, checkbox, alert, and button components.

- [ ] **Step 2: Write failing CRUD route integration tests**

Start at `/alerts/new`, create an alert, assert navigation to `/alerts/:id` and confirmation copy, edit cabin/seats, cancel it while retaining history, permanently delete it through confirmation, and assert navigation back to `/`. Include missing-ID behavior.

- [ ] **Step 3: Run tests to verify they fail**

Run: `yarn test src/features/customer/AlertForm.test.tsx src/features/customer/alertCrud.integration.test.tsx`

Expected: FAIL because form and detail routes do not exist.

- [ ] **Step 4: Implement the form with native state and pure validation**

Keep one `AlertDraft` state object and update fields by name; do not add a form framework. Set `aria-invalid` and `aria-describedby`, focus the error summary after invalid submit, retain the draft on repository failure, and show a retryable Virgin alert. Default at least email service notification on, but never default marketing consent on.

- [ ] **Step 5: Implement create/edit/detail route behavior**

The detail page restates the route, windows, journey, cabin, seats, enabled flexibility, and service channels in plain language. Actions are valid by status: edit/cancel for active alerts, permanent delete for all, and create another. Move focus to the confirmation heading after create/update and announce status changes in an `aria-live="polite"` region.

- [ ] **Step 6: Run form and CRUD tests**

Run: `yarn test src/features/customer/AlertForm.test.tsx src/features/customer/alertCrud.integration.test.tsx`

Expected: PASS.

- [ ] **Step 7: Commit alert CRUD**

```bash
git add src/features/customer src/router.tsx src/styles/customer.scss
git commit -m "feat(customer): add alert creation and editing"
```

### Task 6: Complete Match, Notification, And Booking Conversion

**Files:**
- Create: `src/features/customer/MatchSimulator.tsx`
- Create: `src/features/customer/NotificationPage.tsx`
- Create: `src/features/customer/BookingPage.tsx`
- Create: `src/features/customer/BookingSummary.tsx`
- Modify: `src/features/customer/AlertDetailPage.tsx`
- Modify: `src/router.tsx`
- Test: `src/features/customer/MatchSimulator.test.tsx`
- Test: `src/features/customer/conversion.integration.test.tsx`

- [ ] **Step 1: Write simulator tests for enabled and disabled scenarios**

Assert the six scenarios are visible; disabled alternatives expose their rationale; exact is enabled; selecting an eligible scenario shows Tailfin loading, creates one match plus notification, changes status to `Match found`, and navigates to the notification preview.

- [ ] **Step 2: Write the conversion integration test**

Simulate an exact match, assert notification route/date/cabin/seats and email/push previews, follow `Book now`, assert URL search parameters prefill the booking page, complete booking, then assert customer status `Booked`, one additional business booking, and updated conversion/revenue selectors. Trigger booking completion a second time and assert no second booking is written and conversion/revenue remain unchanged.

- [ ] **Step 3: Run tests to verify they fail**

Run: `yarn test src/features/customer/MatchSimulator.test.tsx src/features/customer/conversion.integration.test.tsx`

Expected: FAIL because simulator, notification, and booking pages do not exist.

- [ ] **Step 4: Implement deterministic simulation and deep links**

Render each scenario from `getMatchScenarios`. Call `repository.simulateMatch(alertId, scenario.type)` only when eligible. Generate `/book?notificationId=...&origin=...&destination=...&outbound=...&return=...&cabin=...&seats=...`; parse it with a typed TanStack Router search schema. Notification cards must clearly label service channels and show the points plus taxes price.

- [ ] **Step 5: Implement booking completion**

Show a prefilled flight summary, points balance, cash taxes/fees, optional seat/bag ancillary choices, and a clear simulated-booking disclaimer. Completion writes one idempotent booking, changes the alert to `Booked`, and presents links to the alert and business overview.

- [ ] **Step 6: Run the customer test suite**

Run: `yarn test src/features/customer src/repository src/domain`

Expected: PASS.

- [ ] **Step 7: Commit conversion flow**

```bash
git add src/features/customer src/router.tsx
git commit -m "feat(customer): add match-to-booking journey"
```

## Chunk 3: Business Intelligence And Completion

### Task 7: Build The Executive And Demand Dashboards

**Files:**
- Create: `src/features/business/BusinessShell.tsx`
- Create: `src/features/business/BusinessOverviewPage.tsx`
- Create: `src/features/business/MetricCard.tsx`
- Create: `src/features/business/BarChart.tsx`
- Create: `src/features/business/DonutChart.tsx`
- Create: `src/features/business/DemandPage.tsx`
- Create: `src/features/business/DemandFilters.tsx`
- Create: `src/features/business/DemandTable.tsx`
- Create: `src/styles/business.scss`
- Modify: `src/router.tsx`
- Test: `src/features/business/BusinessOverviewPage.test.tsx`
- Test: `src/features/business/DemandPage.test.tsx`

- [ ] **Step 1: Write failing overview tests**

Assert total, active, fulfilled, expired, bookings, conversion, and revenue exactly equal selector output. Assert watched routes/cabins, unmet-demand ranking, month chart, party-size chart, and an insight sentence such as demand-to-inventory ratio. Verify values update after an alert booking mutation without remounting the app. For `/business`, `/business/demand`, and `/business/crm`, also assert Tailfin during the initial repository read and a clear Virgin error alert with retry action after an injected read failure.

- [ ] **Step 2: Write failing demand-filter tests**

Assert route and cabin filters remain above results, filter rows deterministically, expose requested versus available seats and pressure ratio, show an empty state, and reset filters. Assert deterministic travel-month and party-size breakdowns are present on this route as well as the overview. The table must have a caption and an explicit `tabIndex=0` scroll region on narrow layouts.

- [ ] **Step 3: Run tests to verify they fail**

Run: `yarn test src/features/business/BusinessOverviewPage.test.tsx src/features/business/DemandPage.test.tsx`

Expected: FAIL because business pages do not exist.

- [ ] **Step 4: Implement the internal shell and overview**

Use a dark utility header, restrained purple navigation, white analytical surfaces, red priority callouts, and dense but readable spacing. Use semantic data lists for KPIs and accessible SVG/CSS charts whose values are also present as text; do not add a charting dependency. Format currency with `Intl.NumberFormat('en-GB', { currency: 'GBP' })` and conversion with one decimal place.

- [ ] **Step 5: Implement demand exploration and responsive table behavior**

Route/cabin selects use Virgin fields. Render the filtered travel-month and party-size visual/text breakdowns above the results. Desktop renders a semantic table; below 768px, rows become labelled cards or remain in an explicitly labelled scroll region without clipping filters. All charts stack and KPI columns collapse at the specified breakpoints.

- [ ] **Step 6: Run business tests**

Run: `yarn test src/features/business/BusinessOverviewPage.test.tsx src/features/business/DemandPage.test.tsx`

Expected: PASS.

- [ ] **Step 7: Commit business dashboards**

```bash
git add src/features/business src/router.tsx src/styles/business.scss
git commit -m "feat(business): add demand dashboards"
```

### Task 8: Add Consent-Safe CRM Opportunities

**Files:**
- Create: `src/features/business/CrmPage.tsx`
- Create: `src/features/business/SegmentCard.tsx`
- Create: `src/features/business/OfferPreview.tsx`
- Modify: `src/router.tsx`
- Modify: `src/styles/business.scss`
- Test: `src/features/business/CrmPage.test.tsx`

- [ ] **Step 1: Write failing CRM tests**

Assert families watching Orlando, premium cabin intenders, school-holiday planners, repeat non-bookers, and high-intent/insufficient-points segments. Assert aggregate count can include all matching members, addressable count includes only marketing-consenting members, previews never contain opted-out member IDs, and the UI has no send action. In a shared-router integration case, simulate a match and complete a booking through the repository, then assert demand pressure and affected CRM aggregate/addressable counts refresh without remounting.

- [ ] **Step 2: Run the test to verify it fails**

Run: `yarn test src/features/business/CrmPage.test.tsx`

Expected: FAIL because CRM components do not exist.

- [ ] **Step 3: Implement segment cards and offer preview dialogs**

Each card shows trigger, aggregate audience, consent-safe addressable audience, projected value, and a preview button. Offer previews label themselves as prototypes and show subject/push copy, personalization tokens, rationale, and exclusion count. Use the Virgin modal and alert components; never expose a campaign-send command.

- [ ] **Step 4: Run CRM and selector tests**

Run: `yarn test src/features/business/CrmPage.test.tsx src/domain/selectors.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit CRM intelligence**

```bash
git add src/features/business src/router.tsx src/styles/business.scss
git commit -m "feat(business): add consent-safe CRM insights"
```

### Task 9: Harden Responsive And Accessible Behavior

**Files:**
- Modify: `src/styles/global.scss`
- Modify: `src/styles/customer.scss`
- Modify: `src/styles/business.scss`
- Modify: customer and business components only where semantic/focus fixes are required
- Create: `src/test/accessibility.integration.test.tsx`

- [ ] **Step 1: Write integration assertions for landmarks, labels, focus, and announcements**

Assert one main landmark, uniquely named navigation landmarks, labelled controls, error-summary focus, dialog focus restoration, polite status announcements, chart text alternatives, and keyboard-reachable scroll regions. Mock `prefers-reduced-motion: reduce` and assert Tailfin remains understandable with nonessential transitions disabled.

- [ ] **Step 2: Run the accessibility test to expose gaps**

Run: `yarn test src/test/accessibility.integration.test.tsx`

Expected: FAIL on any missing semantic/focus behavior.

- [ ] **Step 3: Apply the minimum semantic and responsive fixes**

Support 360px without page-level horizontal scrolling. Below 768px compact customer navigation, stack forms/actions and business charts, reduce KPI columns, preserve filter access, and adapt demand data. At 768px and above restore side-by-side shells. Use visible `:focus-visible` styles and do not encode status or chart meaning by color alone.

- [ ] **Step 4: Run the full automated suite**

Run: `yarn test && yarn check-types && yarn build`

Expected: all tests pass, TypeScript emits no errors, and Vite completes production build.

- [ ] **Step 5: Commit hardening changes**

```bash
git add src
git commit -m "fix: harden responsive accessibility"
```

### Task 10: Verify The Complete Demo In Browser

**Files:**
- Create: `README.md`
- Modify: implementation files only for defects found during verification

- [ ] **Step 1: Document local setup and demo script**

Include prerequisites (`Node >=22`, Yarn 4.15, `NODE_AUTH_TOKEN` for initial install), `yarn install`, `yarn dev`, `yarn test`, `yarn check-types`, `yarn build`, route index, reset behavior, mock-data disclaimer, and a concise customer-to-business walkthrough.

- [ ] **Step 2: Start the app and run desktop browser walkthroughs**

Run: `yarn dev --host 127.0.0.1`

Verify at 1440x1000: create and edit an alert; simulate exact and one eligible alternative; inspect notification; book; confirm customer state; confirm business KPI change; filter demand; preview CRM offer; reset demo.

- [ ] **Step 3: Run mobile and keyboard walkthroughs**

Verify at 390x844 and 360x800: no page-level horizontal scroll; compact customer navigation; stacked forms/actions/charts; usable demand filters/data; modal fit. Complete the create-to-book path with keyboard only and inspect focus/announcements.

- [ ] **Step 4: Run final evidence commands after browser fixes**

Run: `yarn test && yarn check-types && yarn build && git status --short`

Expected: tests, types, and build pass; status contains only intended README or verification fixes.

- [ ] **Step 5: Commit documentation and final fixes**

```bash
git add README.md src
git commit -m "docs: add reward watch demo guide"
```

- [ ] **Step 6: Request final code review**

Use `superpowers:requesting-code-review` against the full branch diff from `main`. Resolve all correctness, accessibility, privacy, and acceptance findings, rerun the final evidence commands, then use `superpowers:finishing-a-development-branch` for integration options.
