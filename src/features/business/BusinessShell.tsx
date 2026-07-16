import { CarrierLogoComponent } from '@vaad1st/component.atom.carrier-logo'
import { Link } from '@tanstack/react-router'
import type { PropsWithChildren } from 'react'

import { PrototypeToolbar } from '../../components/PrototypeToolbar'
import '../../styles/business.scss'

export function BusinessShell({ children }: PropsWithChildren) {
  return (
    <div className="business-shell">
      <header className="business-header">
        <div className="business-header__utility">
          <Link className="business-brand" to="/business" aria-label="Virgin Atlantic Red Seat Alert intelligence home">
            <CarrierLogoComponent
              aria-hidden="true"
              className="business-brand__logo"
              code="VS"
              optimised
              testId="business-carrier-logo"
            />
            <span className="business-brand__copy">
              <strong className="business-brand__title">Red Seat Alert intelligence</strong>
              <small className="business-brand__subtitle">Commercial decision workspace</small>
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
