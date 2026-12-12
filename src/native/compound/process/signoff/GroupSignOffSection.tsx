import { useCallback, useMemo, type ReactNode } from 'react'
import { Text, View } from 'react-native'

import {
  evidenceDataUri,
  GROUP_SIGN_OFF_TEXT,
  groupSignOffFilePlaces,
  signOffAttachmentFileName,
  processRunChatContext,
  TEST_SESSION_COPY,
  useGroupProofPicks,
  useGroupSignOff,
  useSignOffFiles,
  type SignOffFileTarget,
  type UseSignOffFiles,
  type LaunchModelChipSlot,
  type ProcessRunChatOpened,
  type RunModelChipSlot,
  type GroupSignOffAttachmentRow,
  type GroupSignOffRepoRow,
  type ProcessGroupRun,
} from '../../../../headless'
import type { ChatAttachmentFile } from '../../../../headless/api'
import { FILE_PREVIEW_FALLBACK_MEDIA_TYPE } from '../../../../headless/utils/filePreviewConstants'
import { useNativeTheme } from '../../../hooks/useNativeTheme'
import Alert from '../../../primitives/Alert'
import type { SaveFileHandler } from '../../chat/signoff'
import StorySignoffReview, { type StorySignoffExtraChip } from '../StorySignoffReview'
import { GroupTicketFeedbackPanel } from '../TicketFeedbackCard'
import { GroupTicketUpdatePanel } from '../TicketUpdateCard'
import GroupLegChanges from './GroupLegChanges'
import SignOffFileAdd from './SignOffFileAdd'
import GroupSignOff from './GroupSignOff'
import GroupSignOffDemo from './GroupSignOffDemo'
import TestWithMeCard from './TestWithMeCard'

export type GroupSignOffSectionProps = {
  /** The host's model chip, for the agent "Test with me" starts its helper on. */
  renderModelChip?: (slot: RunModelChipSlot) => ReactNode
  /** Open a chat: where "Test with me"'s helper works. */
  onOpenChat?: (opened: ProcessRunChatOpened) => void
  group: ProcessGroupRun
  onOpenLegRun: (runId: string, projectId: string) => void
  /** Puts a file where the user can reach it; downloads stay hidden without it. */
  onSaveFile?: SaveFileHandler
  /** The app's clipboard; without it the text stays selectable. */
  onCopy?: (text: string) => unknown
  /** The app's file picker, for the ticket recording's video; without it the area takes a link alone. */
  pickLoomVideo?: () => Promise<ChatAttachmentFile[]>
  /** The app's file picker, for a file a person adds at the sign-off; without it there is no Add a file. */
  pickFiles?: () => Promise<ChatAttachmentFile[]>
}

