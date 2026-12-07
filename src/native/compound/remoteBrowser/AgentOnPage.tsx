import { useEffect, useRef, useState } from 'react'
import { Animated, Text, View } from 'react-native'
import {
  REMOTE_BROWSER_AGENT_DRAW_MS,
  REMOTE_BROWSER_AGENT_MOVE_MS,
  REMOTE_BROWSER_AGENT_TEXT,
} from '../../../headless/utils/remoteBrowserConstants'
import type {
  RemoteBrowserAgentMark,
  RemoteBrowserBox,
  RemoteBrowserPoint,
} from '../../../headless/utils/remoteBrowserTypes'
import { nativeAlpha } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'

export type AgentOnPageProps = {
  /** What the agent does on the page shown, from `agentActivityMark`; `null` while it does nothing. */
  mark: RemoteBrowserAgentMark | null
}

const PAD = 4
const EDGE = 2
const FADE_MS = 200

/** An area's outline drawing itself edge by edge, clockwise from its top-left corner. */
function DrawnArea({ box, color }: { box: RemoteBrowserBox; color: string }) {
  const progress = useRef(new Animated.Value(0)).current
  useEffect(() => {
    progress.setValue(0)
    Animated.timing(progress, {
      toValue: 1,
      duration: REMOTE_BROWSER_AGENT_DRAW_MS,
      useNativeDriver: false,
    }).start()
  }, [progress, box.x, box.y, box.width, box.height])
  const part = (from: number, length: number) =>
    progress.interpolate({
      inputRange: [from, from + 0.25],
      outputRange: [0, length],
      extrapolate: 'clamp',
    })
  return (
    <View
      testID="agent-mark"
      style={{
        position: 'absolute',
        left: box.x,
        top: box.y,
        width: box.width,
        height: box.height,
        backgroundColor: nativeAlpha(color, 0.08),
      }}
    >
      <Animated.View
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          height: EDGE,
          width: part(0, box.width),
          backgroundColor: color,
        }}
      />
      <Animated.View
        style={{
          position: 'absolute',
          right: 0,
          top: 0,
          width: EDGE,
          height: part(0.25, box.height),
          backgroundColor: color,
        }}
      />
      <Animated.View
        style={{
          position: 'absolute',
          right: 0,
          bottom: 0,
          height: EDGE,
          width: part(0.5, box.width),
          backgroundColor: color,
        }}
      />
      <Animated.View
        style={{
          position: 'absolute',
          left: 0,
          bottom: 0,
          width: EDGE,
          height: part(0.75, box.height),
          backgroundColor: color,
        }}
      />
    </View>
  )
}

/**
 * The agent at work over its page: a labelled pointer in the agent's colour that moves to what it
 * acts on, an outline round it, and an area it marks outlined as it goes. The pointer stays where
 * it was for a step on the whole page and fades once the agent is done. Native peer of web's
 * `AgentOnPage`.
 */
export default function AgentOnPage({ mark }: AgentOnPageProps) {
  const { status } = useNativeTheme()
  const color = status.running.bg
  const [last, setLast] = useState<RemoteBrowserPoint | null>(null)
  const pointer = mark?.pointer ?? null
  if (pointer && (pointer.x !== last?.x || pointer.y !== last.y)) setLast(pointer)
  const at = pointer ?? last
  const box = mark?.box ?? null
  const position = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current
  const shown = useRef(new Animated.Value(0)).current
  const placed = useRef(false)
  const doing = !!mark

  useEffect(() => {
    if (!at) return
    if (!placed.current) {
      placed.current = true
      position.setValue(at)
      return
    }
    Animated.timing(position, {
      toValue: at,
      duration: REMOTE_BROWSER_AGENT_MOVE_MS,
      useNativeDriver: false,
    }).start()
  }, [position, at?.x, at?.y])

  useEffect(() => {
    Animated.timing(shown, {
      toValue: doing ? 1 : 0,
      duration: FADE_MS,
      useNativeDriver: false,
    }).start()
  }, [shown, doing])

  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden' }}
    >
      {box && mark?.action === 'marking' ? (
        <DrawnArea box={box} color={color} />
      ) : box ? (
        <View
          testID="agent-outline"
          style={{
            position: 'absolute',
            left: box.x - PAD,
            top: box.y - PAD,
            width: box.width + PAD * 2,
            height: box.height + PAD * 2,
            borderWidth: 2,
            borderRadius: 6,
            borderColor: color,
            backgroundColor: nativeAlpha(color, 0.1),
          }}
        />
      ) : null}
      {at ? (
        <Animated.View
          testID="agent-pointer"
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            opacity: shown,
            transform: [{ translateX: position.x }, { translateY: position.y }],
          }}
        >
          <View
            style={{
              position: 'absolute',
              left: -2,
              top: -2,
              width: 0,
              height: 0,
              borderLeftWidth: 7,
              borderRightWidth: 7,
              borderBottomWidth: 18,
              borderLeftColor: 'transparent',
              borderRightColor: 'transparent',
              borderBottomColor: color,
              transform: [{ rotate: '-30deg' }],
            }}
          />
          <View
            style={{
              position: 'absolute',
              left: 12,
              top: 16,
              paddingHorizontal: 6,
              paddingVertical: 1,
              borderRadius: 999,
              borderWidth: 1.5,
              borderColor: '#ffffff',
              backgroundColor: color,
            }}
          >
            <Text style={{ fontSize: 11, fontWeight: '600', color: status.running.fg }}>
              {REMOTE_BROWSER_AGENT_TEXT.pointer}
            </Text>
          </View>
        </Animated.View>
      ) : null}
    </View>
  )
}
