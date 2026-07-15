import {
  Outlet,
  createRootRoute,
  createRoute,
  createRouter,
} from '@tanstack/react-router'

import { AppProvider } from './app/AppProvider'

function RootLayout() {
  return (
    <AppProvider>
      <Outlet />
    </AppProvider>
  )
}

function CustomerPlaceholder() {
  return (
    <main className="route-placeholder route-placeholder--customer">
      <p className="route-placeholder__eyebrow">Flying Club</p>
      <h1>Reward Seat Watch</h1>
      <p>Your reward flight alerts will appear here.</p>
    </main>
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
  component: CustomerPlaceholder,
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
