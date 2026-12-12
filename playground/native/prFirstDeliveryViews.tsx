import { useState, type ReactNode } from 'react'
import { ScrollView, Text, View } from 'react-native'
import {
  PROCESS_CLEANUP_COPY,
  processCleanupHeadline,
  type DeliveryFormDraft,
  type ProcessPublishEdit,
  type ProcessPublishWhenReady,
} from 'thefactory-ui/headless'
import DeliverySettingsPanel from '../../src/native/compound/settings/DeliverySettingsPanel'
import MergeProgressList from '../../src/native/compound/process/MergeProgressList'
import PublicationChip from '../../src/native/compound/process/PublicationChip'
import PublishCard from '../../src/native/compound/process/PublishCard'
import { PublishNowAction } from '../../src/native/compound/process/RunPublishNow'
import { ProcessCleanupBody } from '../../src/native/compound/process/signoff/ProcessCleanupCard'
import { RunSignoffBaseCard } from '../../src/native/compound/process/RunSignoffBase'
import SignOffAttachmentList from '../../src/native/compound/process/signoff/SignOffAttachmentList'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import {
  CONTEXT_DOC_CLEANUP,
  DELIVERY_FORM_STATES,
  MERGE_STATES,
  PUBLICATION_STATES,
  PUBLISH_NOW_STATES,
  PUBLISH_STATES,
  RUN_SIGN_OFF_ATTACHMENT_STATES,
  RUN_SIGN_OFF_BASE_STATES,
  deliveryFormDraft,
  deliveryFormView,
  publishBringInBase,
  publishCardView,
  withWhenReady,
  type DeliveryFormState,
  type MergeStateId,
  type PublishState,
} from '../scenes/prFirstDeliveryFixtures'
import type { NativeView } from './views'

const noop = () => undefined
const kept = async () => true

function Phone({ children }: { children: ReactNode }) {
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }}>
      <View style={{ width: 390, maxWidth: '100%', padding: 12, gap: 12 }}>{children}</View>
    </ScrollView>
  )
}

function DeliveryForm({ state }: { state: DeliveryFormState }) {
  const [draft, setDraft] = useState<DeliveryFormDraft>(() => deliveryFormDraft(state))
  return (
    <DeliverySettingsPanel
      view={deliveryFormView(state, draft)}
      draft={draft}
      error={state.error ?? null}
      onChange={setDraft}
      onSave={kept}
      onReset={() => setDraft(deliveryFormDraft(state))}
    />
  )
}

function Publish({ state, stopping }: { state: PublishState; stopping: boolean }) {
  const [edits, setEdits] = useState<Record<string, ProcessPublishEdit>>(
    () => state.edits ?? Object.fromEntries(state.data.repos.map((r) => [r.projectId, r])),
  )
  const [chosen, setChosen] = useState<Record<string, ProcessPublishWhenReady>>({})
  const bringInBase = publishBringInBase(state)
  return (
    <PublishCard
      view={publishCardView({ ...withWhenReady(state, chosen), edits })}
      {...(bringInBase ? { bringInBase, onBringInBase: noop } : {})}
      onEdit={(projectId, field, value) =>
        setEdits((was) => ({ ...was, [projectId]: { ...was[projectId]!, [field]: value } }))
      }
      onPublish={noop}
      onStop={noop}
      initialStopping={stopping}
      onPublishWhenReady={(runId) => setChosen((was) => ({ ...was, [runId]: 'chosen' }))}
      onWithdrawWhenReady={(runId) => setChosen((was) => ({ ...was, [runId]: 'offered' }))}
    />
  )
}

function ContextDocCleanup() {
  const { theme } = useNativeTheme()
  return (
    <>
      <Text style={{ fontSize: 15, fontWeight: '600', color: theme.text.primary }}>
        {PROCESS_CLEANUP_COPY.title}
      </Text>
      <Text style={{ fontSize: 13, color: theme.text.secondary }}>
        {processCleanupHeadline(CONTEXT_DOC_CLEANUP.list!)}
      </Text>
      <ProcessCleanupBody cleanup={CONTEXT_DOC_CLEANUP} />
    </>
  )
}

