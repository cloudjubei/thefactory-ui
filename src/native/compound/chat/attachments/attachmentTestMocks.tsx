import { forwardRef, useEffect, useImperativeHandle, type ReactNode } from 'react'
import { vi } from 'vitest'
import type { AttachmentPointing } from '../../../../headless/hooks/useAttachmentPointing'
import {
  attachmentFileOf,
  attachmentPointingAdapter,
  attachmentPointingModes,
} from '../../../../headless/utils/attachmentPointing'

type Touch = { nativeEvent: { locationX: number; locationY: number } }

type Viewed = {
  children?: ReactNode
  style?: { position?: string; width?: number | string }
  accessibilityLabel?: string
  accessibilityRole?: string
  testID?: string
  onLayout?: (event: { nativeEvent: { layout: { width: number; height: number } } }) => void
  onResponderGrant?: (event: Touch) => void
  onResponderMove?: (event: Touch) => void
  onResponderRelease?: (event: Touch) => void
}

type Pressed = {
  children?: ReactNode
  onPress?: (event: Touch) => void
  onLongPress?: () => void
  accessibilityLabel?: string
  accessibilityRole?: string
  accessibilityHint?: string
  disabled?: boolean
  accessibilityState?: { selected?: boolean; expanded?: boolean }
}

/** The size every picture reads as in these tests. */
export const ATTACHMENT_TEST_PICTURE = { width: 1280, height: 800 }

/** The size every view lays out at in these tests. */
export const ATTACHMENT_TEST_LAYOUT = { width: 400, height: 600 }

/** A gesture as a pan responder's callbacks read it. */
export type AttachmentPanGesture = { x0: number; dx: number; dy: number }

/** What a pan responder was made with, as the tests call it. */
export type AttachmentPanConfig = {
  onStartShouldSetPanResponder?: () => boolean
  onMoveShouldSetPanResponder?: (event: unknown, gesture: AttachmentPanGesture) => boolean
  onMoveShouldSetPanResponderCapture?: (event: unknown, gesture: AttachmentPanGesture) => boolean
  onPanResponderRelease?: (event: unknown, gesture: AttachmentPanGesture) => void
}

/** Every pan responder made, in order. */
export const attachmentPanResponders: AttachmentPanConfig[] = []

/** Every `scrollTo` and `scrollToIndex` asked of a scroll view or list, in order. */
export const attachmentScrolls: unknown[] = []

const touch = (event: { clientX: number; clientY: number }): Touch => ({
  nativeEvent: { locationX: event.clientX, locationY: event.clientY },
})

function MockView({
  children,
  style,
  accessibilityLabel,
  accessibilityRole,
  testID,
  onLayout,
  onResponderGrant,
  onResponderMove,
  onResponderRelease,
}: Viewed) {
  useEffect(() => {
    onLayout?.({ nativeEvent: { layout: ATTACHMENT_TEST_LAYOUT } })
  }, [])
  return (
    <div
      aria-label={accessibilityLabel}
      role={accessibilityRole}
      data-testid={testID}
      data-position={style?.position}
      data-width={style?.width}
      onMouseDown={(event) => onResponderGrant?.(touch(event))}
      onMouseMove={(event) => onResponderMove?.(touch(event))}
      onMouseUp={(event) => onResponderRelease?.(touch(event))}
    >
      {children}
    </div>
  )
}

const MockScrollView = forwardRef<unknown, { children?: ReactNode }>(function MockScrollView(
  { children },
  ref,
) {
  useImperativeHandle(ref, () => ({ scrollTo: (to: unknown) => attachmentScrolls.push(to) }), [])
  return <div data-scroll>{children}</div>
})

const MockFlatList = forwardRef<
  unknown,
  {
    data: readonly unknown[]
    renderItem: (entry: { item: unknown; index: number }) => ReactNode
    keyExtractor: (item: unknown, index: number) => string
    onLayout?: Viewed['onLayout']
  }
