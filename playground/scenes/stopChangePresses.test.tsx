// @vitest-environment jsdom
import { cleanup } from '@testing-library/react'
import { afterEach, describe, vi } from 'vitest'

vi.mock('../../src/web/compound/files/ReferenceTextarea', () => ({
  default: ({
    value,
    onChange,
    ariaLabel,
  }: {
    value: string
    onChange: (text: string) => void
    ariaLabel?: string
  }) => (
    <textarea aria-label={ariaLabel} value={value} onChange={(e) => onChange(e.target.value)} />
  ),
}))
vi.mock('thefactory-tools/utils', async (actual) =>
  (await import('../../src/testing/offeredChoices')).offeredChoices(
    await actual<typeof import('thefactory-tools/utils')>(),
  ),
)

import ColleagueReviewDecisionCard from '../../src/web/compound/chat/ColleagueReviewDecisionCard'
import GroupPlanActions from '../../src/web/compound/process/GroupPlanActions'
import GroupPlanGate from '../../src/web/compound/process/GroupPlanGate'
import GroupPlanGatePanel from '../../src/web/compound/process/GroupPlanGatePanel'
import PlanGateDecisions from '../../src/web/compound/process/PlanGateDecisions'
import { ParkBlock } from '../../src/web/compound/process/ProcessPipeline'
import UnsentStopWords from '../../src/web/compound/process/UnsentStopWords'
import { stopChangePresses } from '../testing/stopChangePresses'

vi.stubGlobal(
  'ResizeObserver',
  class {
    observe() {}
    disconnect() {}
    unobserve() {}
  },
)
afterEach(cleanup)

describe('a stop that changes under what is open', () => {
  stopChangePresses({
    ParkBlock,
    UnsentStopWords,
    PlanGateDecisions,
    GroupPlanActions,
    GroupPlanGate,
    GroupPlanGatePanel,
    ColleagueReviewDecisionCard,
  })
})
