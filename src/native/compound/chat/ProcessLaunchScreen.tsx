import { useMemo, type ReactNode } from 'react'
import { ScrollView } from 'react-native'
import type { WorkScope } from 'thefactory-tools/types'
import { workScopeKey } from 'thefactory-tools/utils'

import {
  PROCESS_LAUNCH_COPY,
  processLaunchVariants,
  processRunLaunchGrant,
  removeProcessLaunchVariant,
  useProcessRunLaunch,
  useProjectNotes,
} from '../../../headless'
import type { LaunchModelChipSlot } from '../../../headless/utils/launchAgentPickTypes'
import { nativeSpace } from '../../../tokens/native'
import { Button } from '../../primitives/Button'
import { ProcessLaunchVariantForm } from './ProcessLaunchFields'
import ProcessRunLaunchPanel from './ProcessRunLaunchPanel'

/** Where a process's form is kept while it is filled on a phone. */
export const processLaunchKey = (scope: WorkScope, processId: string): string =>
  `screen:${workScopeKey(scope)}:${processId}`

export type ProcessLaunchScreenProps = {
  /** Where the run starts: a project, or a group. */
  scope: WorkScope
  processId: string
  /** Why this launch was refused when it was last started. */
  refused?: string
  /** The agent the person's chats run on: what the run uses unless picked on the card. */
  chatRunner: 'api' | 'cli'
  agent?: Record<string, unknown>
  /** Launch with the card's picks. The host owns the call and opens the run. */
  onLaunch: (metadata: Record<string, unknown>) => Promise<void>
  onClose: () => void
  renderModelChip?: (picked: LaunchModelChipSlot) => ReactNode
  /** Push a variant's screen over this one. */
  onOpenVariant: (inputName: string, variantKey: string) => void
}

/**
 * The launch of a process from a page — a project's or a group's — as a screen
 * of its own: the same card an agent's `startProcessRun` raises, each variant
 * pushing a screen of its own.
 */
export default function ProcessLaunchScreen({
  scope,
  processId,
  refused,
  chatRunner,
  agent,
  onLaunch,
  onClose,
  renderModelChip,
  onOpenVariant,
}: ProcessLaunchScreenProps) {
  const agentKey = agent ? JSON.stringify(agent) : ''
  const grant = useMemo(
    () =>
      processRunLaunchGrant({
        processId,
        chatRunner,
        ...(agentKey ? { agent: JSON.parse(agentKey) as Record<string, unknown> } : {}),
        onLaunch,
        onCancel: onClose,
      }),
    [processId, chatRunner, agentKey, onLaunch, onClose],
  )
  return (
    <ScrollView keyboardShouldPersistTaps="handled">
      <ProcessRunLaunchPanel
        grant={grant}
        scope={scope}
        {...(refused ? { refused } : {})}
        launchKey={processLaunchKey(scope, processId)}
        onOpenVariant={onOpenVariant}
        {...(renderModelChip ? { renderModelChip } : {})}
      />
    </ScrollView>
  )
}

export type ProcessLaunchVariantScreenProps = {
  scope: WorkScope
  processId: string
  inputName: string
  variantKey: string
  /** Back to the form. */
  onDone: () => void
}

/** One variant of a launch, pushed over the form: the same draft, edited on its own screen. */
export function ProcessLaunchVariantScreen({
  scope,
  processId,
  inputName,
  variantKey,
  onDone,
}: ProcessLaunchVariantScreenProps) {
  const key = processLaunchKey(scope, processId)
  const { form, repos, draft, setDraft, problem } = useProcessRunLaunch({
    key,
    scope,
    processId,
  })
  const { notes } = useProjectNotes(scope.kind === 'project' ? scope.projectId : undefined)
  const input = form?.inputs.find((one) => one.name === inputName)
  const variant = draft
    ? processLaunchVariants(draft, inputName).find((one) => one.key === variantKey)
    : undefined
  if (!form || !draft || !input || !variant) return null
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ gap: nativeSpace[4], padding: nativeSpace[4] }}
    >
      <ProcessLaunchVariantForm
        input={input}
        variant={variant}
        props={{
          inputs: form.inputs,
          draft,
          repos,
          problem,
          marked: true,
          notes,
          busy: false,
          onChange: setDraft,
        }}
      />
      <Button
        variant="ghost"
        onPress={() => {
          setDraft(removeProcessLaunchVariant(draft, inputName, variantKey))
          onDone()
        }}
      >
        {PROCESS_LAUNCH_COPY.removeThisVariant}
      </Button>
    </ScrollView>
  )
}
