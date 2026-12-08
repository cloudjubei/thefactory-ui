import type { ReactNode } from 'react'

/** The native primitives the story plan review uses, as DOM, for its tests. */
export const nativePrimitivesMock = {
  Button: ({
    children,
    onPress,
    disabled,
    loading,
  }: {
    children: ReactNode
    onPress?: () => void
    disabled?: boolean
    loading?: boolean
  }) => (
    <button disabled={disabled || loading} aria-busy={loading || undefined} onClick={onPress}>
      {children}
    </button>
  ),
  Textarea: ({
    value,
    onChangeText,
    accessibilityLabel,
  }: {
    value: string
    onChangeText: (text: string) => void
    accessibilityLabel?: string
  }) => (
    <textarea
      aria-label={accessibilityLabel}
      value={value}
      onChange={(e) => onChangeText(e.target.value)}
    />
  ),
}
