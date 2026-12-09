import { ScrollView, View } from 'react-native'
import { capabilitySettingsView, type CapabilitySettingsInput } from 'thefactory-ui/headless'
import CapabilitySettingsPanel from '../../src/native/compound/settings/CapabilitySettingsPanel'
import type { NativeView } from './views'

const noop = () => {}

/**
 * Phone states of the recording-at-sign-off switch, at
 * `?view=sign-off-recording-setting&state=`. It sits in Capabilities under its
 * own Sign-off heading.
 * - group-on: a main group turns it on.
 * - group-off: unset is off.
 * - project-inherits: on because the main group turns it on.
 * - project-own-off: off on the project over the group's on, with the way back.
 * - scope-group: automatic actions locked, this switch still free.
 */
const PROJECT_OWN_OFF: CapabilitySettingsInput = {
  scope: 'project',
  groupTitle: 'Factory',
  own: { signOffRecording: false },
  inherited: { signOffRecording: true },
  toolSets: { ok: true, content: undefined },
}

const STATES: Record<string, CapabilitySettingsInput> = {
  'group-on': { scope: 'group', groupKind: 'MAIN', own: { signOffRecording: true } },
  'group-off': { scope: 'group', groupKind: 'MAIN' },
  'project-inherits': {
    scope: 'project',
    groupTitle: 'Factory',
    inherited: { signOffRecording: true },
    toolSets: { ok: true, content: undefined },
  },
  'project-own-off': PROJECT_OWN_OFF,
  'scope-group': { scope: 'group', groupKind: 'SCOPE', own: { signOffRecording: true } },
}

function Board({ stateId }: { stateId: string }) {
  const input = STATES[stateId] ?? PROJECT_OWN_OFF
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }}>
      <View style={{ width: 390, maxWidth: '100%', padding: 12 }}>
        <CapabilitySettingsPanel
          view={capabilitySettingsView(input)}
          error={null}
          busy={false}
          onToggle={noop}
          onInherit={noop}
        />
      </View>
    </ScrollView>
  )
}

export const SIGN_OFF_RECORDING_SETTING_VIEWS: NativeView[] = [
  {
    id: 'sign-off-recording-setting',
    title: 'Recording at sign-off setting',
    render: (address) => <Board stateId={address.get('state') ?? 'project-own-off'} />,
  },
]
