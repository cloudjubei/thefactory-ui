import type { ChatRecordingRef } from 'thefactory-tools/types'
import type { AppNote, ProjectsContextValue } from 'thefactory-ui/headless'
import type { GetProjectResponse } from '../../src/headless/api/generated'
import { REPORT_NOTES, REPORT_PROJECTS, REPORT_SOURCE } from './reportIssueFixtures'

/** The clip the Assistant chat keeps, as the report's upload named it. */
export const RECORDING_CLIP =
  '.factory/attachments/assistant-7f3a/recording-2026-12-09T14-12-00-000Z.webm'

/** A recording of Overseer's Home screen about TheFactory UI: the video alone ticked in. */
export const RECORDING: ChatRecordingRef = {
  clip: RECORDING_CLIP,
  bundle: `${RECORDING_CLIP}.recording`,
  streams: ['video', 'console', 'network', 'errors', 'dom', 'diagnostics'],
  ticked: ['video'],
  source: { ...REPORT_SOURCE, projectId: 'thefactory-ui' },
}

/** The same recording with the network ticked in too. */
export const RECORDING_WITH_NETWORK: ChatRecordingRef = {
  ...RECORDING,
  ticked: ['video', 'network'],
}

/** The same recording about no project (Overseer itself). */
export const RECORDING_NO_PROJECT: ChatRecordingRef = {
  ...RECORDING,
  source: { ...REPORT_SOURCE },
}

const moment = (id: string, timeSec: number, comment: string): AppNote => ({
  id,
  projectId: 'thefactory-ui',
  comment,
  targets: [{ kind: 'moment', timeSec }],
  source: { kind: 'attachment', file: RECORDING_CLIP, media: 'video', title: 'recording.webm' },
  author: 'person',
  kind: 'mark',
})

/** The two moments marked while recording, as notes on the clip. */
export const RECORDING_MOMENTS: AppNote[] = [
  moment('mark-1', 4, 'Pressed Run sign-off'),
  moment('mark-2', 13, ''),
]

/** The report's notes on Overseer itself, about TheFactory UI. */
export const RECORDING_NOTES: AppNote[] = REPORT_NOTES

/** The message the person wrote in the review. */
export const RECORDING_TEXT = 'Features vanish after sign-off'

/** The refusal a send of a recording not kept in this chat comes back with. */
export const RECORDING_REFUSAL = `The recording ${RECORDING.bundle} is not kept in this chat.`

/** The projects the composer's Project control offers. */
export const RECORDING_PROJECTS: ProjectsContextValue = {
  isLoaded: true,
  loadError: null,
  projects: REPORT_PROJECTS as GetProjectResponse[],
  allProjects: REPORT_PROJECTS as GetProjectResponse[],
  activeProjectId: 'thefactory-ui',
  activeProject: REPORT_PROJECTS[0] as GetProjectResponse,
  setActiveProjectId: () => undefined,
  refresh: async () => undefined,
  projectRenames: [],
  isRenamesLoaded: true,
  subscribeProjectRenamed: () => () => undefined,
}
