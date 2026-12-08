import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type ReactNode } from 'react'
import { Pressable, Text, View, type TextInput as RNTextInput } from 'react-native'

import {
  PROCESS_LAUNCH_REF_COPY,
  filterProcessLaunchRefChoices,
  isProcessLaunchRefPicked,
  processLaunchRefRows,
  processLaunchRefTyped,
  useProcessLaunchRefChoices,
  type ProcessLaunchRefChoice,
} from '../../../headless'
import {
  nativeFontFamilies,
  nativeLightStatus,
  nativeRadii,
  nativeSpace,
} from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconClose } from '../../icons'
import BottomSheet from '../../primitives/BottomSheet'
import { Input } from '../../primitives/Input'

export type ProcessLaunchRefFieldProps = {
  label: string
  value: string
  /** The project whose branches and commits it offers. */
  project: string
  bad: boolean
  busy: boolean
  placeholder?: string
  onChange: (ref: string) => void
  /** Its sheet was closed with no ref picked or typed. */
  onLeave: () => void
  /** Start with the sheet open. */
  defaultOpen?: boolean
  /** Start with this typed in the sheet's search. */
  defaultTyped?: string
}

/** What the card can do to a ref field from outside: open its sheet. */
export type ProcessLaunchRefFieldHandle = { open: () => void }

function RowShell({
  marked,
  first,
  label,
  onPress,
  children,
}: {
  marked: boolean
  first: boolean
  label: string
  onPress: () => void
  children: ReactNode
}) {
  const { theme } = useNativeTheme()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: marked }}
      onPress={onPress}
      style={{
        minHeight: 44,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: 12,
        borderTopWidth: first ? 0 : 1,
        borderTopColor: theme.border.subtle,
        backgroundColor: marked ? theme.surface.muted : theme.surface.raised,
      }}
    >
      {children}
    </Pressable>
  )
}

function ChoiceRow({ choice }: { choice: ProcessLaunchRefChoice }) {
  const { theme } = useNativeTheme()
  const mono = { fontFamily: nativeFontFamilies.mono, fontSize: 13 }
  if (choice.kind === 'branch') {
    return (
      <>
        <Text numberOfLines={1} style={{ ...mono, flexShrink: 1, color: theme.text.primary }}>
          {choice.name}
        </Text>
        {choice.tag ? (
          <Text
            style={{
              fontSize: 10,
              color: theme.text.secondary,
              borderWidth: 1,
              borderColor: theme.border.default,
              borderRadius: nativeRadii.round,
              paddingHorizontal: 6,
            }}
          >
            {choice.tag}
          </Text>
        ) : null}
      </>
    )
  }
  return (
    <>
      <Text style={{ ...mono, fontSize: 12.5, color: theme.text.secondary }}>{choice.sha}</Text>
      <Text numberOfLines={1} style={{ flex: 1, fontSize: 13, color: theme.text.primary }}>
        {choice.subject}
      </Text>
      <Text style={{ fontSize: 11, color: theme.text.muted }}>{choice.when}</Text>
    </>
  )
}

/**
 * Native peer of web's `ProcessLaunchRefField`: the field shows the ref in
 * mono; tapping it opens a sheet with a search field over the repo's branches,
 * then its recent commits, filtered by what is typed across a branch's name, a
 * commit's sha and its subject. A branch fills its name, a commit its full
 * sha, and what is typed can be used as it is.
 */
