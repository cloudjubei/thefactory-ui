import { Text, type TextProps, type TextStyle } from 'react-native'
import { nativeLineHeightRatios } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'

export interface GoalLoopTextProps extends TextProps {
  /** In points; the Loop tab reads at 13. */
  size?: number
  tone?: 'primary' | 'secondary' | 'muted'
  weight?: TextStyle['fontWeight']
}

/** The height of one line of the Loop tab's words, in points. Pure. */
export function goalLoopLineHeight(size = 13): number {
  return Math.round(size * nativeLineHeightRatios.normal)
}

/** The words of the Loop tab: one size, one line height, and the text's own three colours. */
export default function GoalLoopText({
  size = 13,
  tone = 'primary',
  weight = '400',
  style,
  ...text
}: GoalLoopTextProps) {
  const { theme } = useNativeTheme()
  return (
    <Text
      style={[
        {
          fontSize: size,
          lineHeight: goalLoopLineHeight(size),
          fontWeight: weight,
          color: theme.text[tone],
        },
        style,
      ]}
      {...text}
    />
  )
}
