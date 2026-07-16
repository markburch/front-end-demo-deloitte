import { Link } from '@tanstack/react-router'
import type { PropsWithChildren } from 'react'

import { PrototypeToolbar } from '../../components/PrototypeToolbar'
import '../../styles/business.scss'

export function BusinessShell({ children }: PropsWithChildren) {
  return (
    <div className="business-shell">
      <header className="business-header">
        <div className="business-header__utility">
          <Link className="business-brand" to="/business" aria-label="Virgin Atlantic reward intelligence home">
            <span className="business-brand__mark">VA</span>
            <span>
              <strong>Reward intelligence</strong>
              <small>Commercial decision workspace</small>
            </span>
          </Link>
          <Link className="business-header__customer-link" to="/">Customer experience</Link>
        </div>
        <nav className="business-nav" aria-label="Business intelligence">
          <Link to="/business">Overview</Link>
          <Link to="/business/demand">Demand explorer</Link>
          <Link to="/business/crm">CRM opportunities</Link>
        </nav>
      </header>
      <main className="business-main">{children}</main>
      <PrototypeToolbar />
    </div>
  )
}
