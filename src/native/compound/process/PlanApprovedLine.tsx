import { Pressable, Text, View } from 'react-native'

import { PLAN_APPROVED_COPY, type PlanApprovedView } from '../../../headless'
import { nativeRadii } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconCheckCircle, IconClose } from '../../icons'

export type PlanApprovedLineProps = {
  view: PlanApprovedView
  onOpenRun?: () => void
  /** Dismiss it; no Dismiss without it — a line that is the way to its run stays. */
  onDismiss?: () => void
}

/** Native peer of the web `PlanApprovedLine`. */
export default function PlanApprovedLine({ view, onOpenRun, onDismiss }: PlanApprovedLineProps) {
  const { theme, status } = useNativeTheme()
  return (
    <View
      testID={`plan-approved-${view.key}`}
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        columnGap: 8,
        rowGap: 4,
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: nativeRadii[2],
        borderWidth: 1,
        backgroundColor: status.done.softBg,
        borderColor: status.done.softBorder,
      }}
    >
      <IconCheckCircle size={14} color={status.done.softFg} />
      <Text style={{ fontSize: 12.5, fontWeight: '500', color: status.done.softFg }}>
        {view.line}
      </Text>
      {view.meta ? (
        <Text style={{ fontSize: 11.5, color: theme.text.secondary }}>{view.meta}</Text>
      ) : null}
      <View style={{ flexGrow: 1 }} />
      {onOpenRun ? (
        <Pressable accessibilityRole="button" onPress={onOpenRun} hitSlop={8}>
          <Text
            style={{ fontSize: 11.5, color: theme.text.secondary, textDecorationLine: 'underline' }}
          >
            {view.openLabel ?? PLAN_APPROVED_COPY.openRun}
          </Text>
        </Pressable>
      ) : null}
      {onDismiss ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={PLAN_APPROVED_COPY.dismiss}
          onPress={onDismiss}
          hitSlop={8}
        >
          <IconClose size={14} color={theme.text.muted} />
        </Pressable>
      ) : null}
    </View>
  )
}
