import { Text, View } from 'react-native'
import RunManagerBar from '../../src/native/compound/process/RunManagerBar'
import { RunManagerChip } from '../../src/native/compound/process/RunManagerChip'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import {
  managerWaitAge,
  managerWaitBudget,
  managerWaitCase,
  managerWaitReading,
  managerWaitRun,
  managerWaitView,
  type ManagerWaitAge,
  type ManagerWaitCase,
  type ManagerWaitReading,
} from '../scenes/managerWaitsFixtures'
import type { NativeView } from './views'

const STATE_CASES: Readonly<
  Record<string, { which: ManagerWaitCase; reading?: ManagerWaitReading; age?: ManagerWaitAge }>
> = {
  load: { which: 'load' },
  sandbox: { which: 'sandbox' },
  'check-line': { which: 'check-line' },
  branch: { which: 'branch' },
  story: { which: 'story' },
  'story-not-merged': { which: 'story-not-merged' },
  'story-not-started': { which: 'story-not-started' },
  'story-not-running': { which: 'story-not-running' },
  'story-unread': { which: 'story', reading: 'unread' },
  unread: { which: 'sandbox', reading: 'unread' },
  'two-days': { which: 'load', age: 'two-days' },
}

function Waiting({
  which,
  reading = 'read',
  age = 'hours',
}: {
  which: ManagerWaitCase
  reading?: ManagerWaitReading
  age?: ManagerWaitAge
}) {
  const { theme } = useNativeTheme()
  const view = managerWaitView(which, reading, age)
  const run = managerWaitRun(which, reading)
  return (
    <View
      style={{
        width: 390,
        maxWidth: '100%',
        paddingBottom: 12,
        backgroundColor: theme.surface.base,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          paddingHorizontal: 12,
          paddingTop: 12,
        }}
      >
        <Text style={{ flex: 1, fontSize: 14, fontWeight: '600', color: theme.text.primary }}>
          {run.title}
        </Text>
        <RunManagerChip view={view} budget={managerWaitBudget(which)} />
      </View>
      {view.status ? (
        <RunManagerBar
          status={view.status}
          {...(view.waits ? { waits: view.waits } : {})}
          {...(run.park ? { headline: run.park.message } : {})}
        />
      ) : null}
    </View>
  )
}

export const MANAGER_WAIT_VIEWS: NativeView[] = [
  {
    id: 'manager-condition-wait',
    title: 'Waiting on a condition',
    render: (address) => {
      const state = address.get('state')
      const fixed = state ? STATE_CASES[state] : undefined
      if (fixed) return <Waiting {...fixed} />
      return (
        <Waiting
          which={managerWaitCase(address.get('case'))}
          reading={managerWaitReading(address.get('reading'))}
          age={managerWaitAge(address.get('age'))}
        />
      )
    },
  },
]
