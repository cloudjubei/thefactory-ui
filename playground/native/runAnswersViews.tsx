import { ScrollView, View } from 'react-native'

import RunDetails from '../../src/native/compound/process/RunDetails'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import { RUN_ANSWERS, RUN_ANSWERS_WORK_ADDED } from '../scenes/runAnswersFixtures'
import type { NativeView } from './views'

function Details({ opened }: { opened: boolean }) {
  const { theme } = useNativeTheme()
  return (
    <ScrollView style={{ flex: 1, backgroundColor: theme.surface.base }}>
      <View style={{ width: 390, maxWidth: '100%', paddingBottom: 12 }}>
        <RunDetails workAdded={RUN_ANSWERS_WORK_ADDED} answers={RUN_ANSWERS} answersOpen={opened} />
      </View>
    </ScrollView>
  )
}

/** Every answer of a run on a phone, at `?view=run-answers&state=` folded or opened. */
export const RUN_ANSWERS_VIEWS: NativeView[] = [
  {
    id: 'run-answers',
    title: 'Every answer of a run, in one place (?state=folded|opened)',
    render: (address) => <Details opened={address.get('state') !== 'folded'} />,
  },
]
