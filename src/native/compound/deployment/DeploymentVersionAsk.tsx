import { useState } from 'react'
import { Text, View, type ViewStyle } from 'react-native'
import type { DeploymentVersionPick } from 'thefactory-tools/types'
import {
  DEPLOYMENT_VERSION_NOTE,
  deploymentVersionAnswer,
  type DeploymentVersionAskView,
} from '../../../headless'
import { nativeFontFamilies } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { Button } from '../../primitives/Button'
import { Input } from '../../primitives/Input'

export type DeploymentVersionAskProps = {
  ask: DeploymentVersionAskView
  /** The amber callout the run's asks are drawn in. */
  style: ViewStyle
  acting: boolean
  onAnswer: (versions?: DeploymentVersionPick[]) => void
  onStop?: () => void
}

/** Native peer of web's `DeploymentVersionAsk`: which version this build is, one field per target. */
export default function DeploymentVersionAsk({
  ask,
  style,
  acting,
  onAnswer,
  onStop,
}: DeploymentVersionAskProps) {
  const { theme, status } = useNativeTheme()
  const [typed, setTyped] = useState<Record<string, string>>({})
  const answer = deploymentVersionAnswer(ask, typed)
  return (
    <View style={style}>
      <Text style={{ fontSize: 13, fontWeight: '600', color: theme.text.primary }}>
        {ask.question}
      </Text>
      {ask.targets.map((target) => (
        <View key={target.label} style={{ gap: 2 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
            <Text
              numberOfLines={1}
              style={{ width: 96, fontSize: 12, fontWeight: '500', color: theme.text.primary }}
            >
              {target.label}
            </Text>
            <View style={{ width: 110 }}>
              <Input
                size="sm"
                value={typed[target.label] ?? target.proposed}
                onChangeText={(text) => setTyped({ ...typed, [target.label]: text })}
                accessibilityLabel={target.label}
                invalid={!!answer.problems[target.label]}
                autoCapitalize="none"
                autoCorrect={false}
                style={{ fontFamily: nativeFontFamilies.mono }}
              />
            </View>
            <Text style={{ fontSize: 12, color: theme.text.muted }}>
              {DEPLOYMENT_VERSION_NOTE(target.current, target.build)}
            </Text>
          </View>
          {answer.problems[target.label] ? (
            <Text style={{ fontSize: 11.5, color: status.stuck.softFg }}>
              {answer.problems[target.label]}
            </Text>
          ) : null}
        </View>
      ))}
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 8,
          marginTop: 6,
        }}
      >
        <Button
          size="sm"
          disabled={acting || !answer.versions}
          onPress={() => answer.versions && onAnswer(answer.versions)}
        >
          {answer.bump}
        </Button>
        <Button variant="secondary" size="sm" disabled={acting} onPress={() => onAnswer()}>
          {answer.keep}
        </Button>
        {onStop ? (
          <Button variant="ghost" size="sm" onPress={onStop}>
            {ask.stop}
          </Button>
        ) : null}
      </View>
    </View>
  )
}
