import { ScrollView, View } from 'react-native'
import { machineCheckLimitsView } from '../../src/headless/utils/machineCheckLimits'
import MachineCheckLimitsPanel from '../../src/native/compound/settings/MachineCheckLimitsPanel'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import {
  MACHINE_CHECK_LIMITS_STATES,
  type MachineCheckLimitsSceneState,
} from '../scenes/machineCheckLimitsFixtures'
import type { NativeView } from './views'

const noop = () => {}

function Limits({ scene }: { scene: MachineCheckLimitsSceneState }) {
  const { theme } = useNativeTheme()
  return (
    <ScrollView style={{ flex: 1, backgroundColor: theme.surface.base }}>
      <View style={{ width: 390, maxWidth: '100%', padding: 16 }}>
        <MachineCheckLimitsPanel
          {...machineCheckLimitsView(scene.state)}
          onChange={noop}
          onSave={noop}
          onReset={noop}
        />
      </View>
    </ScrollView>
  )
}

/** Checks on this machine on mobile, one view per state of the web scene, on its fixtures. */
export const MACHINE_CHECK_LIMITS_VIEWS: readonly NativeView[] = MACHINE_CHECK_LIMITS_STATES.map(
  (scene) => ({
    id: `machine-check-limits-${scene.id}`,
    title: `Checks on this machine: ${scene.title}`,
    render: () => <Limits scene={scene} />,
  }),
)
