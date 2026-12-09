import { ScrollView, Text, View } from 'react-native'
import {
  capabilitySettingsView,
  signOffRecordingSettingRow,
  type CapabilitySettingsInput,
} from 'thefactory-ui/headless'
import SignOffOutputSettingsPanel from '../../src/native/compound/settings/SignOffOutputSettingsPanel'
import SignOffRecordingSetting from '../../src/native/compound/settings/SignOffRecordingSetting'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import {
  fakeSignOffOutputsProps,
  GROUP_OFF,
  GROUP_ON,
  PROJECT_INHERITS,
  PROJECT_OWN_OFF,
  SCOPE_GROUP,
} from '../scenes/signOffRecordingSettingFixtures'
import type { NativeView } from './views'

const noop = () => {}

/**
 * Phone states of the recording-at-sign-off switch, at
 * `?view=sign-off-recording-setting&state=`. It heads the sign-off block —
 * above the sign-off outputs — which is the last thing in project and group
 * Settings (placement B).
 * - settings-project-last / settings-group-last: the whole column, the block last.
 * - group-on: a main group turns it on.
 * - group-off: unset is off.
 * - project-inherits: on because the main group turns it on.
 * - project-own-off: off on the project over the group's on, with the way back.
 * - scope-group: automatic actions locked, this switch still free.
 */
const STATES: Record<string, CapabilitySettingsInput> = {
  'group-on': GROUP_ON,
  'group-off': GROUP_OFF,
  'project-inherits': PROJECT_INHERITS,
  'project-own-off': PROJECT_OWN_OFF,
  'scope-group': SCOPE_GROUP,
}

const COLUMNS: Record<string, { input: CapabilitySettingsInput; before: readonly string[] }> = {
  'settings-project-last': {
    input: PROJECT_INHERITS,
    before: [
      'Tickets',
      'Devices',
      'Serving',
      'Host checks',
      'MCP servers',
      'Delivery',
      'Agent types',
      'Capabilities',
      'Tools',
    ],
  },
  'settings-group-last': {
    input: GROUP_ON,
    before: [
      'Tickets',
      'Slack',
      'Recordings',
      'Ticket tabs',
      'MCP servers',
      'Delivery',
      'Agent types',
      'Capabilities',
      'Tools',
    ],
  },
}

function SignOffBlock({ input }: { input: CapabilitySettingsInput }) {
  const row = signOffRecordingSettingRow(capabilitySettingsView(input))
  return (
    <View style={{ gap: 16 }}>
      {row ? (
        <SignOffRecordingSetting
          row={row}
          busy={false}
          error={null}
          onToggle={noop}
          onInherit={noop}
        />
      ) : null}
      <SignOffOutputSettingsPanel {...fakeSignOffOutputsProps(input)} />
    </View>
  )
}

function SectionName({ name }: { name: string }) {
  const { theme } = useNativeTheme()
  return (
    <View
      style={{
        borderWidth: 1,
        borderStyle: 'dashed',
        borderColor: theme.border.subtle,
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 8,
      }}
    >
      <Text style={{ fontSize: 13, color: theme.text.secondary }}>{name}</Text>
    </View>
  )
}

function Board({ stateId }: { stateId: string }) {
  const column = COLUMNS[stateId]
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }}>
      <View style={{ width: 390, maxWidth: '100%', padding: 12, gap: 24 }}>
        {column ? column.before.map((name) => <SectionName key={name} name={name} />) : null}
        <SignOffBlock input={column?.input ?? STATES[stateId] ?? PROJECT_OWN_OFF} />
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
