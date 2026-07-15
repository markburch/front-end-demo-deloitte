export type Cabin = 'Economy' | 'Premium' | 'Upper Class'
export type JourneyType = 'one-way' | 'return'
export type AlertStatus =
  | 'Watching'
  | 'Match found'
  | 'Expired'
  | 'Cancelled'
  | 'Booked'
export type MatchType =
  | 'exact'
  | 'nearby-date'
  | 'nearby-airport'
  | 'alternative-cabin'
  | 'split-seat'
  | 'outbound-only'
export type NotificationChannel = 'email' | 'push'

export interface NotificationPreferences {
  email: boolean
  push: boolean
}

export interface Member {
  id: string
  firstName: string
  lastName: string
  email: string
  tier: 'Red' | 'Silver' | 'Gold'
  pointsBalance: number
  notificationPreferences: NotificationPreferences
  marketingConsent: boolean
  typicalPartySize: number
  preferredCabin: Cabin
  schoolHolidayTraveller: boolean
  repeatNonBooker: boolean
  priorBookingCount: number
  highIntent: boolean
}

export interface Airport {
  code: string
  city: string
  name: string
  country: string
  nearbyGroup?: string
}

export interface AlertFlexibility {
  dateWindowDays: number
  nearbyAirports: boolean
  alternativeCabin: boolean
  splitSeats: boolean
  outboundOnly: boolean
}

export interface AlertDraft {
  origin: string
  destination: string
  journeyType: JourneyType
  outboundStart: string
  outboundEnd: string
  returnStart?: string
  returnEnd?: string
  cabin: Cabin
  seats: number
  flexibility: AlertFlexibility
  notifications: NotificationPreferences
  marketingConsent: boolean
}

export interface RewardAlert extends AlertDraft {
  id: string
  memberId: string
  status: AlertStatus
  createdAt: string
  updatedAt: string
}

export interface InventoryEvent {
  id: string
  origin: string
  destination: string
  outboundDate: string
  returnDate?: string
  cabin: Cabin
  seatCount: number
  pointsPrice: number
  taxes: number
  availableAt: string
}

export interface AlertMatch {
  id: string
  alertId: string
  inventoryEventId: string
  type: MatchType
  rationale: string
  matchedSeats: number
  createdAt: string
}

export interface Notification {
  id: string
  memberId: string
  alertId: string
  matchId: string
  channels: NotificationChannel[]
  deliveryState: 'delivered' | 'read'
  deepLink: string
  createdAt: string
}

export interface BookingDraft {
  pointsSpent: number
  taxes: number
  fees: number
  ancillaryRevenue: number
}

export interface Booking extends BookingDraft {
  id: string
  alertId: string
  inventoryEventId: string
  partySize: number
  createdAt: string
}

export interface CrmOpportunity {
  id: string
  memberId: string
  trigger: string
  offerType: string
  eligible: boolean
  consentState: 'addressable' | 'excluded'
  projectedValue: number
}

export interface RewardWatchState {
  version: 1
  nextId: number
  today: string
  currentMemberId: string
  members: Member[]
  airports: Airport[]
  alerts: RewardAlert[]
  inventoryEvents: InventoryEvent[]
  matches: AlertMatch[]
  notifications: Notification[]
  bookings: Booking[]
}

export interface MatchResult {
  alert: RewardAlert
  inventoryEvent: InventoryEvent
  match: AlertMatch
  notification: Notification
}

export interface RewardWatchRepository {
  getSnapshot(): Promise<RewardWatchState>
  subscribe(listener: () => void): () => void
  createAlert(draft: AlertDraft): Promise<RewardAlert>
  updateAlert(id: string, draft: AlertDraft): Promise<RewardAlert>
  cancelAlert(id: string): Promise<RewardAlert>
  deleteAlert(id: string): Promise<void>
  simulateMatch(id: string, type: MatchType): Promise<MatchResult>
  completeBooking(
    notificationId: string,
    draft: BookingDraft,
  ): Promise<Booking>
  reset(): Promise<void>
}
