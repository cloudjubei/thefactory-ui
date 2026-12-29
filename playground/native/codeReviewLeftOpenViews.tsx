import { View } from 'react-native'

import CodeReviewPanel from '../../src/native/compound/process/signoff/CodeReviewPanel'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import {
  LEFT_OPEN_REVIEW,
  LEFT_OPEN_VERDICTS,
  type LeftOpenCase,
} from '../scenes/codeReviewLeftOpenFixtures'
import type { NativeView } from './views'

const isCase = (state: string | null): state is LeftOpenCase =>
  state !== null && Object.hasOwn(LEFT_OPEN_VERDICTS, state)

function Review({ left }: { left: LeftOpenCase }) {
  const { theme } = useNativeTheme()
  return (
    <View
      style={{
        width: 390,
        maxWidth: '100%',
        padding: 16,
        backgroundColor: theme.surface.raised,
      }}
    >
      <CodeReviewPanel review={LEFT_OPEN_REVIEW} verdict={LEFT_OPEN_VERDICTS[left]} />
    </View>
  )
}

/** `?view=code-review-left-open`, with `&state=` files (the default), one, tests or nothing. */
export const CODE_REVIEW_LEFT_OPEN_VIEWS: NativeView[] = [
  {
    id: 'code-review-left-open',
    title: 'Code review: what it left open',
    render: (address) => {
      const state = address.get('state')
      return <Review left={isCase(state) ? state : 'files'} />
    },
  },
]