>(function MockFlatList({ data, renderItem, keyExtractor, onLayout }, ref) {
  useImperativeHandle(
    ref,
    () => ({ scrollToIndex: (to: unknown) => attachmentScrolls.push(to) }),
    [],
  )
  useEffect(() => {
    onLayout?.({ nativeEvent: { layout: ATTACHMENT_TEST_LAYOUT } })
  }, [])
  return (
    <div>
      {data.map((item, index) => (
        <div key={keyExtractor(item, index)}>{renderItem({ item, index })}</div>
      ))}
    </div>
  )
})

/** The react-native parts the attachment viewer uses, as DOM, for its tests. */
export const attachmentReactNativeMock = {
  View: MockView,
  ScrollView: MockScrollView,
  FlatList: MockFlatList,
  Text: ({ children, accessibilityRole }: { children?: ReactNode; accessibilityRole?: string }) => (
    <span role={accessibilityRole}>{children}</span>
  ),
  Image: Object.assign(
    ({ source }: { source: { uri: string } }) => <img src={source.uri} alt="" />,
    {
      getSize: (_uri: string, done: (width: number, height: number) => void) =>
        done(ATTACHMENT_TEST_PICTURE.width, ATTACHMENT_TEST_PICTURE.height),
    },
  ),
  Pressable: ({
    children,
    onPress,
    onLongPress,
    accessibilityLabel,
    accessibilityRole,
    accessibilityHint,
    disabled,
    accessibilityState,
  }: Pressed) => (
    <button
      aria-label={accessibilityLabel}
      aria-description={accessibilityHint}
      data-role={accessibilityRole}
      aria-pressed={accessibilityState?.selected}
      disabled={disabled}
      onClick={(event) => {
        event.stopPropagation()
        onPress?.(touch(event))
      }}
      onContextMenu={(event) => {
        event.preventDefault()
        onLongPress?.()
      }}
    >
      {children}
    </button>
  ),
  TextInput: ({
    value,
    onChangeText,
    onSubmitEditing,
    onBlur,
    accessibilityLabel,
    submitBehavior,
    blurOnSubmit,
  }: {
    value?: string
    onChangeText?: (text: string) => void
    onSubmitEditing?: () => void
    onBlur?: () => void
    accessibilityLabel?: string
    submitBehavior?: string
    blurOnSubmit?: boolean
  }) => (
    <textarea
      aria-label={accessibilityLabel}
      value={value}
      onChange={(event) => onChangeText?.(event.target.value)}
      onKeyDown={(event) => {
        if (event.key !== 'Enter') return
        onSubmitEditing?.()
        if (submitBehavior !== 'submit' || blurOnSubmit !== false) event.currentTarget.blur()
      }}
      onBlur={onBlur}
    />
  ),
  PanResponder: {
    create: (config: AttachmentPanConfig) => {
      attachmentPanResponders.push(config)
      return { panHandlers: {} }
    },
  },
  StyleSheet: { create: (styles: unknown) => styles },
}

/** A file's pointing as the viewer's parts read it, with every action a spy. */
export function fakeAttachmentPointing(
  file: string,
  overrides: Partial<AttachmentPointing> = {},
): AttachmentPointing {
  const attachment = attachmentFileOf(file)!
  return {
    attachment,
    media: { status: 'ready', media: { url: 'https://files.test/x', expiresAt: '2999-01-01' } },
    place: {},
    setPlace: vi.fn(),
    mode: 'browse',
    modes: attachmentPointingModes(attachment),
    setMode: vi.fn(),
    hint: '',
    title: `Pointing at ${attachment.title}`,
    left: null,
    adapter: attachmentPointingAdapter(attachment.viewer),
    draft: null,
    startDraft: vi.fn(),
    cancelDraft: vi.fn(),
    addNote: vi.fn(),
    notes: { mine: [], agent: [], drawn: [], elsewhere: 0 },
    linkedNoteId: null,
    onLinkNote: vi.fn(),
    flashNoteId: null,
    shownNoteId: null,
    showNote: vi.fn(),
    agentActivity: null,
    ...overrides,
  }
}
