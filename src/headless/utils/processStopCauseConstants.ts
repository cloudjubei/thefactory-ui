import type { ProcessStatusTone } from './processView'

/** The stop-cause card's words. */
export const PROCESS_STOP_CAUSE_COPY = {
  heading: (project: string) => `Caused in ${project}`,
  fixLabel: 'Fix it here',
  fixDetail: (project: string) =>
    `Work it now in a ${project} chat. Every change asks you; its sign-off merges it.`,
  askLabel: (project: string) => `Ask ${project}`,
  askDetail: (project: string) => `Send ${project} a request; it works it its own way.`,
  footnote: 'Either way the run waits and goes on by itself once it is delivered.',
  waiting: (project: string) => `Waiting on ${project}`,
  waitingDetail: 'Goes on by itself once the request is delivered.',
  delivered: 'Delivered — carrying on',
  deliveredDetail: (project: string) =>
    `${project} delivered it. The run goes on in a few minutes.`,
  openChat: (project: string) => `Open ${project} chat`,
  failed: 'That move could not be taken.',
} as const

/** The request's chip while the move is on its way. */
export const PROCESS_STOP_CAUSE_SENDING: { label: string; tone: ProcessStatusTone } = {
  label: 'Sending',
  tone: 'queued',
}
