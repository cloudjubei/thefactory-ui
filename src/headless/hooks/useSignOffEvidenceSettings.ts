import { useCallback, useMemo, useRef, useState } from 'react'
import type { SignOffEvidenceSettings } from 'thefactory-tools/types'
import { saveGroupSignOffEvidence } from '../api/signOffEvidenceApi'
import { extractErrorMessage } from '../api/errorMessage'
import { updateProject } from '../api/generated'
import { useProjects } from '../contexts/ProjectsContext'
import { useProjectsGroups } from '../contexts/ProjectsGroupsContext'
import {
  readSignOffEvidenceSettings,
  signOffEvidenceSettingsView,
  withSignOffEvidenceChange,
  withSignOffEvidenceSettings,
} from '../utils/signOffEvidenceSettings'
import { SIGN_OFF_EVIDENCE_SETTINGS_COPY } from '../utils/signOffEvidenceSettingsConstants'
import type {
  SignOffEvidenceOwner,
  SignOffEvidenceSettingsView,
} from '../utils/signOffEvidenceSettingsTypes'

export type UseSignOffEvidenceSettings = {
  /** What Settings shows; undefined until the owner is read. */
  view: SignOffEvidenceSettingsView | undefined
  /** Change some fields: shown at once, put back with why when refused. */
  change: (change: SignOffEvidenceSettings) => void
  /** The folder as typed, kept until it is saved. */
  typeFolder: (folder: string) => void
  /** Save the folder as typed, when it can be kept. */
  saveFolder: () => void
  error: string | null
}

/** A project's or a group's sign-off evidence setting, read and saved through the backend. */
export function useSignOffEvidenceSettings(
  owner: SignOffEvidenceOwner,
): UseSignOffEvidenceSettings {
  const { groups, refresh: refreshGroups } = useProjectsGroups()
  const { projects, refresh: refreshProjects } = useProjects()
  const project =
    owner.kind === 'project' ? projects.find((p) => p.id === owner.projectId) : undefined
  const group = owner.kind === 'group' ? groups.find((g) => g.id === owner.groupId) : undefined
  const mainGroup = project ? groups.find((g) => g.id === project.mainGroupId) : undefined
  const metadata = project?.metadata as Record<string, unknown> | undefined
  const stored = project
    ? readSignOffEvidenceSettings(metadata)
    : readSignOffEvidenceSettings(group)
  const [pending, setPending] = useState<SignOffEvidenceSettings | undefined>()
  const saved = pending ?? stored
  const [folderDraft, setFolderDraft] = useState<string | undefined>()
  const [error, setError] = useState<string | null>(null)
  const writing = useRef<Promise<void>>(Promise.resolve())

  const loaded = project !== undefined || group !== undefined
  const view = useMemo(
    () =>
      loaded
        ? signOffEvidenceSettingsView({
            owner,
            saved,
            ...(folderDraft !== undefined ? { folderDraft } : {}),
            ...(mainGroup
              ? {
                  mainGroup: {
                    title: mainGroup.title,
                    type: mainGroup.type,
                    ...(readSignOffEvidenceSettings(mainGroup)
                      ? { signOffEvidence: readSignOffEvidenceSettings(mainGroup) }
                      : {}),
                  },
                }
              : {}),
          })
        : undefined,
    [loaded, owner, saved, folderDraft, mainGroup],
  )

  const change = useCallback(
    (fields: SignOffEvidenceSettings) => {
      const next = withSignOffEvidenceChange(saved, fields)
      setPending(next)
      setError(null)
      const write = async () => {
        if (owner.kind === 'group') {
          await saveGroupSignOffEvidence(owner.groupId, Object.keys(next).length > 0 ? next : null)
          await refreshGroups()
        } else {
          await updateProject({
            path: { id: owner.projectId },
            body: { metadata: withSignOffEvidenceSettings(metadata, next) },
            throwOnError: true,
          })
          await refreshProjects()
        }
      }
      writing.current = writing.current
        .then(write)
        .catch((err: unknown) => {
          setError(extractErrorMessage(err, SIGN_OFF_EVIDENCE_SETTINGS_COPY.saveFailed))
        })
        .finally(() => setPending(undefined))
    },
    [saved, owner, metadata, refreshGroups, refreshProjects],
  )

  const saveFolder = useCallback(() => {
    if (folderDraft === undefined || !view || view.folderProblem) return
    setFolderDraft(undefined)
    if (view.folderDirty) change({ folder: folderDraft.trim() })
  }, [folderDraft, view, change])

  return { view, change, typeFolder: setFolderDraft, saveFolder, error }
}
