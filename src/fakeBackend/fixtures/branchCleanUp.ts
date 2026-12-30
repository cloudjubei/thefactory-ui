import type { BranchCleanUp } from '../../headless/api/generated/types.gen'

export const FAKE_CLEAN_UP_BASE = 'dev'

/** The person's own merged branches each project's first clean-up lists. */
export const FAKE_CLEAN_UP_REMOVE: BranchCleanUp['remove'] = [
  {
    branch: 'feature/101-wish-list',
    tip: '3f1c0a9b7d2e4c6f8a0b1c2d3e4f5a6b7c8d9e0f',
    local: true,
    remote: 'origin',
  },
  {
    branch: 'feature/102-price-filter',
    tip: '8b2d4f6a0c1e3a5b7d9f1a2b3c4d5e6f7a8b9c0d',
    local: false,
    remote: 'origin',
  },
]

/** The branches each project's clean-up keeps, with why. */
export const FAKE_CLEAN_UP_KEEP: BranchCleanUp['keep'] = [
  {
    branch: 'feature/103-gift-cards',
    reason: 'It has an open pull request: https://example.com/shop/pull/12',
  },
  { branch: 'feature/104-sign-in', reason: 'It has commits by someone else.' },
  { branch: 'feature/105-offline-basket', reason: 'It changed in the last hour.' },
  {
    branch: 'feature/106-size-guide',
    reason: 'Can’t tell whether it was merged or is new.',
  },
  { branch: 'feature/107-reviews', reason: 'Its work was taken back out of dev.' },
]

/** Why the fake refuses or keeps, as the real backend says it. */
export const FAKE_CLEAN_UP_TEXT = {
  off: 'Deleting merged branches is off for this project.',
  moved: 'It moved since you saw it.',
  notPushed: 'It is not a pushed branch any more.',
} as const
