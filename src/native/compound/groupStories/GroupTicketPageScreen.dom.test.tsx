import { cleanup } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, vi } from 'vitest'

const read = vi.hoisted(() => ({ page: {} as Record<string, unknown> }))

vi.mock('react-native', () => vi.importActual('react-native-web'))
vi.mock('nativewind', () => ({ useColorScheme: () => ({ colorScheme: 'light' }) }))
vi.mock('react-native-svg', () => ({
  default: 'svg',
  Circle: 'circle',
  Line: 'line',
  Path: 'path',
  Polygon: 'polygon',
  Polyline: 'polyline',
  Rect: 'rect',
}))
vi.mock('../../../headless', async (actual) => ({
  ...(await actual<typeof import('../../../headless')>()),
  useGroupTicketPage: () => read.page,
  useLaunchAgentPick: () => ({ pick: undefined, slot: undefined }),
}))
vi.mock('./GroupTicketPage', () => ({
  default: ({ runCard }: { runCard?: ReactNode }) => runCard ?? null,
}))
vi.mock('./GroupTicketsScreen', () => ({ openStartedReview: vi.fn() }))
vi.mock('./ColleagueReviewPasteBox', () => ({ default: () => null }))
vi.mock('./ReviewCloseControl', () => ({ ticketReviewClose: () => null }))
vi.mock('../chat/RunWorkingCard', () => ({ default: () => null }))
vi.mock('../process/RunOutsideWaitCard', () => ({ default: () => null }))
vi.mock('../chat/ColleagueReviewDecisionCard', () => ({
  RunPushApprovalCard: () => null,
  RunReviewDecisionCard: StandInDecisionCard,
}))

import { StandInDecisionCard, ticketReviewPresses } from '../../../testing/ticketReviewPresses'
import { GroupTicketPageScreen } from './GroupTicketPageScreen'

afterEach(cleanup)

describe('a ticket’s page while its review waits on the person', () => {
  ticketReviewPresses(GroupTicketPageScreen, (reviewRun) => {
    read.page = { reviewRun }
  })
})
