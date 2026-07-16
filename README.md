# Reward Seat Watch demo

A local Virgin Atlantic prototype connecting a Flying Club reward-seat alert journey with internal demand and CRM intelligence. All data, availability, notifications, and bookings are simulated in the browser.

## Prerequisites

- Node.js 22 or newer
- Yarn 4.15
- A `NODE_AUTH_TOKEN` with access to the `@vaad1st` GitHub Packages scope for the initial install

Configure the token in your user-level Yarn settings or export it before installing dependencies. Never commit the token to this repository.

## Run locally

```bash
yarn install
yarn dev
```

Vite prints the local URL, normally `http://localhost:5173`.

## Quality checks

```bash
yarn test
yarn check-types
yarn build
```

## Routes

| Route | Experience |
| --- | --- |
| `/` | Flying Club alert dashboard |
| `/alerts/new` | Create a reward-seat alert |
| `/alerts/:id` | Alert details and match simulator |
| `/alerts/:id/edit` | Edit an active alert |
| `/notification/:id` | Email and push match preview |
| `/book` | Simulated reward booking |
| `/business` | Commercial overview and KPIs |
| `/business/demand` | Demand and inventory explorer |
| `/business/crm` | Consent-safe CRM opportunities |

## Demo walkthrough

1. Open `/` as Amelia, a simulated Flying Club member.
2. Create an alert with a route, date window, cabin, party size, matching flexibility, and at least one service notification channel.
3. Edit the alert, then simulate an exact or eligible alternative match from its detail page.
4. Inspect the notification preview and select **Book now**.
5. Add optional seat or bag ancillaries and complete the simulated booking.
6. Open `/business` to see bookings, conversion, and revenue update from the same shared store.
7. Use `/business/demand` to filter unmet route, cabin, and month demand.
8. Use `/business/crm` to preview a consent-filtered offer. The prototype never sends campaigns.

Use **Reset demo** from either experience to restore the deterministic seed data. The reset removes all local changes made during the walkthrough.

## Data and privacy

The application has no backend and performs no real authentication, availability search, notification delivery, booking, or campaign activation. Seeded member profiles and financial values are fictional. Browser `localStorage` persists the shared demo state until it is reset or cleared. Marketing opt-out and service-notification choices are respected by the simulated CRM and alert flows.
