import {
  Outlet,
  createRootRoute,
  createRoute,
  createRouter,
  type RouterHistory,
} from '@tanstack/react-router'

import { AppProvider } from './app/AppProvider'
import { parseBookingSearch } from './domain/bookingSearch'
import type { BookingSearch } from './domain/bookingSearch'
import type { RewardWatchRepository } from './domain/types'
import { AlertDetailPage } from './features/customer/AlertDetailPage'
import { AlertFormPage } from './features/customer/AlertFormPage'
import { AlertsPage } from './features/customer/AlertsPage'
import { BookingPage } from './features/customer/BookingPage'
import { CustomerShell } from './features/customer/CustomerShell'
import { NotificationPage } from './features/customer/NotificationPage'

function CustomerRoute() {
  return (
    <CustomerShell>
      <AlertsPage />
    </CustomerShell>
  )
}

function CustomerPage({ children }: React.PropsWithChildren) {
  return <CustomerShell>{children}</CustomerShell>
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

interface CreateAppRouterOptions {
  repository?: RewardWatchRepository
  history?: RouterHistory
}

export function createAppRouter(options: CreateAppRouterOptions = {}) {
  const rootRoute = createRootRoute({
    component: () => (
      <AppProvider repository={options.repository}>
        <Outlet />
      </AppProvider>
    ),
  })
  const customerRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/',
    component: CustomerRoute,
  })
  const newAlertRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/alerts/new',
    component: () => <CustomerPage><AlertFormPage mode="create" /></CustomerPage>,
  })
  const alertDetailRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/alerts/$alertId',
    validateSearch: (search: Record<string, unknown>) => ({
      created: search.created === true || search.created === 'true',
      updated: search.updated === true || search.updated === 'true',
    }),
    component: () => <CustomerPage><AlertDetailPage /></CustomerPage>,
  })
  const editAlertRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/alerts/$alertId/edit',
    component: () => <CustomerPage><AlertFormPage mode="edit" /></CustomerPage>,
  })
  const notificationRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/notification/$notificationId',
    component: () => <CustomerPage><NotificationPage /></CustomerPage>,
  })
  const bookingRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/book',
    validateSearch: parseBookingSearch,
    component: () => <CustomerPage><BookingPage /></CustomerPage>,
  })
  const businessRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/business',
    component: BusinessPlaceholder,
  })
  const routeTree = rootRoute.addChildren([
    customerRoute,
    newAlertRoute,
    alertDetailRoute,
    editAlertRoute,
    notificationRoute,
    bookingRoute,
    businessRoute,
  ])

  return createRouter({ routeTree, history: options.history })
}

export const router = createAppRouter()

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
