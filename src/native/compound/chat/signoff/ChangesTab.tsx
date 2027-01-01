import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'

import type {
  FileDiscardNotes,
  LooseDiscardNote,
} from '../../../../headless/utils/discardNotesTypes'
import { LooseDiscardNotes } from './LooseDiscardNotes'
import type { CliRunReview } from '../../../../headless/api'
import { formatTime, type BranchCommit, type GitChangeFile } from '../../../../headless'
import { nativeRadii } from '../../../../tokens/native'
import { useNativeTheme } from '../../../hooks/useNativeTheme'
import { IconChevron, IconExternalLink } from '../../../icons'
import { Button } from '../../../primitives/Button'
import { Switch } from '../../../primitives/Switch'
import type { ViewedFilesProgress } from '../../../../headless/utils/runReviewTypes'
import CommitChip from '../../chips/CommitChip'
import RefChip from '../../chips/RefChip'
import { GitFileChangesPills } from '../../git/GitFileChangesPills'
import GitFileStatusIcon from '../../git/GitFileStatusIcon'
import UnifiedDiff from '../../git/UnifiedDiff'
import { useGitFilePath } from '../../git/GitFilePath'
import { toneText } from './tones'

/** One changed file, whichever path (review branch, process run or captured artifact) it came from. */
export type ChangeFile = GitChangeFile & { discardNotes?: FileDiscardNotes }

/** The two commits a change is read between, and the branch it is on when it still has one. */
export type ChangesSpan = { branch?: string; baseSha: string; headSha?: string }

export type ChangesTabProps = {
  /** The places an earlier discard left behind that no line of the files shows, and what decides one. */
  discardNotes?: {
    loose: readonly LooseDiscardNote[]
    error?: string | undefined
    onAct: (id: string) => void
  }
  /** The project the branch belongs to — where its commits open. */
  projectId: string
  /** The branch's own commits, newest first; empty when they are unknown. */
  commits?: readonly BranchCommit[]
  review: CliRunReview | undefined
  /** The header's commits when there is no review to read them from — a process run's. */
  span?: ChangesSpan
  files: readonly ChangeFile[]
  loading: boolean
  error: string | undefined
  onRetry: (() => void) | undefined
  /** Opens this branch in the app's Git view, when the host wires it. */
  onOpenGit: (() => void) | undefined
  /**
   * GitHub's "Viewed": which files the user has read at the change's head, and
   * how to mark one. Absent where there is no landed change to mark.
   */
  viewed?: { progress: ViewedFilesProgress; onToggle: (path: string, viewed: boolean) => void }
}

const DIFF_MAX_HEIGHT = 270

function FileRow({
  file,
  onNote,
  defaultOpen,
  last,
  viewed,
  onToggleViewed,
}: {
  file: ChangeFile
  onNote?: (id: string) => void
  defaultOpen: boolean
  last: boolean
  viewed?: boolean
  onToggleViewed?: (viewed: boolean) => void
}) {
  const { theme } = useNativeTheme()
  const [open, setOpen] = useState(defaultOpen && !viewed)
  const { path, label, onLongPress, details } = useGitFilePath(file)
  return (
    <View style={{ borderBottomWidth: last ? 0 : 1, borderBottomColor: theme.border.subtle }}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((v) => !v)}
        onLongPress={onLongPress}
        accessibilityLabel={label}
        accessibilityHint={onLongPress ? 'Long press to show both full paths' : undefined}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          paddingHorizontal: 8,
          paddingVertical: 6,
          backgroundColor: pressed ? theme.surface.raised : theme.surface.overlay,
        })}
      >
        <View style={{ transform: [{ rotate: open ? '90deg' : '0deg' }] }}>
          <IconChevron size={14} color={theme.text.muted} />
        </View>
        <GitFileStatusIcon status={file.status} isConflicted={file.warning !== undefined} />
        <View style={{ flex: 1, minWidth: 0 }}>{path}</View>
        {file.warning ? (
          <Text
            numberOfLines={1}
            style={{
              flexShrink: 1,
              fontSize: 11,
              fontWeight: '500',
              color: toneText('danger', theme),
            }}
          >
            {file.warning}
          </Text>
        ) : null}
        {file.discardNotes ? (
          <Text
            numberOfLines={1}
            style={{
              flexShrink: 0,
              maxWidth: '45%',
              fontSize: 11,
              fontWeight: '500',
              color: toneText('warning', theme),
            }}
          >
            {file.discardNotes.label}
          </Text>
        ) : null}
        <GitFileChangesPills
          patch={file.patch}
          additions={file.additions}
          deletions={file.deletions}
        />
      </Pressable>
      {details}
      {onToggleViewed ? (
        <View style={{ paddingHorizontal: 8, paddingBottom: 6, alignItems: 'flex-end' }}>
          <Switch
            label="Viewed"
            accessibilityLabel={`Viewed ${file.path}`}
            checked={viewed === true}
            onCheckedChange={(checked) => {
              if (checked) setOpen(false)
              onToggleViewed(checked)
            }}
          />
        </View>
      ) : null}
      {open ? (
        <View style={{ backgroundColor: theme.surface.raised }}>
          {file.patch ? (
            <UnifiedDiff
              patch={file.patch}
              maxHeight={DIFF_MAX_HEIGHT}
              {...(file.discardNotes ? { notes: file.discardNotes.lines } : {})}
              {...(onNote ? { onNoteAction: onNote } : {})}
            />
          ) : (
            <Text style={{ padding: 12, fontSize: 12, color: theme.text.muted }}>
              {file.note ?? 'No textual diff.'}
            </Text>
          )}
        </View>
      ) : null}
    </View>
  )
}

