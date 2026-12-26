/** The reference field of either platform as a plain text box, for tests about what is typed in it. */
export default function PlainReferenceField({
  value,
  onChange,
  onChangeText,
  ariaLabel,
  textInputProps,
}: {
  value: string
  onChange?: (text: string) => void
  onChangeText?: (text: string) => void
  ariaLabel?: string
  textInputProps?: { accessibilityLabel?: string }
}) {
  return (
    <textarea
      aria-label={ariaLabel ?? textInputProps?.accessibilityLabel}
      value={value}
      onChange={(e) => (onChange ?? onChangeText)?.(e.target.value)}
    />
  )
}
