import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type PropsWithChildren,
} from 'react'

import type {
  AlertDraft,
  Booking,
  BookingDraft,
  MatchResult,
  MatchType,
  RewardAlert,
  RewardWatchRepository,
  RewardWatchState,
} from '../domain/types'

export type PendingAction =
  | 'reset'
  | 'create'
  | 'update'
  | 'cancel'
  | 'delete'
  | 'simulate'
  | 'book'

interface RewardWatchActions {
  reset(): Promise<void>
  createAlert(draft: AlertDraft): Promise<RewardAlert>
  updateAlert(id: string, draft: AlertDraft): Promise<RewardAlert>
  cancelAlert(id: string): Promise<RewardAlert>
  deleteAlert(id: string): Promise<void>
  simulateMatch(id: string, type: MatchType): Promise<MatchResult>
  completeBooking(notificationId: string, draft: BookingDraft): Promise<Booking>
}

interface RewardWatchContextValue {
  state: RewardWatchState | null
  isLoading: boolean
  error: Error | null
  pendingAction: PendingAction | null
  actions: RewardWatchActions
  refresh(): Promise<void>
}

interface StoreSnapshot {
  state: RewardWatchState | null
  isLoading: boolean
  error: Error | null
}

const RewardWatchContext = createContext<RewardWatchContextValue | null>(null)

export interface RewardWatchProviderProps extends PropsWithChildren {
  repository: RewardWatchRepository
}

export function RewardWatchProvider({
  repository,
  children,
}: RewardWatchProviderProps) {
  const store = useMemo(() => createRepositoryStore(repository), [repository])
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot)
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null)

  useEffect(() => store.start(), [store])

  async function runAction<T>(name: PendingAction, command: () => Promise<T>) {
    setPendingAction(name)
    try {
      const result = await command()
      await store.refresh()
      return result
    } finally {
      setPendingAction(null)
    }
  }

  const actions = useMemo<RewardWatchActions>(
    () => ({
      reset: () => runAction('reset', () => repository.reset()),
      createAlert: (draft) => runAction('create', () => repository.createAlert(draft)),
      updateAlert: (id, draft) =>
        runAction('update', () => repository.updateAlert(id, draft)),
      cancelAlert: (id) => runAction('cancel', () => repository.cancelAlert(id)),
      deleteAlert: (id) => runAction('delete', () => repository.deleteAlert(id)),
      simulateMatch: (id, type) =>
        runAction('simulate', () => repository.simulateMatch(id, type)),
      completeBooking: (notificationId, draft) =>
        runAction('book', () => repository.completeBooking(notificationId, draft)),
    }),
    [repository, store],
  )

  const value: RewardWatchContextValue = {
    ...snapshot,
    pendingAction,
    actions,
    refresh: store.refresh,
  }

  return <RewardWatchContext.Provider value={value}>{children}</RewardWatchContext.Provider>
}

export function useRewardWatch() {
  const value = useContext(RewardWatchContext)
  if (!value) throw new Error('useRewardWatch must be used within RewardWatchProvider')
  return value
}

function createRepositoryStore(repository: RewardWatchRepository) {
  let snapshot: StoreSnapshot = { state: null, isLoading: true, error: null }
  const listeners = new Set<() => void>()

  function emit(next: StoreSnapshot) {
    snapshot = next
    listeners.forEach((listener) => listener())
  }

  async function refresh() {
    try {
      const state = await repository.getSnapshot()
      emit({ state, isLoading: false, error: null })
    } catch (error) {
      emit({ state: snapshot.state, isLoading: false, error: toError(error) })
    }
  }

  return {
    getSnapshot: () => snapshot,
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    start() {
      const unsubscribe = repository.subscribe(() => void refresh())
      void refresh()
      return unsubscribe
    },
    refresh,
  }
}

function toError(value: unknown) {
  return value instanceof Error ? value : new Error('Unable to load reward seat alerts')
}
