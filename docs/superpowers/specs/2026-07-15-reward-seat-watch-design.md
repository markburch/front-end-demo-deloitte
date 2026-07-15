# Reward Seat Watch Prototype Design

## Purpose

Build a locally runnable Virgin Atlantic concept demo that proves two connected propositions:

1. Flying Club members can save reward-seat searches and act quickly when inventory appears.
2. Virgin Atlantic can turn aggregate saved-search intent into demand, inventory, booking, and CRM insight.

The prototype must give equal weight to the customer journey and the internal business case. It uses realistic, deterministic mock data rather than production authentication, inventory, notification, booking, or CRM integrations.

## Success Criteria

The demo succeeds when a user can:

- Create, view, edit, and delete a Reward Seat Watch alert.
- See a clear confirmation summarising the saved search.
- Simulate exact, alternative, and partial availability matches.
- Preview the resulting notification and follow a pre-filled `Book Now` journey.
- Complete a simulated booking and see related customer and business states update.
- Explore internal dashboards for demand, unmet demand, conversion, revenue, and CRM opportunities.
- Reset the demo to known seed data.

## Technical Direction

Create a standalone React 19 and TypeScript application in the currently empty project directory. Use:

- Vite for development and production builds.
- TanStack Router for typed customer and business route trees.
- Sass for product-specific layout and styling.
- Yarn 4, following the setup conventions in the local `ai-frontend` project.
- Published `@vaad1st` component packages from the Virgin Atlantic component library.
- Vitest and Testing Library for automated tests.
- Browser `localStorage` behind a typed repository interface for deterministic persistence.

The app is a single deployment with two distinct shells. This avoids duplicated setup while allowing customer actions to update internal metrics immediately.

## Routes

### Customer

- `/`: Reward Seat Watch management page with active and historical alerts.
- `/alerts/new`: Alert creation form.
- `/alerts/:alertId`: Confirmation and alert detail page with management and simulation controls.
- `/alerts/:alertId/edit`: Alert editing form.
- `/notification/:notificationId`: Availability notification preview.
- `/book`: Pre-filled simulated reward booking journey.

### Business

- `/business`: Executive overview and KPI dashboard.
- `/business/demand`: Route, cabin, month, and party-size demand analysis.
- `/business/crm`: Consent-safe audience segments and personalized offer opportunities.

A discreet prototype switcher links the customer and internal experiences without implying that production customers can access the business routes.

## Experience Design

### Customer Experience

The customer shell draws from the supplied Flying Club account screenshot: a light global header, purple Flying Club hero, account navigation, generous white space, and red action accents. It should feel like a native account feature rather than a campaign landing page.

The management page opens with a concise explanation and a primary `Create new alert` action. Alert cards show route, date range, journey type, cabin, seats, created date, and status. Statuses are `Watching`, `Match found`, `Expired`, `Cancelled`, and `Booked`.

Active alerts can be cancelled, which changes their status to `Cancelled` and preserves them in customer history and aggregate reporting. Any alert can also be permanently deleted through a separate confirmed action. Permanent deletion removes the alert and its customer-linked matches and notifications from the prototype store; subsequent metrics derive from the remaining records. This distinction makes cancellation reversible as a lifecycle concept while satisfying the customer's right to delete saved searches.

The creation form captures:

- Origin and destination airports.
- One-way or return journey.
- Outbound date range and return date range when applicable.
- Cabin.
- Required seat count.
- Optional flexibility for nearby dates, nearby airports, alternative cabins, split-seat availability, and outbound-only availability.
- Email and push notification preferences.
- Marketing consent state, clearly separated from service notifications.

The confirmation screen restates the saved search in plain language, then provides `Edit alert`, `Cancel alert`, `Delete permanently`, and `Create another alert` actions where valid for the current status. A clearly labelled prototype panel can simulate an exact match or an eligible alternative.

### Business Experience

The internal shell uses the same Virgin brand tokens but has a denser, decision-oriented dashboard layout. It includes a dark utility header, restrained purple surfaces, red emphasis for priority insights, and clear data hierarchy.

The overview includes:

- Total alerts created.
- Active, fulfilled, and expired alerts.
- Bookings generated from alerts.
- Alert-to-booking conversion rate.
- Revenue from taxes, fees, and ancillary purchases.
- Most watched routes and cabins.
- Highest unmet-demand routes.
- Demand by travel month and party size.

KPI calculations are deterministic:

- `Total alerts created` is the count of alert records currently present, across all statuses.
- `Active alerts` includes `Watching` and `Match found`.
- `Fulfilled alerts` includes alerts with an accepted exact or alternative match, represented by `Match found` and `Booked`.
- `Expired alerts` includes only `Expired`.
- `Bookings generated` is the count of booking records linked to alerts.
- `Alert-to-booking conversion` is linked booking records divided by total alert records currently present.
- `Revenue` is the sum of taxes, fees, and ancillary revenue on linked booking records; points have no cash value in this metric.

The demand screen supports route and cabin filtering and shows requested seats alongside available inventory. It highlights ratios such as `Premium reward demand for Orlando is 8x available inventory in August`.

The CRM screen derives audience segments from seeded member and alert data. It includes families watching Orlando, premium cabin intenders, school-holiday planners, repeat non-bookers, and members with high intent but insufficient points. Each segment can preview an appropriate offer, but the prototype never sends communications.

## Data Model

The mock domain contains these core records:

