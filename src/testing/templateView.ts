import {
  computeBadgeCounts,
  type BadgeCounts,
  type UseBadgeCountsCoreInput,
} from '../headless/hooks/useBadgeCountsCore'
import type { ProjectView } from '../headless/utils/projectViewTypes'

/** A made-up template project, its developer's tabs picked. */
export const FAKE_TEMPLATE_PROJECT = {
  id: 'recipe-box',
  title: 'Recipe box',
  metadata: {
    hasApp: true,
    appDir: 'app',
    isTemplate: true,
    templateTabs: ['app', 'files', 'chat', 'settings'],
  },
}

const QUIET = { running: 0, waiting: 0, failed: 0, unread: 0 }

/** What the template's runs are doing, as its badges are counted from. */
export const FAKE_TEMPLATE_MOMENTS = {
  quiet: { processes: QUIET },
  working: { processes: { ...QUIET, running: 1 } },
  'needs-you': { processes: { ...QUIET, waiting: 1 } },
  failed: { processes: { ...QUIET, failed: 1 } },
  finished: { processes: QUIET, finishedRuns: 1 },
} satisfies Record<string, Partial<UseBadgeCountsCoreInput>>

export type FakeTemplateMoment = keyof typeof FAKE_TEMPLATE_MOMENTS

/** The template's badge counts at a moment, in the view it is shown in. */
export function fakeTemplateCounts(moment: FakeTemplateMoment, view: ProjectView): BadgeCounts {
  return computeBadgeCounts({
    chats: [],
    git: { uncommittedFileCount: 3, incomingCommitCount: 0 },
    ...FAKE_TEMPLATE_MOMENTS[moment],
    view,
  })
}
