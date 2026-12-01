import {
  GROUP_FILES_ENTRIES_SHOWN,
  GROUP_MEMBER_TAB_TEXT as TEXT,
} from './groupMemberTabsConstants'
import type {
  GroupFilesRead,
  GroupGitRead,
  GroupKnowledgeRead,
  GroupMemberTabRow,
} from './groupMemberTabsTypes'

type TitleOf = (projectId: string) => string

function failedRow(projectId: string, titleOf: TitleOf, detail: string): GroupMemberTabRow {
  return { projectId, title: titleOf(projectId), detail, tone: 'muted' }
}

/** A group's Files tab: each member with the first entries at the top of its checkout. */
export function groupFilesRows(
  members: readonly GroupFilesRead[],
  titleOf: TitleOf,
): GroupMemberTabRow[] {
  return members.map(({ projectId, result, error }) => {
    if (error !== undefined) return failedRow(projectId, titleOf, error)
    const entries = result ?? []
    if (entries.length === 0) return failedRow(projectId, titleOf, TEXT.filesEmpty)
    const shown = entries.slice(0, GROUP_FILES_ENTRIES_SHOWN).join(', ')
    const more = entries.length - GROUP_FILES_ENTRIES_SHOWN
    return {
      projectId,
      title: titleOf(projectId),
      detail: more > 0 ? `${shown} ${TEXT.filesMore(more)}` : shown,
      tone: 'neutral',
    }
  })
}

/** A group's Git tab: each member with the branch it is on and how many files it has changed. */
export function groupGitRows(
  members: readonly GroupGitRead[],
  titleOf: TitleOf,
): GroupMemberTabRow[] {
  return members.map(({ projectId, result, error }) => {
    if (error !== undefined) return failedRow(projectId, titleOf, error)
    if (!result?.ok) return failedRow(projectId, titleOf, result?.error || TEXT.gitFailed)
    const status = result.status
    const changed = new Set([
      ...(status?.staged ?? []),
      ...(status?.unstaged ?? []),
      ...(status?.untracked ?? []),
    ]).size
    const changes = changed > 0 ? TEXT.gitChanges(changed) : TEXT.gitClean
    return {
      projectId,
      title: titleOf(projectId),
      ...(result.branch ? { branch: result.branch } : {}),
      detail: status?.merging ? `${TEXT.gitMerging} · ${changes}` : changes,
      tone: changed > 0 || status?.merging ? 'attention' : 'neutral',
    }
  })
}

/** A group's Knowledge tab: each member with what its overview says it is for. */
export function groupKnowledgeRows(
  members: readonly GroupKnowledgeRead[],
  titleOf: TitleOf,
): GroupMemberTabRow[] {
  return members.map(({ projectId, result, error }) => {
    if (error !== undefined) return failedRow(projectId, titleOf, error)
    if (result?.hasCheckout === false) {
      return failedRow(projectId, titleOf, TEXT.knowledgeNoCheckout)
    }
    const purpose = result?.overview?.purpose?.text
    if (!purpose) return failedRow(projectId, titleOf, TEXT.knowledgeNone)
    return { projectId, title: titleOf(projectId), detail: purpose, tone: 'neutral' }
  })
}