/** Native peer of web's `GroupSignOffSection`: the group's one sign-off, live, in its group run's page. */
export default function GroupSignOffSection({
  group,
  onOpenLegRun,
  renderModelChip,
  onOpenChat,
  onSaveFile,
  onCopy,
  pickLoomVideo,
  pickFiles,
}: GroupSignOffSectionProps) {
  const { theme } = useNativeTheme()
  const signOff = useGroupSignOff(group.id)
  const testRepo = signOff.screen?.repos.find((repo) => repo.runId)
  const { screen, readAttachment } = signOff
  const storyOf = useMemo(() => new Map(group.legs.map((l) => [l.id, l.storyId])), [group.legs])
  const signOffFiles = useSignOffFiles()
  const { refresh } = signOff
  const addFile = useCallback(
    async (
      target: SignOffFileTarget,
      file: Parameters<UseSignOffFiles['add']>[1],
      proof?: Parameters<UseSignOffFiles['add']>[2],
    ) => {
      const added = await signOffFiles.add(target, file, proof)
      if (added) void refresh()
      return added
    },
    [signOffFiles, refresh],
  )
  const filePlaces = useMemo(
    () =>
      screen &&
      (screen.phase === 'deciding' ||
        screen.phase === 'submitted' ||
        screen.phase === 'review-handoff')
        ? groupSignOffFilePlaces(group.id, screen.repos)
        : [],
    [screen, group.id],
  )
  const proofRepos = useMemo(() => screen?.repos ?? [], [screen?.repos])
  const proofPicking = useGroupProofPicks(
    group.id,
    proofRepos,
    `${group.updatedAt}:${signOffFiles.added.length}`,
  )
  const groupProof = useMemo(() => ({ picking: proofPicking }), [proofPicking])
  const demoRepos = useMemo(
    () =>
      (screen?.repos ?? []).flatMap((repo) =>
        repo.runId ? [{ legId: repo.legId, name: repo.name }] : [],
      ),
    [screen?.repos],
  )

  const download = useCallback(
    (row: GroupSignOffAttachmentRow) => {
      void readAttachment(row.attachment).then((bytes) => {
        const dataUri =
          bytes &&
          evidenceDataUri(bytes, row.attachment.mediaType ?? FILE_PREVIEW_FALLBACK_MEDIA_TYPE)
        if (dataUri) {
          void onSaveFile?.({ name: signOffAttachmentFileName(row.attachment), dataUri })
        }
      })
    },
    [readAttachment, onSaveFile],
  )

  const renderEvidence = useCallback(
    (repo: GroupSignOffRepoRow, chips: readonly StorySignoffExtraChip[]) => {
      const storyId = storyOf.get(repo.legId)
      if (!repo.runId || !storyId) {
        return (
          <Text style={{ fontSize: 13, color: theme.text.muted }}>{GROUP_SIGN_OFF_TEXT.noRun}</Text>
        )
      }
      return (
        <StorySignoffReview
          key={repo.legId}
          projectId={repo.projectId}
          storyId={storyId}
          storyRunId={repo.runId}
          evidenceCardOnly
          extraChips={chips}
          {...(onSaveFile ? { onSaveFile } : {})}
          {...(pickLoomVideo ? { pickLoomVideo } : {})}
          {...(pickFiles ? { pickFiles } : {})}
        />
      )
    },
    [storyOf, theme, onSaveFile, pickLoomVideo, pickFiles],
  )

  if (!screen) {
    return signOff.readError ? (
      <Alert variant="error">{signOff.readError}</Alert>
    ) : (
      <Text style={{ fontSize: 13, color: theme.text.secondary }}>
        {GROUP_SIGN_OFF_TEXT.loading}
      </Text>
    )
  }
  return (
    <View style={{ gap: 12 }}>
      {signOff.readError ? <Alert variant="error">{signOff.readError}</Alert> : null}
      {screen.repos.map((repo) =>
        repo.changesWaiting && repo.runId ? (
          <GroupLegChanges key={repo.legId} runId={repo.runId} name={repo.name} />
        ) : null,
      )}
      <GroupSignOff
        screen={screen}
        outputs={signOff.outputs}
        outputActions={signOff.outputActions}
        acting={signOff.acting}
        actionError={signOff.actionError}
        onDecide={signOff.decide}
        onDeliverHandoff={signOff.deliverHandoff}
        handoffAdd={{
          upload: {
            places: filePlaces,
            files: { ...signOffFiles, add: addFile },
            ...(pickFiles ? { pickFiles } : {}),
          },
        }}
        onComplete={signOff.complete}
        onHoldComplete={signOff.holdComplete}
        onResumeComplete={signOff.resumeComplete}
        onRetry={signOff.retry}
        onBringInPushed={signOff.bringInPushed}
        onRemoveAttachment={signOff.removeAttachment}
        onResolveBase={signOff.resolveBase}
        {...(onSaveFile ? { onDownload: download } : {})}
        {...(onCopy ? { onCopy } : {})}
        onOpenRun={onOpenLegRun}
        renderEvidence={renderEvidence}
        demo={<GroupSignOffDemo groupRunId={group.id} repos={demoRepos} />}
        ticketUpdate={
          <View style={{ gap: 8 }}>
            {!screen.reviewHandoff ? (
              <SignOffFileAdd
                places={filePlaces}
                files={{ ...signOffFiles, add: addFile }}
                proof={groupProof}
                {...(pickFiles ? { pickFiles } : {})}
              />
            ) : null}
            {!screen.reviewHandoff ? (
              <GroupTicketUpdatePanel
                groupRunId={group.id}
                outputs={signOff.outputs}
                outputActions={signOff.outputActions}
                removing={signOff.removingAttachments}
                revision={`${group.updatedAt}:${signOffFiles.added.length}:${signOff.outputs
                  .flatMap((output) => output.panel.sections.map((section) => section.text ?? ''))
                  .join('\u0000')}`}
                posted={
                  <GroupTicketFeedbackPanel
                    groupRunId={group.id}
                    legs={screen.sendBack}
                    revision={group.updatedAt}
                  />
                }
              />
            ) : null}
          </View>
        }
        recording={{
          saving: signOff.recordingBusy === 'link',
          uploading: signOff.recordingBusy === 'file',
          extraBusy: signOff.recordingBusy === 'extra',
          error: signOff.recordingError,
          onSaveLink: signOff.saveRecordingLink,
          onUpload: signOff.uploadRecording,
          onAddExtra: signOff.addRecordingExtra,
          onEditExtra: signOff.editRecordingExtra,
          onRemoveExtra: signOff.removeRecordingExtra,
          ...(pickLoomVideo ? { pickVideo: pickLoomVideo } : {}),
        }}
      />
      {testRepo?.runId ? (
        <TestWithMeCard
          runId={testRepo.runId}
          {...(renderModelChip
            ? {
                renderModelChip: (slot: LaunchModelChipSlot) =>
                  renderModelChip({
                    ...slot,
                    chatContext: processRunChatContext({
                      id: testRepo.runId!,
                      scope: { kind: 'project', projectId: testRepo.projectId },
                    }),
                    note: TEST_SESSION_COPY.chipNote,
                  }),
              }
            : {})}
          {...(onOpenChat ? { onOpenChat } : {})}
        />
      ) : null}
    </View>
  )
}
