import type { PropsWithChildren } from 'react'

import { PrototypeToolbar } from '../../components/PrototypeToolbar'
import '../../styles/business.scss'

export function BusinessShell({ children }: PropsWithChildren) {
  return (
    <div className="business-shell">
      <header className="business-header">
        <div className="business-header__utility">
          <a className="business-brand" href="/business" aria-label="Virgin Atlantic reward intelligence home">
            <span className="business-brand__mark">VA</span>
            <span>
              <strong>Reward intelligence</strong>
              <small>Commercial decision workspace</small>
            </span>
          </a>
          <a className="business-header__customer-link" href="/">Customer experience</a>
        </div>
        <nav className="business-nav" aria-label="Business intelligence">
          <a href="/business">Overview</a>
          <a href="/business/demand">Demand explorer</a>
          <a href="/business/crm">CRM opportunities</a>
        </nav>
      </header>
      <main className="business-main">{children}</main>
      <PrototypeToolbar />
    </div>
  )
}
