import { useEffect, useState, type ReactNode } from 'react'
import { AppState, ScrollView, Text, View } from 'react-native'
import {
  pastedAddressOf,
  SIGN_IN_SESSION_TEXT as TEXT,
  type SignInSessionInputView,
  type SignInSessionView,
} from '../../../headless'
import { nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconExternalLink } from '../../icons/IconExternalLink'
import Alert from '../../primitives/Alert'
import { Button } from '../../primitives/Button'
import { Input } from '../../primitives/Input'
import Spinner from '../../primitives/Spinner'
import ChoiceRow from '../ChoiceRow'
import { useClipboardHost } from '../ClipboardHostContext'

export type SignInSessionPanelProps = {
  view: SignInSessionView
  /** A recording site's live page, for a session that shows one. */
  page?: ReactNode
  onClose: () => void
  /** Takes the value a prompt asks for, or the address the browser ended on. */
  onAnswer: (text: string) => void
  /** Opens the provider's page in the device's browser again. */
  onOpenPage: () => void
  /** Switches to the provider's other way to finish. */
  onAlternative: () => void
}

type FieldsProps = Pick<
  SignInSessionPanelProps,
  'view' | 'onAnswer' | 'onOpenPage' | 'onAlternative'
>

function useBackInApp(): boolean {
  const [back, setBack] = useState(false)
  useEffect(() => {
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active') setBack(true)
      else if (state === 'background') setBack(false)
    })
    return () => listener.remove()
  }, [])
  return back
}

function Code({ code }: { code: string }) {
  const { theme } = useNativeTheme()
  const { copyText } = useClipboardHost()
  const [copied, setCopied] = useState(false)
  return (
    <View style={{ gap: 4 }}>
      <Text style={{ fontSize: 12.5, color: theme.text.secondary }}>{TEXT.codeLabel}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[2] }}>
        <Text
          selectable
          accessibilityLabel={TEXT.codeLabel}
          style={{
            flexShrink: 1,
            fontSize: 20,
            fontWeight: '700',
            letterSpacing: 1.5,
            fontFamily: 'Menlo',
            color: theme.text.primary,
            backgroundColor: theme.surface.muted,
            borderWidth: 1,
            borderColor: theme.border.subtle,
            borderRadius: nativeRadii[2],
            paddingHorizontal: 12,
            paddingVertical: 6,
          }}
        >
          {code}
        </Text>
        {copyText ? (
          <Button
            size="sm"
            variant="secondary"
            onPress={() =>
              void copyText(code).then(
                () => setCopied(true),
                () => setCopied(false),
              )
            }
          >
            {copied ? TEXT.copied : TEXT.copyCode}
          </Button>
        ) : null}
      </View>
    </View>
  )
}

const CHOICE_ROW_HEIGHT = 44

function Choices({
  view,
  input,
  onAnswer,
}: Pick<FieldsProps, 'view' | 'onAnswer'> & { input: SignInSessionInputView }) {
  const { theme } = useNativeTheme()
  const [pressed, setPressed] = useState<string>()
  return (
    <View style={{ gap: nativeSpace[3] }}>
      <Text style={{ fontSize: 14, color: theme.text.primary }}>{input.label}</Text>
      <View style={{ gap: 6 }}>
        {input.choices?.map(({ label, answer }) => (
          <ChoiceRow
            key={answer}
            label={label}
            action={TEXT.send}
            minHeight={CHOICE_ROW_HEIGHT}
            disabled={!!view.answering}
            busy={!!view.answering && pressed === answer}
            onPress={() => {
              setPressed(answer)
              onAnswer(answer)
            }}
          />
        ))}
      </View>
    </View>
  )
}

function AnswerField({ view, onAnswer }: Pick<FieldsProps, 'view' | 'onAnswer'>) {
  const { theme } = useNativeTheme()
  const [typed, setTyped] = useState('')
  if (!view.input) return null
  if (view.input.choices) return <Choices view={view} input={view.input} onAnswer={onAnswer} />
  const submit = () => {
    if (!typed || view.answering) return
    onAnswer(typed)
    setTyped('')
  }
  return (
    <View style={{ gap: 4 }}>
      <Text style={{ fontSize: 12.5, color: theme.text.secondary }}>{view.input.label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[2] }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Input
            accessibilityLabel={view.input.label}
            secureTextEntry={!!view.input.secret}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="send"
            value={typed}
            onChangeText={setTyped}
            onSubmitEditing={submit}
          />
        </View>
        <Button loading={!!view.answering} disabled={!typed || !!view.answering} onPress={submit}>
          {TEXT.send}
        </Button>
      </View>
    </View>
  )
}

