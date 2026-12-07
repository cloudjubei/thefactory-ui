import {
  PROCESS_GROUP_LEG_SETTINGS_COPY,
  useProcessGroupLegSettings,
  type ProcessGroupLeg,
  type ProcessGroupRun,
  type UseProcessGroupRun,
} from '../../../headless'
import { Button } from '../../primitives/Button'
import Field from '../../primitives/Field'
import { Input } from '../../primitives/Input'
import { Modal } from '../../primitives/Modal'
import { NativeSelect } from '../../primitives/NativeSelect'

export type ProcessGroupLegSettingsDialogProps = {
  group: ProcessGroupRun
  leg: ProcessGroupLeg
  setLegBase: UseProcessGroupRun['setLegBase']
  onClose: () => void
}

/**
 * Where a leg that is not running starts: the branch its work is cut from and
 * the earlier leg of its project it stacks on. Saving closes at once and the
 * leg shows the change; a refusal puts it back and says why on the group run.
 */
export default function ProcessGroupLegSettingsDialog({
  group,
  leg,
  setLegBase,
  onClose,
}: ProcessGroupLegSettingsDialogProps) {
  const settings = useProcessGroupLegSettings(group, leg, setLegBase, onClose)
  const copy = PROCESS_GROUP_LEG_SETTINGS_COPY
  return (
    <Modal isOpen onClose={onClose} title={copy.title(leg.projectId)} size="sm">
      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault()
          settings.save()
        }}
      >
        <Field label={copy.base} hint={copy.baseHint}>
          <Input
            size="sm"
            value={settings.form.baseBranch}
            placeholder="dev"
            onChange={(e) => settings.setBaseBranch(e.target.value)}
          />
        </Field>
        {settings.view.stackOptions.length > 0 ? (
          <Field label={copy.stack} hint={copy.stackHint}>
            <NativeSelect
              size="sm"
              value={settings.form.stackAfter}
              onChange={(e) => settings.setStackAfter(e.target.value)}
            >
              <option value="">{copy.stackNone}</option>
              {settings.view.stackOptions.map((o) => (
                <option key={o.legId} value={o.legId}>
                  {o.label}
                </option>
              ))}
            </NativeSelect>
          </Field>
        ) : null}
        <div className="flex justify-end gap-2">
          <Button size="sm" variant="ghost" type="button" onClick={onClose}>
            {copy.cancel}
          </Button>
          <Button size="sm" variant="primary" type="submit" disabled={!settings.canSave}>
            {copy.save}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
