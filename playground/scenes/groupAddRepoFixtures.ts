import { runProposalView } from '../../src/headless/utils/runProposalView'
import type { RunProposalView } from '../../src/headless/utils/runProposalViewTypes'

/** What a chat names when it proposes adding a repo to a group run still going. */
export const GROUP_ADD_REPO_ARGS = {
  groupRunId: 'g-run-1',
  projectId: 'marketing-site',
  storyId: 'st-pricing',
  dependsOn: ['st-api'],
  joinGroup: true,
}

/** The card's states: a member repo, and one joining the group while the run waits at its sign-off. */
export const GROUP_ADD_REPO_STATES = {
  member: {
    groupRunTitle: 'Dark mode everywhere',
    leg: {
      projectId: 'web',
      projectTitle: 'web',
      storyId: 'st-web',
      title: 'Dark mode cards',
      needs: [],
    },
    joinsGroup: false,
    effect:
      'Add web to “Dark mode everywhere”, working on “Dark mode cards”. It starts straight away.',
  },
  joining: {
    groupRunTitle: 'Dark mode everywhere',
    leg: {
      projectId: 'marketing-site',
      projectTitle: 'marketing-site',
      storyId: 'st-pricing',
      title: 'Dark pricing card',
      needs: ['api'],
    },
    joinsGroup: true,
    addsPart: true,
    reopensSignOff: true,
    effect:
      'Add marketing-site to “Dark mode everywhere”, working on “Dark pricing card”. marketing-site joins the Product group first. Its story becomes a part of the group story. It starts once api is ready, and the sign-off waits for it too.',
  },
} as const

export type GroupAddRepoStateId = keyof typeof GROUP_ADD_REPO_STATES

/** The card's view for a state, as the chat's approval shows it. */
export function groupAddRepoView(id: GroupAddRepoStateId): RunProposalView {
  return runProposalView('addGroupRunLeg', GROUP_ADD_REPO_ARGS, undefined, {
    ...GROUP_ADD_REPO_STATES[id],
  })!
}
