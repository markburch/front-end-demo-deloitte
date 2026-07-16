# Single Travel Dates Design

## Goal

Replace outbound and return date ranges with one outbound date and, for return journeys, one return date.

## Data Model

`AlertDraft` and `RewardAlert` will use:

- `outboundDate: string`
- `returnDate?: string`

The existing `outboundStart`, `outboundEnd`, `returnStart`, and `returnEnd` fields will be removed. This demo has no production persistence compatibility requirement, so structurally outdated local data will fail schema validation and reset to the deterministic seed.

## Product Behavior

The alert form will show one required **Outbound date** field. Return journeys will additionally show one required **Return date** field; one-way journeys will omit and clear it. Validation will reject past outbound dates and return dates before the outbound date.

Alert cards, detail pages, matching, notifications, booking links, demand analysis, and seeded records will consume the single dates. Existing flexibility preferences continue to describe matching around the chosen date and do not require a stored date range.

## Verification

Tests will be updated first to define the renamed model and simplified validation. Repository, customer journey, business selector, accessibility, type, and production build checks must pass before `main` is pushed.
