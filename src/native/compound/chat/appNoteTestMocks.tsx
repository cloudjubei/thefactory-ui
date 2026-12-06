import type { ReactNode } from 'react'

type Pressed = {
  children?: ReactNode
  onPress?: () => void
  onPressIn?: () => void
  accessibilityLabel?: string
  accessibilityRole?: string
  disabled?: boolean
  accessibilityState?: { expanded?: boolean; selected?: boolean }
}

/** The react-native parts the app note views use, as DOM, for their tests. */
export const appNoteReactNativeMock = {
  View: ({
    children,
    accessibilityLabel,
    accessibilityRole,
    testID,
  }: {
    children?: ReactNode
    accessibilityLabel?: string
    accessibilityRole?: string
    testID?: string
  }) => (
    <div aria-label={accessibilityLabel} role={accessibilityRole} data-testid={testID}>
      {children}
    </div>
  ),
  Text: ({ children }: { children?: ReactNode }) => <span>{children}</span>,
  Image: ({ source }: { source: { uri: string } }) => <img src={source.uri} alt="" />,
  Pressable: ({
    children,
    onPress,
    accessibilityLabel,
    accessibilityRole,
    disabled,
    accessibilityState,
  }: Pressed) => (
    <button
      role={accessibilityRole === 'menuitem' ? 'menuitem' : undefined}
      aria-label={accessibilityLabel}
      aria-expanded={accessibilityState?.expanded}
      aria-pressed={accessibilityState?.selected}
      disabled={disabled}
      onClick={(event) => {
        event.stopPropagation()
        onPress?.()
      }}
    >
      {children}
    </button>
  ),
  TextInput: ({
    value,
    onChangeText,
    accessibilityLabel,
    editable,
  }: {
    value?: string
    onChangeText?: (text: string) => void
    accessibilityLabel?: string
    editable?: boolean
  }) => (
    <textarea
      aria-label={accessibilityLabel}
      value={value}
      readOnly={editable === false}
      onChange={(event) => onChangeText?.(event.target.value)}
    />
  ),
  Switch: ({
    value,
    onValueChange,
    accessibilityLabel,
  }: {
    value: boolean
    onValueChange: (next: boolean) => void
    accessibilityLabel?: string
  }) => (
    <button
      role="switch"
      aria-checked={value}
      aria-label={accessibilityLabel}
      onClick={() => onValueChange(!value)}
    />
  ),
  StyleSheet: { create: (styles: unknown) => styles },
}
