import type { ReactNode } from 'react'
import { ScrollView, View } from 'react-native'
import type { GoalTestLine } from '../../../headless'
import { nativeFontFamilies } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import GoalLoopText from './GoalLoopText'

export interface GoalLoopFactProps {
  title: string
  children: ReactNode
}

/** Native peer of web's `GoalLoopFact`: one thing a round or a sign-off says, under its name. */
export default function GoalLoopFact({ title, children }: GoalLoopFactProps) {
  return (
    <View style={{ gap: 5 }}>
      <GoalLoopText accessibilityRole="header" size={12} weight="600" tone="secondary">
        {title}
      </GoalLoopText>
      {children}
    </View>
  )
}

export interface GoalTestsProps {
  title: string
  tests: readonly GoalTestLine[]
  /** `good` — they pass now; `bad` — they passed before; `plain` — neither. */
  tone: 'good' | 'bad' | 'plain'
}

const LIST_MAX_HEIGHT = 288
const MONO = { fontFamily: nativeFontFamilies.mono }

/** Tests by name, each file named once above its own. */
export function GoalTests({ title, tests, tone }: GoalTestsProps) {
  const { theme, status } = useNativeTheme()
  const edge = {
    good: status.done.bg,
    bad: status.stuck.bg,
    plain: theme.border.strong,
  }[tone]
  return (
    <GoalLoopFact title={title}>
      <ScrollView nestedScrollEnabled style={{ maxHeight: LIST_MAX_HEIGHT }}>
        <View style={{ gap: 3 }}>
          {tests.map((test, at) => (
            <View key={test.id} style={{ gap: 3 }}>
              {test.file && test.file !== tests[at - 1]?.file ? (
                <GoalLoopText size={11.5} tone="muted" style={MONO}>
                  {test.file}
                </GoalLoopText>
              ) : null}
              <View style={{ borderLeftWidth: 2, borderLeftColor: edge, paddingLeft: 10 }}>
                <GoalLoopText size={12} style={MONO}>
                  {test.name}
                  {test.note ? (
                    <GoalLoopText size={12} tone="muted" style={MONO}>
                      {' '}
                      · {test.note}
                    </GoalLoopText>
                  ) : null}
                </GoalLoopText>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </GoalLoopFact>
  )
}