const pick = <T,>(states: Record<string, T>, id: string | null, fallback: string): T =>
  states[id ?? fallback] ?? states[fallback]!

/**
 * PR-first delivery on a phone, on the showcase's fixtures: the delivery form
 * (`?state=` one of the `delivery-settings` scene's), the publish card
 * (`?state=` one of `publish-card`'s, or `stop`), the In review badge
 * (`?state=open|merged|closed|no-pull-request|sign-off`), a run's base standing at
 * its sign-off (`?state=sign-off-conflict|sign-off-bringing-in|sign-off-brought-in`), the merge after
 * Accept (`?state=` one of `merge-progress`'s) and context docs in the cleanup list.
 */
export const PR_FIRST_DELIVERY_VIEWS: NativeView[] = [
  {
    id: 'delivery-settings',
    title: 'Settings: Delivery',
    render: (address) => {
      const id = address.get('state') ?? 'group-default'
      return (
        <Phone>
          <DeliveryForm key={id} state={pick(DELIVERY_FORM_STATES, id, 'group-default')} />
        </Phone>
      )
    },
  },
  {
    id: 'publish-card',
    title: 'Open pull request',
    render: (address) => {
      const id = address.get('state') ?? 'ready'
      return (
        <Phone>
          <Publish key={id} state={pick(PUBLISH_STATES, id, 'ready')} stopping={id === 'stop'} />
        </Phone>
      )
    },
  },
  {
    id: 'publish-now',
    title: 'Publish now',
    render: (address) => {
      const id = address.get('state') ?? 'idle'
      return (
        <Phone>
          <PublishNowAction state={pick(PUBLISH_NOW_STATES, id, 'idle')} onPress={noop} />
        </Phone>
      )
    },
  },
  {
    id: 'publication-badge',
    title: 'In review and the pull request',
    render: (address) => {
      const id = address.get('state') ?? 'open'
      const attached =
        RUN_SIGN_OFF_ATTACHMENT_STATES[
          (id === 'run-attachment-remove-confirm'
            ? 'run-attachments'
            : id) as keyof typeof RUN_SIGN_OFF_ATTACHMENT_STATES
        ]
      if (attached) {
        return (
          <Phone>
            <SignOffAttachmentList
              rows={attached.rows}
              onDownload={noop}
              onRemove={async () => false}
              {...(id === 'run-attachment-remove-confirm' ? { confirming: 'shot-1' } : {})}
            />
          </Phone>
        )
      }
      const base = RUN_SIGN_OFF_BASE_STATES[id as keyof typeof RUN_SIGN_OFF_BASE_STATES]
      if (base) {
        return (
          <Phone>
            <PublicationChip view={PUBLICATION_STATES.open} withBranch />
            <RunSignoffBaseCard rows={base} onBringIn={noop} onBringInPushed={noop} />
          </Phone>
        )
      }
      const view = pick(PUBLICATION_STATES, id === 'sign-off' ? 'open' : id, 'open')
      return (
        <Phone>
          <PublicationChip view={view} withBranch={id === 'sign-off'} />
        </Phone>
      )
    },
  },
  {
    id: 'merge-progress',
    title: 'Merging after Accept',
    render: (address) => {
      const id = (address.get('state') ?? 'waiting-for-checks') as MergeStateId
      return (
        <Phone>
          <MergeProgressList
            rows={MERGE_STATES[id] ?? MERGE_STATES['waiting-for-checks']}
            onResolve={noop}
            onOpen={noop}
          />
        </Phone>
      )
    },
  },
  {
    id: 'cleanup-context-docs',
    title: 'Context docs in the cleanup list',
    render: () => (
      <Phone>
        <ContextDocCleanup />
      </Phone>
    ),
  },
]
