import { Text, View } from 'react-native'
import AppRunStrip from '../../src/native/compound/AppRunStrip'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import {
  STRIP_CASES,
  STRIP_PROJECT_ID,
  stripRoutes,
  type StripCase,
} from '../scenes/appRunStripFixtures'
import { Acted, OnFixtures } from '../scenes/onFixtures'
import type { NativeView } from './views'

const noop = () => {}
const MEMORY = { get: () => null, set: noop, keys: () => [] }

function Strip({ which }: { which: StripCase }) {
  const { theme } = useNativeTheme()
  return (
    <OnFixtures routes={stripRoutes(which.moment)}>
      <View style={{ flex: 1, width: 390, maxWidth: '100%', backgroundColor: theme.surface.base }}>
        <Acted steps={which.steps}>
          <AppRunStrip projectId={STRIP_PROJECT_ID} onOpenRun={noop} storage={MEMORY} />
        </Acted>
        <View style={{ padding: 16, gap: 8 }}>
          <Text style={{ fontSize: 20, fontWeight: '600', color: theme.text.primary }}>Market</Text>
          <Text style={{ fontSize: 15, lineHeight: 22, color: theme.text.primary }}>
            About 6,400 people live within ten minutes’ walk. Three other bakeries sell in the area.
          </Text>
        </View>
      </View>
    </OnFixtures>
  )
}

/** The strip above a project's app at every moment the web scenes show. */
export const APP_RUN_STRIP_VIEWS: readonly NativeView[] = STRIP_CASES.map((which) => ({
  id: `app-run-strip-${which.id}`,
  title: `Progress above an app: ${which.title}`,
  render: () => <Strip which={which} />,
}))
