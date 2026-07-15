import { format, parseISO } from 'date-fns'

import type { BookingSearch } from '../../domain/bookingSearch'

interface BookingSummaryProps {
  search: BookingSearch
  pointsPrice: number
  taxes: number
  fees: number
  ancillaryRevenue: number
}

export function BookingSummary({
  search,
  pointsPrice,
  taxes,
  fees,
  ancillaryRevenue,
}: BookingSummaryProps) {
  return (
    <section className="booking-summary" aria-labelledby="booking-summary-heading">
      <div className="booking-summary__route">
        <p>Virgin Atlantic reward flight</p>
        <h2 id="booking-summary-heading">{search.origin} to {search.destination}</h2>
        <span>{search.cabin} · {search.seats} seat{search.seats === 1 ? '' : 's'}</span>
      </div>
      <dl className="booking-summary__details">
        <div><dt>Outbound</dt><dd>{format(parseISO(search.outbound), 'EEE d MMM yyyy')}</dd></div>
        {search.return ? (
          <div><dt>Return</dt><dd>{format(parseISO(search.return), 'EEE d MMM yyyy')}</dd></div>
        ) : null}
      </dl>
      <dl className="booking-summary__price">
        <div><dt>Flying Club points</dt><dd>{pointsPrice.toLocaleString('en-GB')}</dd></div>
        <div><dt>Taxes</dt><dd>£{taxes}</dd></div>
        <div><dt>Booking fee</dt><dd>£{fees}</dd></div>
        {ancillaryRevenue > 0 ? (
          <div><dt>Selected extras</dt><dd>£{ancillaryRevenue}</dd></div>
        ) : null}
        <div className="booking-summary__total"><dt>Cash total</dt><dd>£{taxes + fees + ancillaryRevenue}</dd></div>
      </dl>
    </section>
  )
}