const ProcessLaunchRefField = forwardRef<ProcessLaunchRefFieldHandle, ProcessLaunchRefFieldProps>(
  function ProcessLaunchRefField(
    {
      label,
      value,
      project,
      bad,
      busy,
      placeholder,
      onChange,
      onLeave,
      defaultOpen = false,
      defaultTyped = '',
    },
    ref,
  ) {
    const { theme } = useNativeTheme()
    const [open, setOpen] = useState(defaultOpen)
    const [typed, setTyped] = useState(defaultTyped)
    const searchRef = useRef<RNTextInput>(null)
    const { choices } = useProcessLaunchRefChoices(project, open)
    const shown = filterProcessLaunchRefChoices(choices, typed)
    const rows = processLaunchRefRows(shown)
    const own = processLaunchRefTyped(shown, typed)

    useImperativeHandle(ref, () => ({ open: () => setOpen(true) }), [])

    useEffect(() => {
      if (!open) return undefined
      const timer = setTimeout(() => searchRef.current?.focus(), 0)
      return () => clearTimeout(timer)
    }, [open])

    const close = () => {
      setOpen(false)
      setTyped('')
    }
    const use = (next: string) => {
      onChange(next)
      close()
    }
    const dismiss = () => {
      close()
      if (!value.trim()) onLeave()
    }

    return (
      <View style={{ gap: 4 }}>
        <Text
          numberOfLines={1}
          style={{ fontSize: 12.5, fontWeight: '500', color: theme.text.secondary }}
        >
          {label}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityState={{ disabled: busy, expanded: open }}
          disabled={busy}
          onPress={() => setOpen(true)}
          style={{
            minHeight: 40,
            flexDirection: 'row',
            alignItems: 'center',
            gap: nativeSpace[2],
            borderWidth: 1,
            borderColor: bad ? nativeLightStatus.stuck.bg : theme.border.default,
            borderRadius: nativeRadii[2],
            backgroundColor: theme.surface.raised,
            paddingHorizontal: 12,
            opacity: busy ? 0.6 : 1,
          }}
        >
          <Text
            numberOfLines={1}
            style={{
              flex: 1,
              fontFamily: nativeFontFamilies.mono,
              fontSize: 14,
              color: value ? theme.text.primary : theme.text.muted,
            }}
          >
            {value || placeholder || ''}
          </Text>
          {value ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${label}: ${PROCESS_LAUNCH_REF_COPY.clear}`}
              disabled={busy}
              hitSlop={8}
              onPress={() => use('')}
            >
              <IconClose size={14} color={theme.text.secondary} />
            </Pressable>
          ) : null}
        </Pressable>
        <BottomSheet
          isOpen={open}
          onClose={dismiss}
          title={label}
          headerNode={
            <View style={{ paddingHorizontal: nativeSpace[3], paddingBottom: nativeSpace[2] }}>
              <Input
                ref={searchRef}
                value={typed}
                onChangeText={setTyped}
                placeholder={PROCESS_LAUNCH_REF_COPY.search}
                accessibilityLabel={PROCESS_LAUNCH_REF_COPY.search}
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="done"
                style={{ fontFamily: nativeFontFamilies.mono }}
                onSubmitEditing={() => {
                  const first = shown[0]
                  if (own) use(own)
                  else if (first) use(first.value)
                }}
              />
            </View>
          }
        >
          <View
            style={{
              borderWidth: own || rows.length > 0 ? 1 : 0,
              borderColor: theme.border.default,
              borderRadius: nativeRadii[3],
              overflow: 'hidden',
            }}
          >
            {own ? (
              <RowShell
                marked={false}
                first
                label={PROCESS_LAUNCH_REF_COPY.use(own)}
                onPress={() => use(own)}
              >
                <Text
                  numberOfLines={1}
                  style={{ flex: 1, fontSize: 13, color: theme.accent.primary }}
                >
                  {PROCESS_LAUNCH_REF_COPY.use(own)}
                </Text>
              </RowShell>
            ) : null}
            {rows.map((row, at) =>
              row.kind === 'heading' ? (
                <Text
                  key={row.key}
                  style={{
                    fontSize: 10,
                    fontWeight: '600',
                    letterSpacing: 0.6,
                    textTransform: 'uppercase',
                    color: theme.text.muted,
                    paddingHorizontal: 12,
                    paddingTop: 10,
                    paddingBottom: 4,
                    ...(at > 0 || own
                      ? { borderTopWidth: 1, borderTopColor: theme.border.subtle }
                      : {}),
                  }}
                >
                  {row.text}
                </Text>
              ) : (
                <RowShell
                  key={row.key}
                  marked={isProcessLaunchRefPicked(row.choice, value)}
                  first={false}
                  label={
                    row.choice.kind === 'branch'
                      ? row.choice.name
                      : `${row.choice.sha} ${row.choice.subject}`
                  }
                  onPress={() => use(row.choice.value)}
                >
                  <ChoiceRow choice={row.choice} />
                </RowShell>
              ),
            )}
          </View>
        </BottomSheet>
      </View>
    )
  },
)

export default ProcessLaunchRefField
