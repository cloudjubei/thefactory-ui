import { useEffect, type ReactNode } from 'react'
import { BackHandler, ScrollView, View } from 'react-native'
import { GOAL_LOOP_COPY } from '../../../headless'
import { nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconClose } from '../../icons'
import BottomSheet from '../../primitives/BottomSheet'
import IconButton from '../../primitives/IconButton'
import GoalLoopText from './GoalLoopText'

export interface GoalLoopPanelFrameProps {
  title: string
  /** The pill beside the title. */
  pill?: ReactNode
  /** What stands before the close button. */
  actions?: ReactNode
  /** What stays in reach under the panel's content. */
  footer?: ReactNode
  onClose: () => void
  /** What the content is of: another one starts at its top again. */
  contentKey: string | number
  children: ReactNode
}

const SHEET_HEIGHT = 0.9
/** Keeps what is last clear of the home indicator, as the sheet itself does for shorter content. */
const BOTTOM_ROOM = nativeSpace[16]

/** Native peer of web's `GoalLoopPanelFrame`: a round and a sign-off as a sheet over the page. */
export default function GoalLoopPanelFrame({
  title,
  pill,
  actions,
  footer,
  onClose,
  contentKey,
  children,
}: GoalLoopPanelFrameProps) {
  const { theme } = useNativeTheme()
  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose()
      return true
    })
    return () => back.remove()
  }, [onClose])
  return (
    <BottomSheet
      isOpen
      onClose={onClose}
      maxHeightFraction={SHEET_HEIGHT}
      fillHeight
      headerNode={
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: nativeSpace[5],
            paddingLeft: nativeSpace[3],
          }}
        >
          <GoalLoopText accessibilityRole="header" size={15} weight="600">
            {title}
          </GoalLoopText>
          {pill}
          <View style={{ flexDirection: 'row', alignItems: 'center', marginLeft: 'auto' }}>
            {actions}
            <IconButton accessibilityLabel={GOAL_LOOP_COPY.round.close} onPress={onClose}>
              <IconClose size={16} color={theme.text.secondary} />
            </IconButton>
          </View>
        </View>
      }
    >
      <ScrollView
        key={contentKey}
        style={{ flex: 1, borderTopWidth: 1, borderTopColor: theme.border.subtle }}
        contentContainerStyle={{
          gap: nativeSpace[6],
          padding: nativeSpace[8],
          ...(footer ? {} : { paddingBottom: BOTTOM_ROOM }),
        }}
      >
        {children}
      </ScrollView>
      {footer ? (
        <View
          style={{
            borderTopWidth: 1,
            borderTopColor: theme.border.subtle,
            paddingHorizontal: nativeSpace[8],
            paddingTop: nativeSpace[6],
            paddingBottom: BOTTOM_ROOM,
          }}
        >
          {footer}
        </View>
      ) : null}
    </BottomSheet>
  )
}