- `Member`: profile, tier, points balance, notification preferences, and marketing consent.
- `Airport`: IATA code, city, airport name, country, and nearby-airport group.
- `RewardAlert`: member, route, journey type, date windows, cabin, seats, flexibility, status, and timestamps.
- `InventoryEvent`: route, date, cabin, seat count, points price, taxes, and availability timestamp.
- `AlertMatch`: alert, inventory event, match type, match rationale, matched seats, and timestamp.
- `Notification`: member, alert match, channel, delivery state, and deep-link parameters.
- `Booking`: alert, selected inventory, party size, points spent, taxes, fees, ancillary revenue, and timestamp.
- `CrmOpportunity`: member or segment, trigger, offer type, eligibility, consent state, and projected value.

Repository selectors derive KPIs, time-series data, route pressure, cabin mix, party-size distribution, and segments. Metrics are never maintained as separate mutable state.

## State And Data Flow

On first load, the repository writes versioned seed data to `localStorage`. Subsequent reads and writes go through the repository so UI code does not depend directly on browser storage. A reset action replaces current data with the deterministic seed.

Creating an alert writes a `RewardAlert` with `Watching` status. Exact matches are always eligible. Alternative simulations are eligible only when the corresponding preference is enabled on the alert:

- Nearby dates must fall within the configured flexibility window.
- Nearby airports must belong to the origin or destination's nearby-airport group.
- Alternative cabins may use the next lower cabin only.
- Split-seat matches require the split-seat preference and may offer fewer seats than requested.
- Outbound-only matches require a return journey and the outbound-only preference.

The simulator exposes exact, nearby-date, nearby-airport, alternative-cabin, split-seat, and outbound-only scenarios. Ineligible alternatives are disabled and explain which preference is required. An eligible simulation creates an `InventoryEvent`, `AlertMatch`, and `Notification`, records the match type and rationale, then changes the alert to `Match found`. Following `Book Now` builds a pre-filled booking search from the notification deep link. Completing the simulated booking creates a `Booking` and changes the alert to `Booked`.

Because customer and business screens use the same repository and derived selectors, these actions immediately update active-alert, fulfillment, conversion, revenue, unmet-demand, and CRM calculations.

Repository operations use short deterministic delays to demonstrate loading states. Every route-level and action-level loading state uses `@vaad1st/component.atom.tailfin-loader`.

## Component Boundaries

Virgin packages should provide typography, buttons, text and select fields, radios, checkboxes, icons, badges, alerts, modals, containers, and the Tailfin loader. Product-specific components include:

- `CustomerShell` and `BusinessShell` for route-level chrome.
- `AlertCard`, `AlertList`, `AlertForm`, and `AlertSummary` for alert management.
- `MatchSimulator` and `MatchResult` for prototype inventory events.
- `NotificationPreview` and `BookingSummary` for the conversion journey.
- `MetricCard`, chart components, `DemandTable`, and filter controls for analytics.
- `SegmentCard` and `OfferPreview` for CRM opportunities.
- `DemoToolbar` for experience switching and deterministic reset.

Components consume typed repository commands and selectors rather than storage details. Files should remain focused; shared behavior is extracted only when it has multiple consumers.

## Validation And Failure Handling

Form validation must reject:

- Identical origin and destination airports.
- Past dates.
- End dates before start dates.
- Return travel before outbound travel.
- Unsupported party sizes.
- An alert with neither email nor push service notifications enabled.

Service notifications are required operational preferences rather than marketing consent: the customer must enable at least one delivery channel so the watch can function. Marketing consent remains separate, optional, and never blocks alert creation.

Submission failures retain entered values and display a Virgin alert with a retry action. Missing records render a useful not-found state with navigation back to the relevant dashboard. Empty alert lists and empty filtered business results provide clear next actions. Delete and reset actions require confirmation.

Status changes are announced to assistive technology. Focus moves to confirmation headings and dialogs appropriately. Reduced-motion preferences disable nonessential animation while retaining an understandable Tailfin loading state.

## Privacy And Consent

The customer form explains that saved searches are used to monitor availability and improve services. Marketing use is separately described and controlled by the member's existing consent preference.

CRM selectors exclude non-consenting members from addressable campaign counts and offer previews. Aggregate demand metrics may still include de-identified alert intent. The prototype displays this distinction explicitly and does not simulate bypassing consent.

## Testing And Verification

Automated tests cover:

- Repository seeding, versioning, reset, and derived calculations.
- Alert status transitions and booking conversion.
- Form validation and accessible error output.
- Create, edit, delete, and confirmation flows.
- Exact, alternative, and partial match simulations.
- Notification deep-link parameter construction.
- Consent filtering for CRM segments.
- The cross-dashboard journey from alert creation to business metric updates.

Completion verification includes:

- Unit and component tests.
- Type checking.
- Production build.
- Browser walkthroughs of the primary customer and business journeys.
- Desktop and mobile viewport checks.
- Keyboard navigation, labels, focus, announcements, contrast, and reduced-motion checks.

Responsive acceptance starts at a 360-pixel viewport. Below 768 pixels, the customer account navigation becomes a compact menu, forms and action groups become single-column, and alert metadata wraps without horizontal scrolling. The business KPI grid reduces to one or two columns, charts stack vertically, filters remain available above their results, and wide demand tables switch to labelled cards or an explicitly scrollable region. At 768 pixels and above, both shells use their full side-by-side dashboard layouts.

## Out Of Scope

- Production Flying Club authentication.
- Live reward inventory or booking APIs.
- Real push notifications or email delivery.
- Real CRM activation or campaign sending.
- Server-side storage, multi-user synchronization, or production authorization.
- Predictive models; all insights are deterministic calculations over seed data.

## Reference Sources

- Local `ai-frontend` project for Vite, React, Yarn, and component-library consumption patterns.
- Local `component-library` project for available packages and Tailfin loader usage.
- Local Flying Club account app and supplied screenshot for account-area branding.
- Virgin Atlantic Reward Flight Finder for customer-facing visual language.
