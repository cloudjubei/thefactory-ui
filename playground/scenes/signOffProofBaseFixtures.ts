import type { SignOffBaseStandingSource } from 'thefactory-ui/headless'

const BRING_IN_DETAIL =
  'The base is brought in on the branch under review, the checks and the proof run again, and the work comes back to this sign-off. Nothing is merged.'

/** Proven on the base the branch holds now: the proof line, nothing flagged. */
export const PROOF_FRESH: SignOffBaseStandingSource = {
  baseStanding: { state: 'clean', baseRef: 'dev', baseSha: '9d5d716f1cf4', readAt: 1 },
  baseStandingView: {
    state: 'clean',
    badge: 'Up to date',
    text: 'Has everything on dev and merges cleanly.',
    proof: { sha: '9d5d716', text: 'Proven on 9d5d716' },
  },
}

/** A base that came in before the publish touched none of the work: the proof holds on it. */
export const PROOF_HELD: SignOffBaseStandingSource = {
  baseStanding: { state: 'clean', baseRef: 'dev', baseSha: '1a2b3c4d5e6f', readAt: 1 },
  baseStandingView: {
    state: 'clean',
    badge: 'Up to date',
    text: 'Has everything on dev and merges cleanly.',
    proof: { sha: '9d5d716', text: 'Proven on 9d5d716, holds on 1a2b3c4' },
  },
}

/** The base moved on since the proof ran: flagged, with bringing it in offered. */
export const PROOF_STALE: SignOffBaseStandingSource = {
  baseStanding: {
    state: 'behind',
    baseRef: 'dev',
    baseSha: '1a2b3c4d5e6f',
    behindBy: 3,
    readAt: 1,
  },
  baseStandingView: {
    state: 'behind',
    badge: '3 behind dev',
    text: 'dev has 3 new commits this branch does not; they come in without conflicts.',
    resolve: { label: 'Bring the base in', detail: BRING_IN_DETAIL },
    proof: {
      sha: 'b06eaad',
      text: 'Proven on b06eaad',
      stale: 'Proof older than dev: dev is at 1a2b3c4 now.',
    },
  },
}

/** Published onto a newer base than the proof ran on: flagged, nothing to bring in. */
export const PROOF_STALE_PUBLISHED: SignOffBaseStandingSource = {
  baseStanding: { state: 'clean', baseRef: 'dev', baseSha: '9d5d716f1cf4', readAt: 1 },
  baseStandingView: {
    state: 'clean',
    badge: 'Up to date',
    text: 'Has everything on dev and merges cleanly.',
    proof: {
      sha: 'b06eaad',
      text: 'Proven on b06eaad',
      stale: 'Proof older than dev: dev is at 9d5d716 now.',
    },
  },
}

/** Each state of the scene, by its id. */
export const PROOF_BASE_STATES: Record<string, SignOffBaseStandingSource> = {
  fresh: PROOF_FRESH,
  held: PROOF_HELD,
  stale: PROOF_STALE,
  'stale-published': PROOF_STALE_PUBLISHED,
}
