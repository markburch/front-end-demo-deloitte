import { format, parseISO } from 'date-fns'

import type { InventoryEvent } from '../../domain/types'

interface BookingSummaryProps {
  inventory: InventoryEvent
  fees: number
  ancillaryRevenue: number
}

export function BookingSummary({
  inventory,
  fees,
  ancillaryRevenue,
}: BookingSummaryProps) {
  return (
    <section className="booking-summary" aria-labelledby="booking-summary-heading">
      <div className="booking-summary__route">
        <p>Virgin Atlantic reward flight</p>
        <h2 id="booking-summary-heading">{inventory.origin} to {inventory.destination}</h2>
        <span>{inventory.cabin} · {inventory.seatCount} seat{inventory.seatCount === 1 ? '' : 's'}</span>
      </div>
      <dl className="booking-summary__details">
        <div><dt>Outbound</dt><dd>{format(parseISO(inventory.outboundDate), 'EEE d MMM yyyy')}</dd></div>
        {inventory.returnDate ? (
          <div><dt>Return</dt><dd>{format(parseISO(inventory.returnDate), 'EEE d MMM yyyy')}</dd></div>
        ) : null}
      </dl>
      <dl className="booking-summary__price">
        <div><dt>Flying Club points</dt><dd>{inventory.pointsPrice.toLocaleString('en-GB')}</dd></div>
        <div><dt>Taxes</dt><dd>£{inventory.taxes}</dd></div>
        <div><dt>Booking fee</dt><dd>£{fees}</dd></div>
        {ancillaryRevenue > 0 ? (
          <div><dt>Selected extras</dt><dd>£{ancillaryRevenue}</dd></div>
        ) : null}
        <div className="booking-summary__total"><dt>Cash total</dt><dd>£{inventory.taxes + fees + ancillaryRevenue}</dd></div>
      </dl>
    </section>
  )
}
