import type { SignOffEvidenceMode, SignOffEvidenceSettings } from 'thefactory-tools/types'
import {
  SIGN_OFF_EVIDENCE_SETTINGS_COPY,
  type SignOffEvidenceSettingsView,
} from '../../../headless'
import Alert from '../../primitives/Alert'
import { Button } from '../../primitives/Button'
import Field from '../../primitives/Field'
import { Input } from '../../primitives/Input'
import SegmentedControl from '../../primitives/SegmentedControl'

export interface SignOffEvidenceSettingsPanelProps {
  /** What Settings shows; nothing until the owner is read. */
  view: SignOffEvidenceSettingsView | undefined
  /** Why the last save failed. */
  error: string | null
  onChange: (change: SignOffEvidenceSettings) => void
  onTypeFolder: (folder: string) => void
  onSaveFolder: () => void
}

function Check({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <label className="flex items-center gap-2 text-sm text-(--text-primary)">
      <input
        type="checkbox"
        className="size-4 shrink-0 accent-(--accent-primary)"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      {label}
    </label>
  )
}

/**
 * A project's or a group's "Sign-off evidence" in its Settings: Off or
 * Required, and while Required the folder the files go to, whether the plan
 * must list them and whether a missing one blocks Approve. Each change is kept
 * at once; the folder on Save or Enter. Native peer:
 * `native/compound/settings/SignOffEvidenceSettingsPanel`.
 */
export default function SignOffEvidenceSettingsPanel({
  view,
  error,
  onChange,
  onTypeFolder,
  onSaveFolder,
}: SignOffEvidenceSettingsPanelProps) {
  const copy = SIGN_OFF_EVIDENCE_SETTINGS_COPY
  return (
    <section className="flex max-w-2xl flex-col gap-3">
      <div className="flex min-w-0 flex-col gap-1">
        <div className="flex items-center gap-2">
          <h3 className="text-base font-semibold">{copy.heading}</h3>
          {view?.source ? (
            <span className="text-[12px] text-(--text-secondary)">{view.source}</span>
          ) : null}
        </div>
        {view ? <p className="text-sm text-(--text-secondary)">{view.intro}</p> : null}
      </div>
      {!view ? (
        <p className="text-sm text-(--text-secondary)">{copy.loading}</p>
      ) : (
        <div className="flex flex-col gap-3">
          {error ? <Alert>{error}</Alert> : null}
          <SegmentedControl
            ariaLabel={copy.heading}
            size="sm"
            className="self-start"
            value={view.mode}
            options={view.modeOptions}
            onChange={(mode) => onChange({ mode: mode as SignOffEvidenceMode })}
          />
          {view.mode === 'required' ? (
            <div className="flex flex-col gap-2.5">
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  onSaveFolder()
                }}
              >
                <Field label={copy.folderField} hint={copy.folderHint} error={view.folderProblem}>
                  <Input
                    value={view.folder}
                    spellCheck={false}
                    className="font-mono"
                    onChange={(e) => onTypeFolder(e.target.value)}
                    onBlur={onSaveFolder}
                  />
                </Field>
              </form>
              {view.folderDirty && !view.folderProblem ? (
                <Button type="button" size="sm" className="self-start" onClick={onSaveFolder}>
                  {copy.saveFolder}
                </Button>
              ) : null}
              <Check
                label={copy.planMustList}
                checked={view.planMustList}
                onChange={(planMustList) => onChange({ planMustList })}
              />
              <Check
                label={copy.missingBlocksApprove}
                checked={view.missingBlocksApprove}
                onChange={(missingBlocksApprove) => onChange({ missingBlocksApprove })}
              />
            </div>
          ) : (
            <p className="m-0 text-sm text-(--text-secondary)">{view.offLine}</p>
          )}
        </div>
      )}
    </section>
  )
}
