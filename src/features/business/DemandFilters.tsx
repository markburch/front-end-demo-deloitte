import {
  ButtonColour,
  ButtonComponent,
  ButtonPriority,
  ButtonSize,
} from '@vaad1st/component.atom.button'
import { SelectFieldComponent } from '@vaad1st/component.atom.select-field'
import '@vaad1st/component.atom.select-field/dist/index.css'

import type { DemandFilters as DemandFilterValues, DemandRow } from '../../domain/selectors'
import type { Cabin } from '../../domain/types'

interface DemandFiltersProps {
  rows: DemandRow[]
  filters: DemandFilterValues
  onChange(filters: DemandFilterValues): void
  onReset(): void
}

export function DemandFilters({ rows, filters, onChange, onReset }: DemandFiltersProps) {
  const routes = unique(rows.map(({ route }) => route))
  const cabins = unique(rows.map(({ cabin }) => cabin)) as Cabin[]
  const months = unique(rows.map(({ month }) => month)).sort()

  return (
    <section className="demand-filters" aria-label="Demand filters">
      <div className="demand-filters__heading">
        <div>
          <span>Refine signal</span>
          <strong>Filter active demand</strong>
        </div>
        <ButtonComponent
          text="Reset filters"
          priority={ButtonPriority.Link}
          colour={ButtonColour.Brand}
          size={ButtonSize.Small}
          onClick={onReset}
        />
      </div>
      <div className="demand-filters__fields">
        <SelectFieldComponent
          id="demand-route"
          label="Route"
          placeholder="All routes"
          options={routes.map((route) => ({ name: route, value: route }))}
          value={filters.route ?? ''}
          onChange={(event) => onChange({ ...filters, route: event.target.value || undefined })}
        />
        <SelectFieldComponent
          id="demand-cabin"
          label="Cabin"
          placeholder="All cabins"
          options={cabins.map((cabin) => ({ name: cabin, value: cabin }))}
          value={filters.cabin ?? ''}
          onChange={(event) =>
            onChange({ ...filters, cabin: (event.target.value || undefined) as Cabin | undefined })
          }
        />
        <SelectFieldComponent
          id="demand-month"
          label="Travel month"
          placeholder="All months"
          options={months.map((month) => ({ name: month, value: month }))}
          value={filters.month ?? ''}
          onChange={(event) => onChange({ ...filters, month: event.target.value || undefined })}
        />
      </div>
    </section>
  )
}

function unique<T>(values: T[]): T[] {
  return [...new Set(values)]
}
