import { useRef, useState } from 'react'

import {
  HOST_PROOF_TEXT as copy,
  emptyHostProofDraft,
  hostProofProblem,
  type HostProofDraft,
  type HostProofFeature,
  type HostProofMode,
} from '../../../../headless'
import { IconAttach } from '../../../icons'
import Alert from '../../../primitives/Alert'
import { Button } from '../../../primitives/Button'
import Field from '../../../primitives/Field'
import { Input } from '../../../primitives/Input'
import { NativeSelect } from '../../../primitives/NativeSelect'
import SegmentedControl from '../../../primitives/SegmentedControl'
import { Textarea } from '../../../primitives/Textarea'

export type HostProofFormProps = {
  /** Features the proof may prove, offered in a picker; none, no picker. */
  features?: readonly HostProofFeature[]
  /** The button that files it, saying what it does. */
  submitLabel: string
  onSubmit: (draft: HostProofDraft) => void
  onCancel: () => void
  /** Why the last proof did not go through. */
  error?: string
  /** Starts with this, as a showcase state shows it. */
  initial?: HostProofDraft
}

const MODES: { value: HostProofMode; label: string }[] = [
  { value: 'files', label: copy.files },
  { value: 'test-run', label: copy.testRun },
]

/**
 * Proof from the person's own machine, filed against what it proves: files
 * (screenshots, a recording) or a test run's command, commit, result and
 * output, with what it shows in their words and, where features are offered,
 * the feature it proves. Native peer: `native/…/signoff/HostProofForm`.
 */
export default function HostProofForm({
  features,
  submitLabel,
  onSubmit,
  onCancel,
  error,
  initial,
}: HostProofFormProps) {
  const [draft, setDraft] = useState<HostProofDraft>(initial ?? emptyHostProofDraft())
  const [tried, setTried] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const set = (patch: Partial<HostProofDraft>) => setDraft((prev) => ({ ...prev, ...patch }))
  const problem = hostProofProblem(draft)

  const submit = () => {
    setTried(true)
    if (!problem) onSubmit(draft)
  }

  return (
    <div className="flex min-w-0 flex-col gap-2.5 rounded-md border border-(--border-subtle) bg-(--surface-raised) p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[12.5px] font-semibold text-(--text-primary)">{copy.title}</span>
        <SegmentedControl
          size="sm"
          ariaLabel={copy.title}
          options={MODES}
          value={draft.mode}
          onChange={(mode) => set({ mode: mode as HostProofMode })}
        />
      </div>
      {draft.mode === 'files' ? (
        <div className="flex min-w-0 flex-col gap-1.5">
          <div>
            <Button size="sm" variant="secondary" onClick={() => input.current?.click()}>
              <IconAttach className="size-3.5" />
              {copy.chooseFiles}
            </Button>
            <input
              ref={input}
              type="file"
              multiple
              hidden
              aria-hidden
              tabIndex={-1}
              onChange={(e) => {
                const chosen = [...(e.target.files ?? [])].map((file) => ({
                  name: file.name,
                  size: file.size,
                  blob: file,
                }))
                if (input.current) input.current.value = ''
                set({ files: [...draft.files, ...chosen] })
              }}
            />
          </div>
          {draft.files.length > 0 ? (
            <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
              {draft.files.map((file, index) => (
                <li
                  key={`${file.name}-${index}`}
                  className="rounded-md border border-(--border-subtle) px-2 py-0.5 text-[12px] text-(--text-secondary)"
                >
                  {file.name}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : (
        <div className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-[1fr_10rem_9rem]">
          <Field label={copy.command}>
            <Input
              size="sm"
              value={draft.testCommand}
              placeholder={copy.commandHint}
              onChange={(e) => set({ testCommand: e.target.value })}
            />
          </Field>
          <Field label={copy.commit}>
            <Input
              size="sm"
              value={draft.testCommit}
              placeholder={copy.commitHint}
              onChange={(e) => set({ testCommit: e.target.value })}
            />
          </Field>
          <Field label={copy.result}>
            <NativeSelect
              size="sm"
              value={draft.testResult}
              onChange={(e) => set({ testResult: e.target.value as HostProofDraft['testResult'] })}
            >
              <option value="passed">{copy.passed}</option>
              <option value="failed">{copy.failed}</option>
            </NativeSelect>
          </Field>
          <div className="sm:col-span-3">
            <Field label={copy.log} hint={copy.logHint}>
              <Textarea
                rows={3}
                className="font-mono text-[12px]"
                value={draft.testLog}
                onChange={(e) => set({ testLog: e.target.value })}
              />
            </Field>
          </div>
        </div>
      )}
      <div className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2">
        <Field label={copy.label} hint={copy.labelHint}>
          <Input size="sm" value={draft.label} onChange={(e) => set({ label: e.target.value })} />
        </Field>
        {features && features.length > 0 ? (
          <Field label={copy.feature}>
            <NativeSelect
              size="sm"
              value={draft.featureId}
              onChange={(e) => set({ featureId: e.target.value })}
            >
              <option value="">{copy.noFeature}</option>
              {features.map((feature) => (
                <option key={feature.id} value={feature.id}>
                  {feature.title}
                </option>
              ))}
            </NativeSelect>
          </Field>
        ) : null}
      </div>
      {tried && problem ? <Alert variant="error">{problem}</Alert> : null}
      {error ? <Alert variant="error">{error}</Alert> : null}
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="primary" onClick={submit}>
          {submitLabel}
        </Button>
        <Button size="sm" variant="secondary" onClick={onCancel}>
          {copy.cancel}
        </Button>
      </div>
    </div>
  )
}
