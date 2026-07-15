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
import { BusinessOverviewPage } from './features/business/BusinessOverviewPage'
import { BusinessShell } from './features/business/BusinessShell'
import { CrmPage } from './features/business/CrmPage'
import { DemandPage } from './features/business/DemandPage'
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

function BusinessPage({ children }: React.PropsWithChildren) {
  return <BusinessShell>{children}</BusinessShell>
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
    component: () => <BusinessPage><BusinessOverviewPage /></BusinessPage>,
  })
  const demandRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/business/demand',
    component: () => <BusinessPage><DemandPage /></BusinessPage>,
  })
  const crmRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/business/crm',
    component: () => <BusinessPage><CrmPage /></BusinessPage>,
  })
  const routeTree = rootRoute.addChildren([
    customerRoute,
    newAlertRoute,
    alertDetailRoute,
    editAlertRoute,
    notificationRoute,
    bookingRoute,
    businessRoute,
    demandRoute,
    crmRoute,
  ])

  return createRouter({ routeTree, history: options.history })
}

export const router = createAppRouter()

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
