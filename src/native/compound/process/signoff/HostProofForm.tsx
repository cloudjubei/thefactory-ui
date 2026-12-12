import { useState } from 'react'
import { Text, View } from 'react-native'

import {
  HOST_PROOF_TEXT as copy,
  emptyHostProofDraft,
  hostProofProblem,
  type HostProofDraft,
  type HostProofFeature,
  type HostProofMode,
  type HostProofPickGroup,
} from '../../../../headless'
import type { ChatAttachmentFile } from '../../../../headless/api'
import { nativeRadii } from '../../../../tokens/native'
import { useNativeTheme } from '../../../hooks/useNativeTheme'
import { IconAttach } from '../../../icons'
import Alert from '../../../primitives/Alert'
import { Button } from '../../../primitives/Button'
import Field from '../../../primitives/Field'
import { Input } from '../../../primitives/Input'
import SegmentedControl from '../../../primitives/SegmentedControl'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../primitives/Select'
import { Textarea } from '../../../primitives/Textarea'

export type HostProofFormProps = {
  /** Features the proof may prove, offered in a picker; none, no picker. */
  features?: readonly HostProofFeature[]
  /**
   * In place of `features`: what it may prove under headings, one of which
   * must be picked; `loading` while they are on their way.
   */
  picks?: { groups: readonly HostProofPickGroup[]; loading: boolean }
  /** When `offered` for what is picked, a "File and settle" that files it and settles what it proves. */
  settle?: {
    offered: (draft: HostProofDraft) => boolean
    onSubmit: (draft: HostProofDraft) => void
  }
  /** The button that files it, saying what it does. */
  submitLabel: string
  onSubmit: (draft: HostProofDraft) => void
  onCancel: () => void
  /** The app's file picker; without it only a test run can be filed. */
  pickFiles?: () => Promise<ChatAttachmentFile[]>
  /** Why the last proof did not go through. */
  error?: string
  /** Starts with this, as a showcase state shows it. */
  initial?: HostProofDraft
}

const MODES: { value: HostProofMode; label: string }[] = [
  { value: 'files', label: copy.files },
  { value: 'test-run', label: copy.testRun },
]

const NO_FEATURE = '__none__'