/**
 * The change itself, on the shipped code-changes design: the git file-row trio
 * over `UnifiedDiff`. A standard commit header sits above — branch, base, head,
 * each a ref chip — with a way into the app's Git view.
 */
export default function ChangesTab({
  projectId,
  review,
  files,
  loading,
  error,
  onRetry,
  onOpenGit,
  commits = [],
  viewed,
  span,
  discardNotes,
}: ChangesTabProps) {
  const { theme } = useNativeTheme()
  const [commitsOpen, setCommitsOpen] = useState(false)
  const header: ChangesSpan | undefined = review
    ? review.shadow
      ? undefined
      : {
          branch: review.branch,
          baseSha: review.baseSha,
          ...(review.headSha ? { headSha: review.headSha } : {}),
        }
    : span
  return (
    <View style={{ gap: 8 }}>
      {header ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          {commits.length > 0 ? (
            <>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: commitsOpen }}
                onPress={() => setCommitsOpen((v) => !v)}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '600',
                    color: theme.text.primary,
                    textDecorationLine: 'underline',
                  }}
                >
                  {`${commits.length} commit${commits.length === 1 ? '' : 's'}`}
                </Text>
              </Pressable>
              <Text style={{ fontSize: 12, color: theme.text.muted }}>on</Text>
            </>
          ) : null}
          {header.branch ? <RefChip kind="branch" value={header.branch} /> : null}
          <Text style={{ fontSize: 12, color: theme.text.muted }}>from</Text>
          <CommitChip projectId={projectId} sha={header.baseSha} />
          {header.headSha ? (
            <>
              <Text style={{ fontSize: 12, color: theme.text.muted }}>to</Text>
              <CommitChip projectId={projectId} sha={header.headSha} />
            </>
          ) : null}
          <View style={{ flex: 1 }} />
          {onOpenGit ? (
            <Button
              variant="secondary"
              size="icon"
              accessibilityLabel="Open in Git"
              onPress={onOpenGit}
            >
              <IconExternalLink size={16} color={theme.text.primary} />
            </Button>
          ) : null}
        </View>
      ) : null}

      {review && !review.shadow && commitsOpen && commits.length > 0 ? (
        <View
          style={{
            borderRadius: nativeRadii[2],
            borderWidth: 1,
            borderColor: theme.border.subtle,
            backgroundColor: theme.surface.raised,
          }}
        >
          {commits.map((commit, i) => (
            <View
              key={commit.hash}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                paddingHorizontal: 10,
                paddingVertical: 6,
                borderBottomWidth: i === commits.length - 1 ? 0 : 1,
                borderBottomColor: theme.border.subtle,
              }}
            >
              <CommitChip projectId={projectId} sha={commit.hash} />
              <Text numberOfLines={1} style={{ flex: 1, fontSize: 12, color: theme.text.primary }}>
                {commit.subject}
              </Text>
              <Text style={{ fontSize: 11, color: theme.text.muted }}>
                {formatTime(new Date(commit.authorDate).toISOString())}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      {error ? (
        <Text style={{ fontSize: 12, color: toneText('danger', theme) }}>
          {error}{' '}
          {onRetry ? (
            <Text style={{ textDecorationLine: 'underline' }} onPress={onRetry}>
              Retry
            </Text>
          ) : null}
        </Text>
      ) : null}
      {loading ? (
        <Text style={{ fontSize: 12, color: theme.text.secondary }}>Loading diff…</Text>
      ) : null}

      {viewed && files.length > 0 ? (
        <Text style={{ fontSize: 12, color: theme.text.secondary }}>
          {viewed.progress.all
            ? `All ${viewed.progress.total} files viewed — you read the change.`
            : `${viewed.progress.count} of ${viewed.progress.total} files viewed`}
        </Text>
      ) : null}
      {files.length > 0 ? (
        <View
          style={{
            overflow: 'hidden',
            borderRadius: nativeRadii[2],
            borderWidth: 1,
            borderColor: theme.border.subtle,
            backgroundColor: theme.surface.base,
          }}
        >
          {files.map((file, i) => (
            <FileRow
              key={file.path}
              file={file}
              {...(discardNotes ? { onNote: discardNotes.onAct } : {})}
              defaultOpen={file.discardNotes !== undefined || (i === 0 && files.length <= 3)}
              last={i === files.length - 1}
              {...(viewed
                ? {
                    viewed: viewed.progress.viewed.has(file.path),
                    onToggleViewed: (v: boolean) => viewed.onToggle(file.path, v),
                  }
                : {})}
            />
          ))}
        </View>
      ) : !loading && !error ? (
        <Text style={{ fontSize: 12, color: theme.text.muted }}>No files changed.</Text>
      ) : null}
      {discardNotes ? (
        <LooseDiscardNotes
          notes={discardNotes.loose}
          error={discardNotes.error}
          onAct={discardNotes.onAct}
        />
      ) : null}
    </View>
  )
}
