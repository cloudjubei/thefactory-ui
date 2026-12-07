import { View } from 'react-native'

import {
  PROCESS_GROUP_LEG_SETTINGS_COPY,
  useProcessGroupLegSettings,
  type ProcessGroupLeg,
  type ProcessGroupRun,
  type UseProcessGroupRun,
} from '../../../headless'
import { nativeSpace } from '../../../tokens/native'
import { Button } from '../../primitives/Button'
import Field from '../../primitives/Field'
import { Input } from '../../primitives/Input'
import { Modal } from '../../primitives/Modal'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../primitives/Select'

const NO_STACK = '__none__'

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
    <Modal isOpen onClose={onClose} title={copy.title(leg.projectId)}>
      <View style={{ gap: nativeSpace[3] }}>
        <Field label={copy.base} hint={copy.baseHint}>
          <Input
            size="sm"
            value={settings.form.baseBranch}
            placeholder="dev"
            autoCapitalize="none"
            autoCorrect={false}
            onChangeText={settings.setBaseBranch}
          />
        </Field>
        {settings.view.stackOptions.length > 0 ? (
          <Field label={copy.stack} hint={copy.stackHint}>
            <Select
              value={settings.form.stackAfter || NO_STACK}
              onValueChange={(v) => settings.setStackAfter(v === NO_STACK ? '' : v)}
            >
              <SelectTrigger>
                <SelectValue placeholder={copy.stackNone} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_STACK}>{copy.stackNone}</SelectItem>
                {settings.view.stackOptions.map((o) => (
                  <SelectItem key={o.legId} value={o.legId}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        ) : null}
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: nativeSpace[2] }}>
          <Button size="sm" variant="ghost" onPress={onClose}>
            {copy.cancel}
          </Button>
          <Button size="sm" variant="primary" onPress={settings.save} disabled={!settings.canSave}>
            {copy.save}
          </Button>
        </View>
      </View>
    </Modal>
  )
}
