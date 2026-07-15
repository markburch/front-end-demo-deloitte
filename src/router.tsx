import {
  Outlet,
  createRootRoute,
  createRoute,
  createRouter,
} from '@tanstack/react-router'

import { AppProvider } from './app/AppProvider'
import { AlertsPage } from './features/customer/AlertsPage'
import { CustomerShell } from './features/customer/CustomerShell'

function RootLayout() {
  return (
    <AppProvider>
      <Outlet />
    </AppProvider>
  )
}

function CustomerRoute() {
  return (
    <CustomerShell>
      <AlertsPage />
    </CustomerShell>
  )
}

function BusinessPlaceholder() {
  return (
    <main className="route-placeholder route-placeholder--business">
      <p className="route-placeholder__eyebrow">Reward intelligence</p>
      <h1>Demand overview</h1>
      <p>Customer demand and conversion metrics will appear here.</p>
    </main>
  )
}

const rootRoute = createRootRoute({ component: RootLayout })

const customerRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: CustomerRoute,
})

const businessRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/business',
  component: BusinessPlaceholder,
})

const routeTree = rootRoute.addChildren([customerRoute, businessRoute])

export const router = createRouter({ routeTree })

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