/** Native peer of web's `HostProofForm`: proof from the person's machine, against what it proves — with `picks`, a feature or "Needs you" item picked under its repo. */
export default function HostProofForm({
  features,
  picks,
  settle,
  submitLabel,
  onSubmit,
  onCancel,
  pickFiles,
  error,
  initial,
}: HostProofFormProps) {
  const { theme } = useNativeTheme()
  const [draft, setDraft] = useState<HostProofDraft>(
    initial ?? emptyHostProofDraft(pickFiles ? 'files' : 'test-run'),
  )
  const [tried, setTried] = useState(false)
  const set = (patch: Partial<HostProofDraft>) => setDraft((prev) => ({ ...prev, ...patch }))
  const problem = hostProofProblem(draft, picks !== undefined)
  const modes = pickFiles ? MODES : MODES.filter((mode) => mode.value === 'test-run')

  const settles = settle?.offered(draft) ?? false
  const submit = (then: (draft: HostProofDraft) => void) => {
    setTried(true)
    if (!problem) then(draft)
  }

  return (
    <View
      style={{
        gap: 10,
        padding: 12,
        borderRadius: nativeRadii[2],
        borderWidth: 1,
        borderColor: theme.border.subtle,
        backgroundColor: theme.surface.raised,
      }}
    >
      <Text style={{ fontSize: 13, fontWeight: '600', color: theme.text.primary }}>
        {copy.title}
      </Text>
      {modes.length > 1 ? (
        <SegmentedControl
          size="sm"
          ariaLabel={copy.title}
          options={modes}
          value={draft.mode}
          onChange={(mode) => set({ mode: mode as HostProofMode })}
        />
      ) : null}
      {draft.mode === 'files' && pickFiles ? (
        <View style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row' }}>
            <Button
              size="sm"
              variant="secondary"
              onPress={() => {
                void pickFiles()
                  .catch((): ChatAttachmentFile[] => [])
                  .then((chosen) => set({ files: [...draft.files, ...chosen] }))
              }}
            >
              <IconAttach size={14} color={theme.text.secondary} />
              {copy.chooseFiles}
            </Button>
          </View>
          {draft.files.map((file, index) => (
            <Text
              key={`${file.name}-${index}`}
              style={{ fontSize: 12, color: theme.text.secondary }}
              numberOfLines={1}
            >
              {file.name}
            </Text>
          ))}
        </View>
      ) : (
        <View style={{ gap: 8 }}>
          <Field label={copy.command}>
            <Input
              size="sm"
              autoCapitalize="none"
              autoCorrect={false}
              accessibilityLabel={copy.command}
              value={draft.testCommand}
              placeholder={copy.commandHint}
              onChangeText={(testCommand) => set({ testCommand })}
            />
          </Field>
          <Field label={copy.commit}>
            <Input
              size="sm"
              autoCapitalize="none"
              autoCorrect={false}
              accessibilityLabel={copy.commit}
              value={draft.testCommit}
              placeholder={copy.commitHint}
              onChangeText={(testCommit) => set({ testCommit })}
            />
          </Field>
          <Field label={copy.result}>
            <SegmentedControl
              size="sm"
              ariaLabel={copy.result}
              options={[
                { value: 'passed', label: copy.passed },
                { value: 'failed', label: copy.failed },
              ]}
              value={draft.testResult}
              onChange={(testResult) =>
                set({ testResult: testResult as HostProofDraft['testResult'] })
              }
            />
          </Field>
          <Field label={copy.log} hint={copy.logHint}>
            <Textarea
              rows={3}
              accessibilityLabel={copy.log}
              value={draft.testLog}
              onChangeText={(testLog) => set({ testLog })}
            />
          </Field>
        </View>
      )}
      <Field label={copy.label} hint={copy.labelHint}>
        <Input
          size="sm"
          accessibilityLabel={copy.label}
          value={draft.label}
          onChangeText={(label) => set({ label })}
        />
      </Field>
      {picks ? (
        <Field label={copy.feature}>
          <Select value={draft.pick} onValueChange={(pick) => set({ pick })}>
            <SelectTrigger disabled={picks.loading} accessibilityLabel={copy.feature}>
              <SelectValue placeholder={picks.loading ? copy.loadingPicks : copy.choosePick} />
            </SelectTrigger>
            <SelectContent>
              {picks.groups.map((group) => (
                <SelectGroup key={group.key} label={group.label}>
                  {group.picks.map((pick) => (
                    <SelectItem key={pick.key} value={pick.key}>
                      {pick.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              ))}
            </SelectContent>
          </Select>
        </Field>
      ) : features && features.length > 0 ? (
        <Field label={copy.feature}>
          <Select
            value={draft.featureId || NO_FEATURE}
            onValueChange={(featureId) =>
              set({ featureId: featureId === NO_FEATURE ? '' : featureId })
            }
          >
            <SelectTrigger>
              <SelectValue placeholder={copy.noFeature} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NO_FEATURE}>{copy.noFeature}</SelectItem>
              {features.map((feature) => (
                <SelectItem key={feature.id} value={feature.id}>
                  {feature.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      ) : null}
      {tried && problem ? <Alert variant="error">{problem}</Alert> : null}
      {error ? <Alert variant="error">{error}</Alert> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {settle && settles ? (
          <Button size="sm" variant="primary" onPress={() => submit(settle.onSubmit)}>
            {copy.submitAndSettle}
          </Button>
        ) : null}
        <Button
          size="sm"
          variant={settles ? 'secondary' : 'primary'}
          onPress={() => submit(onSubmit)}
        >
          {submitLabel}
        </Button>
        <Button size="sm" variant="secondary" onPress={onCancel}>
          {copy.cancel}
        </Button>
      </View>
    </View>
  )
}