function PasteField({
  view,
  input,
  onAnswer,
}: Pick<FieldsProps, 'view' | 'onAnswer'> & { input: SignInSessionInputView }) {
  const { theme } = useNativeTheme()
  const { readText } = useClipboardHost()
  const [typed, setTyped] = useState('')
  const back = useBackInApp()
  const send = (text: string) => {
    if (!text || view.answering) return
    onAnswer(text)
    setTyped('')
  }
  const paste = async () => {
    const pasted = readText ? await readText().catch(() => '') : ''
    const address = pastedAddressOf(pasted)
    if (address) send(address)
    else setTyped(pasted.trim())
  }
  return (
    <View style={{ gap: 4 }}>
      <Text style={{ fontSize: 12.5, color: theme.text.secondary }}>{input.label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[2] }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Input
            accessibilityLabel={input.label}
            secureTextEntry={!!input.secret}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="off"
            returnKeyType="send"
            value={typed}
            onChangeText={setTyped}
            onSubmitEditing={() => send(typed.trim())}
          />
        </View>
        {typed || !readText ? (
          <Button
            loading={!!view.answering}
            disabled={!typed || !!view.answering}
            onPress={() => send(typed.trim())}
          >
            {TEXT.send}
          </Button>
        ) : (
          <Button
            variant={back ? 'primary' : 'secondary'}
            loading={!!view.answering}
            onPress={() => void paste()}
          >
            {TEXT.paste}
          </Button>
        )}
      </View>
    </View>
  )
}

function Fallback({ view, onAnswer, onAlternative }: Omit<FieldsProps, 'onOpenPage'>) {
  const { theme } = useNativeTheme()
  const { fallback } = view
  if (!fallback) return null
  return (
    <View
      style={{
        gap: nativeSpace[2],
        paddingTop: nativeSpace[3],
        borderTopWidth: 1,
        borderTopColor: theme.border.subtle,
      }}
    >
      <Text style={{ fontSize: 12.5, fontWeight: '600', color: theme.text.secondary }}>
        {TEXT.notBack}
      </Text>
      {fallback.kind === 'alternative' ? (
        <View style={{ flexDirection: 'row' }}>
          <Button
            variant="secondary"
            loading={!!view.switching}
            disabled={!!view.switching}
            onPress={onAlternative}
          >
            {fallback.label}
          </Button>
        </View>
      ) : (
        <PasteField view={view} input={fallback.input} onAnswer={onAnswer} />
      )}
    </View>
  )
}

function Fields({ view, onAnswer, onOpenPage, onAlternative }: FieldsProps) {
  const { theme } = useNativeTheme()
  const waiting = !view.input && !view.code
  return (
    <View style={{ gap: nativeSpace[3] }}>
      {view.problem && !view.answering ? <Alert>{view.problem}</Alert> : null}
      {view.url ? (
        <View style={{ gap: nativeSpace[2] }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[2] }}>
            {waiting ? <Spinner size={16} color={theme.text.muted} /> : null}
            <Text style={{ flex: 1, fontSize: 14, fontWeight: '700', color: theme.text.primary }}>
              {TEXT.inBrowser}
            </Text>
          </View>
          {view.message ? (
            <Text style={{ fontSize: 13, color: theme.text.secondary }}>{view.message}</Text>
          ) : null}
          <View style={{ flexDirection: 'row' }}>
            <Button variant="secondary" onPress={onOpenPage}>
              <IconExternalLink size={16} color={theme.text.primary} />
              {TEXT.openPage}
            </Button>
          </View>
        </View>
      ) : view.message ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[2] }}>
          {waiting ? <Spinner size={16} color={theme.text.muted} /> : null}
          <Text style={{ flex: 1, fontSize: 14, color: theme.text.primary }}>{view.message}</Text>
        </View>
      ) : null}
      {view.code ? <Code code={view.code} /> : null}
      <AnswerField view={view} onAnswer={onAnswer} />
      <Fallback view={view} onAnswer={onAnswer} onAlternative={onAlternative} />
      {view.error ? <Alert>{view.error}</Alert> : null}
    </View>
  )
}

/**
 * Native peer of [web's `SignInSessionPanel`](../../../web/compound/signIn/SignInSessionPanel.tsx):
 * a sign-in to an outside service as a screen of its own — what is being
 * signed in to, that it closes by itself, a way to close it by hand, and what
 * the session shows. A recording site shows its live page here. Any other
 * sign-in finishes in the device's own browser: the screen says so, opens the
 * page again, shows a code to type there with Copy, a value to give back or answers to press one of,
 * and, for a browser that does not come back by itself, the provider's other
 * way or a field for the address the browser ended on, with Paste, offered
 * first once the app is back in front.
 */
export default function SignInSessionPanel({
  view,
  page,
  onClose,
  onAnswer,
  onOpenPage,
  onAlternative,
}: SignInSessionPanelProps) {
  const { theme } = useNativeTheme()
  return (
    <View
      accessibilityLabel={view.title}
      style={{ flex: 1, minHeight: 0, backgroundColor: theme.surface.base }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: nativeSpace[3],
          paddingHorizontal: nativeSpace[3],
          paddingVertical: nativeSpace[2],
          borderBottomWidth: 1,
          borderBottomColor: theme.border.subtle,
          backgroundColor: theme.surface.raised,
        }}
      >
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text
            numberOfLines={1}
            style={{ fontSize: 14, fontWeight: '700', color: theme.text.primary }}
          >
            {view.title}
          </Text>
          <Text style={{ fontSize: 12, color: theme.text.secondary }}>{view.hint}</Text>
        </View>
        <Button size="sm" variant="secondary" onPress={onClose}>
          {TEXT.close}
        </Button>
      </View>
      {view.surface === 'browser' ? (
        <View style={{ flex: 1, minHeight: 0 }}>{page}</View>
      ) : (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: nativeSpace[4] }}
        >
          <Fields
            view={view}
            onAnswer={onAnswer}
            onOpenPage={onOpenPage}
            onAlternative={onAlternative}
          />
        </ScrollView>
      )}
    </View>
  )
}
