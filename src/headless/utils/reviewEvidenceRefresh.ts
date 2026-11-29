import { REVIEW_EVIDENCE_UPDATED_EVENT } from './reviewEvidenceRefreshConstants'
import { isRunStateUpdate, isRunUpdateForProject } from './runUpdateRefresh'

type RefreshSocket = {
  on: <T = unknown>(event: string, handler: (data: T) => void) => () => void
  onReconnect: (handler: () => void) => () => void
}

/** Whether a `reviewEvidence:updated` concerns this project. One that names no project is treated as a change. */
function isEvidenceUpdateForProject(data: unknown, projectId: string): boolean {
  const named = (data as { projectId?: unknown } | undefined)?.projectId
  return typeof named !== 'string' || named === projectId
}

/**
 * Keep a project's evidence listing current: re-read it when the backend says
 * the project's evidence changed — whoever filed it, in whatever run — and on
 * a state change of the project's runs, which can mark a filing replaced by a
 * retry. Chat messages are not a reason: re-reading on each one re-listed the
 * store several times a second while agents talked. Returns the disconnect.
 */
export function connectReviewEvidenceRefresh(
  ws: RefreshSocket,
  projectId: string,
  refresh: () => void,
): () => void {
  const offEvidence = ws.on(REVIEW_EVIDENCE_UPDATED_EVENT, (data: unknown) => {
    if (isEvidenceUpdateForProject(data, projectId)) refresh()
  })
  const offRun = ws.on('cli:run-update', (data: unknown) => {
    if (isRunStateUpdate(data) && isRunUpdateForProject(data, projectId)) refresh()
  })
  const offReconnect = ws.onReconnect(refresh)
  return () => {
    offEvidence()
    offRun()
    offReconnect()
  }
}
