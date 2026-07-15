import {
  ButtonColour,
  ButtonComponent,
  ButtonPriority,
  ButtonSize,
} from '@vaad1st/component.atom.button'
import '@vaad1st/component.atom.button/dist/index.css'
import { AlertComponent, AlertStatus } from '@vaad1st/component.molecule.alert'
import { useState } from 'react'

import { AppLoader } from '../../components/AppLoader'
import { getMatchScenarios } from '../../domain/matching'
import type { Airport, MatchResult, RewardAlert } from '../../domain/types'
import { useRewardWatch } from '../../repository/RewardWatchContext'

interface MatchSimulatorProps {
  alert: RewardAlert
  airports: Airport[]
  onMatched(result: MatchResult): void
}

export function MatchSimulator({ alert, airports, onMatched }: MatchSimulatorProps) {
  const { pendingAction, actions } = useRewardWatch()
  const [error, setError] = useState<string | null>(null)
  const scenarios = getMatchScenarios(alert, airports)
  const isSimulating = pendingAction === 'simulate'

  async function simulate(type: MatchResult['match']['type']) {
    setError(null)
    try {
      onMatched(await actions.simulateMatch(alert.id, type))
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Please try the simulation again.')
    }
  }

  return (
    <section className="match-simulator" aria-labelledby="match-simulator-heading">
      <div className="match-simulator__heading">
        <div>
          <p className="page-eyebrow">Prototype tool</p>
          <h2 id="match-simulator-heading">Simulate reward availability</h2>
        </div>
        <span>Smart matching</span>
      </div>
      <p className="match-simulator__intro">
        Choose the kind of inventory signal to demonstrate. Options only become available when
        they match this alert’s saved preferences.
      </p>
      {error ? (
        <AlertComponent status={AlertStatus.Error} title="We couldn’t create this match">
          {error}
        </AlertComponent>
      ) : null}
      <ul className="scenario-list">
        {scenarios.map((scenario) => (
          <li key={scenario.type} className={scenario.eligible ? '' : 'scenario-list__item--disabled'}>
            <div>
              <strong>{scenario.label}</strong>
              <p>{scenario.rationale}</p>
            </div>
            <ButtonComponent
              text={`Simulate ${scenario.label.toLowerCase()}`}
              priority={ButtonPriority.Secondary}
              colour={ButtonColour.Brand}
              size={ButtonSize.XSmall}
              disabled={!scenario.eligible || isSimulating}
              onClick={() => void simulate(scenario.type)}
            />
          </li>
        ))}
      </ul>
      {isSimulating ? (
        <AppLoader label="Creating reward seat match" testId="tailfin-loader-match-simulation" />
      ) : null}
    </section>
  )
}
