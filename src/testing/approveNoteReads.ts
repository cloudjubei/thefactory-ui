import { vi } from 'vitest'

import type * as Headless from '../headless'
import type { StorySignoffProcessRun } from '../headless'

/** The headless layer with the reads of both sign-offs answered: a story that changed one branch. */
export function approveNoteReads(actual: typeof Headless): typeof Headless {
  const answers: Record<string, unknown> = {
    useProcessIntegrationOptions: { options: {}, error: null },
    useReviewEvidence: { refs: [], tiles: [], loading: false, error: null, reload: vi.fn() },
    useStorySignoff: {
      signoff: actual.buildStorySignoff({
        features: [{ id: 'f1', title: 'Print both sides' }],
        storyRunId: 'r1',
        processRuns: [
          { id: 'r1', ledger: [] },
          { id: 'r2', featureId: 'f1', parentRunId: 'r1', ledger: [] },
        ] as unknown as StorySignoffProcessRun[],
        cliRuns: [],
        evidence: [],
      }),
      status: 'ready',
      sources: [],
      error: null,
    },
    useProjectChecks: { scan: undefined },
    useRunWalkthrough: {},
    useRunChatDraft: undefined,
    useProcessRun: { run: undefined },
    useStories: { resolveDependency: () => ({}) },
    useProjects: { allProjects: [], projects: [] },
    useSignOffFiles: { add: vi.fn(), adding: null, error: null, added: [] },
    useTicketUpdate: {},
    useProcessTryBuild: {},
    useTicketPost: {},
    useRunThroughIssueReview: { filed: [] },
    useProcessRunChanges: { changes: undefined, loading: false, error: null },
  }
  const hooks = Object.entries(answers).map(([name, answer]) => [name, () => answer])
  return { ...actual, ...Object.fromEntries(hooks) }
}
