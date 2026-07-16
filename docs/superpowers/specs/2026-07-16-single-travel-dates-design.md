# Single Travel Dates Design

## Goal

Replace outbound and return date ranges with one outbound date and, for return journeys, one return date.

## Data Model

`AlertDraft` and `RewardAlert` will use:

- `outboundDate: string`
- `returnDate?: string`

The existing `outboundStart`, `outboundEnd`, `returnStart`, and `returnEnd` fields will be removed. This demo has no production persistence compatibility requirement, so structurally outdated local data will fail schema validation and reset to the deterministic seed.

## Product Behavior

The alert form will show one required **Outbound date** field. Return journeys will additionally show one required **Return date** field. Switching from return to one-way permanently clears `returnDate`; switching back requires the member to enter it again.

Validation compares calendar-date strings against the demo's fixed `today` value, without time or timezone conversion. It rejects outbound dates before `today` and return dates before the outbound date. Same-day returns are valid.

Existing flexibility behavior is unchanged: `flexibilityDays` defines the symmetric window around the selected outbound date for nearby-date matching. Exact matching uses the selected dates. Nearby-date simulation adjusts only the outbound leg and preserves the return date. A one-way alert has no return leg to match.

All downstream contracts will replace the old fields directly:

- Alert cards and details render `outboundDate` and optional `returnDate` as individual dates, not ranges.
- Matching and seeded inventory map `outboundDate` and `returnDate` directly to their corresponding inventory fields.
- Booking and notification deep links continue to use query keys `outbound` and optional `return`, sourced from the renamed fields.
- Demand month calculations use `outboundDate`.
- Persisted alert records and repository inputs contain no `outboundStart`, `outboundEnd`, `returnStart`, or `returnEnd` keys.

On repository initialization, malformed JSON or any stored state that fails the strict current schema is silently replaced and persisted with the deterministic seed. This includes legacy records containing the removed field shape. The existing prototype reset behavior remains unchanged.

## Verification

Tests will be updated first to define the renamed model and simplified validation. Coverage must include:

- today and past-date boundaries;
- same-day, earlier, and later return dates;
- return-to-one-way clearing and required re-entry when switching back;
- malformed and legacy localStorage fallback to the deterministic seed;
- exact and nearby-date matching plus booking deep-link fields;
- demand month calculations from `outboundDate`.

Repository, customer journey, business selector, accessibility, type, and production build checks must pass before `main` is pushed.
