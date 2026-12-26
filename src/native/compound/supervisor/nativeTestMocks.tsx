import { forwardRef, useImperativeHandle, useLayoutEffect, type ReactNode } from 'react'

type Layout = { nativeEvent: { layout: { x: number; y: number; width: number; height: number } } }

/** Where each view lays out, by its `nativeID` or `testID`; 0 for any not named. */
export const nativeLayouts = new Map<string, number>()

/** Every `scrollTo` a scroll view was asked for, in order. */
export const nativeScrolls: Array<{ y?: number; animated?: boolean }> = []

function textRoleOf(role: string | undefined): string | undefined {
  if (role === 'header') return 'heading'
  return role === 'button' ? 'button' : undefined
}

function rotationOf(style: unknown): string | undefined {
  const transform = (style as { transform?: Array<{ rotate?: string }> } | undefined)?.transform
  return transform?.find((one) => one.rotate)?.rotate
}

function MockView({
  children,
  testID,
  nativeID,
  accessibilityLabel,
  accessibilityRole,
  onLayout,
  style,
}: Viewed) {
  useLayoutEffect(() => {
    const y = nativeLayouts.get(nativeID ?? testID ?? '') ?? 0
    onLayout?.({ nativeEvent: { layout: { x: 0, y, width: 0, height: 0 } } })
  }, [])
  return (
    <div
      data-testid={testID}
      data-rotate={rotationOf(style)}
      aria-label={accessibilityLabel}
      role={accessibilityRole === 'tablist' ? 'tablist' : undefined}
    >
      {children}
    </div>
  )
}

const MockScrollView = forwardRef<unknown, { children?: ReactNode }>(function MockScrollView(
  { children },
  ref,
) {
  useImperativeHandle(
    ref,
    () => ({
      scrollTo: (to: { y?: number; animated?: boolean }) => nativeScrolls.push(to),
    }),
    [],
  )
  return <div data-scroll>{children}</div>
})

type Pressed = {
  children?: ReactNode | ((state: { pressed: boolean }) => ReactNode)
  onPress?: () => void
  accessibilityLabel?: string
  accessibilityHint?: string
  accessibilityRole?: string
  disabled?: boolean
  accessibilityState?: { expanded?: boolean; selected?: boolean; checked?: boolean }
}

type Viewed = {
  children?: ReactNode
  testID?: string
  nativeID?: string
  onLayout?: (event: Layout) => void
  accessibilityLabel?: string
  accessibilityRole?: string
  style?: unknown
}

/** The react-native parts the supervisor drawer — its manager defaults included — its button, the queue chip and the story plan review use, as DOM, for their tests. */
export const reactNativeMock = {
  View: MockView,
  ScrollView: MockScrollView,
  ActivityIndicator: ({ accessibilityLabel }: { accessibilityLabel?: string }) => (
    <span role="status" aria-label={accessibilityLabel} />
  ),
  Text: ({
    children,
    onPress,
    accessibilityRole,
  }: {
    children?: ReactNode
    onPress?: () => void
    accessibilityRole?: string
  }) => (
    <span onClick={onPress} role={textRoleOf(accessibilityRole)}>
      {children}
    </span>
  ),
  Pressable: ({
    children,
    onPress,
    accessibilityLabel,
    accessibilityHint,
    accessibilityRole,
    disabled,
    accessibilityState,
  }: Pressed) => (
    <button
      role={
        accessibilityRole === 'tab' || accessibilityRole === 'radio' ? accessibilityRole : undefined
      }
      aria-label={accessibilityLabel}
      aria-checked={accessibilityState?.checked}
      title={accessibilityHint}
      aria-expanded={accessibilityState?.expanded}
      aria-selected={accessibilityState?.selected}
      onClick={(event) => {
        event.stopPropagation()
        onPress?.()
      }}
      disabled={disabled}
    >
      {typeof children === 'function' ? children({ pressed: false }) : children}
    </button>
  ),
  TextInput: ({
    value,
    placeholder,
    accessibilityLabel,
    onChangeText,
  }: {
    value?: string
    placeholder?: string
    accessibilityLabel?: string
    onChangeText?: (text: string) => void
  }) => (
    <input
      value={value ?? ''}
      placeholder={placeholder}
      aria-label={accessibilityLabel}
      onChange={(event) => onChangeText?.(event.target.value)}
    />
  ),
  Switch: ({
    value,
    onValueChange,
    accessibilityLabel,
    disabled,
  }: {
    value: boolean
    onValueChange: (next: boolean) => void
    accessibilityLabel?: string
    disabled?: boolean
  }) => (
    <button
      role="switch"
      aria-checked={value}
      aria-label={accessibilityLabel}
      disabled={disabled}
      onClick={() => onValueChange(!value)}
    />
  ),
}
