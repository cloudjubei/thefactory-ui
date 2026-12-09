import type { SupervisorDrawerState, SupervisorDrawerTab } from './supervisorDrawerTypes'

export const SUPERVISOR_DRAWER_CLOSED: Readonly<SupervisorDrawerState> = { open: false }

export const SUPERVISOR_DRAWER_COPY = {
  title: 'Supervisor',
  close: 'Close',
  openChat: 'Open its chat',
  off: 'Off',
  slots: (working: number, cap: number): string => `${working}/${cap}`,
  buttonLabel: (on: boolean, asks: number): string =>
    `Supervisor, ${on ? 'on' : 'off'}${asks > 0 ? `, ${asks === 1 ? '1 ask' : `${asks} asks`}` : ''}`,
  meterLabel: (working: number, cap: number): string => `${working} of ${cap} slots in use`,
  queueHint: 'Starts in this order, when a slot is free and nothing blocks it.',
  openRun: 'Open run',
  noAsks: 'Nothing waits for you.',
  noActions: 'Nothing yet.',
  tabs: 'Supervisor tabs',
} as const

export const SUPERVISOR_DRAWER_TAB_LABELS: Readonly<Record<SupervisorDrawerTab, string>> = {
  asks: 'Asks',
  queue: 'Queue',
  actions: 'What it did',
}

export const QUEUE_CHIP_COPY = {
  queued: (place: number): string => `Queue #${place}`,
  queuedTitle: (state: string): string => `${state} · open the queue`,
  add: '+ Queue',
  addTitle: 'Add to the queue',
} as const
