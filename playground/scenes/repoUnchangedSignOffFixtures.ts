import type { FakeRepoUnchangedState } from '../../src/fakeBackend/fixtures/repoUnchangedRun'

/** Each state, as the scene and the native view both list them. */
export const REPO_UNCHANGED_STATES: {
  state: FakeRepoUnchangedState
  title: string
  description: string
}[] = [
  {
    state: 'repo-free',
    title: 'Changes no repo · at sign-off',
    description:
      'A process declared as changing no repo (repoEffects: none) runs on no work branch. Its sign-off is Accept report — “Closes the run with this report.” — with no notice, no way of merging to choose, and no merge, branch or pull request words.',
  },
  {
    state: 'repo-free-approving',
    title: 'Changes no repo · Accept pressed',
    description:
      'The moment Accept report is pressed the run reads as done — before the host answers (it never does here). No Merging badge, no Merging section.',
  },
  {
    state: 'repo-free-approved',
    title: 'Changes no repo · done',
    description:
      'Once approved: Done, “Report accepted.”, and the sign-off record says Approved — no “Brought in by”, no merge panel.',
  },
  {
    state: 'committed-nothing',
    title: 'Committed nothing · at sign-off',
    description:
      'A run on a work branch that holds no commit of its own: “Nothing changed in the repo, so approving only marks the run done.” Accept report sends no way of merging.',
  },
  {
    state: 'committed-nothing-approving',
    title: 'Committed nothing · Accept pressed',
    description: 'Done at once, “Done — nothing changed in the repo.”, no Merging in between.',
  },
  {
    state: 'committed-nothing-approved',
    title: 'Committed nothing · done',
    description:
      'Approved with no way chosen: “Done — nothing changed in the repo.” No commit named, no “Brought in by”.',
  },
  {
    state: 'committed-nothing-old',
    title: 'Older run that committed nothing',
    description:
      'Recorded before runs said so: already on main since the commit its branch was cut from, approved by Merge. It now reads “Done — nothing changed in the repo.”, naming neither that unrelated commit nor Merge.',
  },
]
