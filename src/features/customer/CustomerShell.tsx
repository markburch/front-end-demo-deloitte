import { ContainerComponent } from '@vaad1st/component.layout.container'
import '@vaad1st/component.layout.container/dist/index.css'
import type { PropsWithChildren } from 'react'

import { PrototypeToolbar } from '../../components/PrototypeToolbar'
import { useRewardWatch } from '../../repository/RewardWatchContext'
import '../../styles/customer.scss'

export function CustomerShell({ children }: PropsWithChildren) {
  const { state } = useRewardWatch()
  const member = state?.members.find(({ id }) => id === state.currentMemberId)

  return (
    <div className="customer-app">
      <header className="global-header">
        <a className="global-header__brand" href="/" aria-label="Virgin Atlantic home">
          <span>Virgin</span> Atlantic
        </a>
        <div className="global-header__tools">
          <span>Help</span>
          <strong>{member ? `${member.pointsBalance.toLocaleString()} points` : 'Flying Club'}</strong>
        </div>
      </header>

      <section className="flying-club-hero">
        <ContainerComponent className="flying-club-hero__inner">
          <p>Flying Club</p>
          <h1>Reward Seat Watch</h1>
          <p>Welcome back{member ? `, ${member.firstName}` : ''}. We’ll keep watch while you plan what’s next.</p>
        </ContainerComponent>
      </section>

      <ContainerComponent className="customer-layout">
        <nav className="account-nav" aria-label="Flying Club account">
          <p className="account-nav__member">My Flying Club</p>
          <div className="account-nav__links">
            <a href="#account-summary">Account summary</a>
            <a href="#activity">Points activity</a>
            <a href="/" aria-current="page">Reward Seat Watch</a>
            <a href="#preferences">Preferences</a>
          </div>
        </nav>
        <main className="customer-main">{children}</main>
      </ContainerComponent>

      <PrototypeToolbar />
    </div>
  )
}
