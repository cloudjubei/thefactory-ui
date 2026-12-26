import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import {
  pastedAddressOf,
  SIGN_IN_SESSION_TEXT as TEXT,
  type SignInSessionInputView,
  type SignInSessionView,
} from '../../../headless'
import { IconExternalLink } from '../../icons/IconExternalLink'
import Alert from '../../primitives/Alert'
import { Button } from '../../primitives/Button'
import { Input } from '../../primitives/Input'
import Spinner from '../../primitives/Spinner'
import ChoiceRow from '../ChoiceRow'
import { CopyButton } from '../CopyButton'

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
  className?: string
}

type FieldsProps = Pick<
  SignInSessionPanelProps,
  'view' | 'onAnswer' | 'onOpenPage' | 'onAlternative'
>

function useBackInApp(): boolean {
  const [back, setBack] = useState(false)
  useEffect(() => {
    const seen = () => {
      if (document.visibilityState === 'visible') setBack(true)
    }
    const blurred = () => setBack(false)
    window.addEventListener('focus', seen)
    window.addEventListener('blur', blurred)
    document.addEventListener('visibilitychange', seen)
    return () => {
      window.removeEventListener('focus', seen)
      window.removeEventListener('blur', blurred)
      document.removeEventListener('visibilitychange', seen)
    }
  }, [])
  return back
}

function Code({ code }: { code: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <span className="text-[12.5px] text-(--text-secondary)">{TEXT.codeLabel}</span>
      <div className="flex min-w-0 items-center gap-2">
        <code
          aria-label={TEXT.codeLabel}
          className="min-w-0 select-all break-all rounded-md border border-(--border-subtle) bg-(--surface-muted) px-3 py-1.5 font-mono text-xl font-semibold tracking-wider text-(--text-primary)"
        >
          {code}
        </code>
        <CopyButton text={code} label={TEXT.copyCode} title={TEXT.copyCode} />
      </div>
    </div>
  )
}

/** A question's answers, one press each; the pressed one turns while it is on its way. */
function Choices({
  view,
  choices,
  onSend,
}: Pick<FieldsProps, 'view'> & {
  choices: NonNullable<SignInSessionInputView['choices']>
  onSend: (answer: string) => void
}) {
  const [pressed, setPressed] = useState<string>()
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      {choices.map(({ label, answer }) => (
        <ChoiceRow
          key={answer}
          label={label}
          action={TEXT.send}
          disabled={!!view.answering}
          busy={!!view.answering && pressed === answer}
          onPress={() => {
            setPressed(answer)
            onSend(answer)
          }}
        />
      ))}
    </div>
  )
}

/**
 * The value a prompt asks for: typed into a field, or one of its choices.
 * Once one was sent, whatever is asked next can be answered straight away:
 * sending disables what was pressed and with it drops the focus, so the field
 * takes it back, unless the person moved it elsewhere. Choices take it as a
 * group, so a stray Enter picks none.
 */
function AnswerField({ view, onAnswer }: Pick<FieldsProps, 'view' | 'onAnswer'>) {
  const [typed, setTyped] = useState('')
  const field = useRef<HTMLInputElement>(null)
  const group = useRef<HTMLDivElement>(null)
  const sent = useRef(false)
  useEffect(() => {
    const at = document.activeElement
    const asked = field.current?.form ?? group.current
    const free = !at || at === document.body || !!asked?.contains(at)
    if (sent.current && !view.answering && free) (field.current ?? group.current)?.focus()
  }, [view.message, view.input?.label, view.answering])
  if (!view.input) return null
  const send = (text: string) => {
    if (!text || view.answering) return
    sent.current = true
    onAnswer(text)
    setTyped('')
  }
  if (view.input.choices) {
    return (
      <div
        ref={group}
        role="group"
        aria-labelledby={`${view.id}-question`}
        tabIndex={-1}
        className="flex min-w-0 flex-col gap-3 outline-none"
      >
        <p id={`${view.id}-question`} className="m-0 text-sm break-words text-(--text-primary)">
          {view.input.label}
        </p>
        <Choices view={view} choices={view.input.choices} onSend={send} />
      </div>
    )
  }
  const submit = (event: FormEvent) => {
    event.preventDefault()
    send(typed)
  }
  return (
    <form className="flex min-w-0 items-end gap-2" onSubmit={submit}>
      <label className="flex min-w-0 flex-1 flex-col gap-1 text-[12.5px] text-(--text-secondary)">
        {view.input.label}
        <Input
          ref={field}
          type={view.input.secret ? 'password' : 'text'}
          autoComplete="off"
          spellCheck={false}
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
        />
      </label>
      <Button
        type="submit"
        variant="primary"
        loading={!!view.answering}
        disabled={!typed || !!view.answering}
      >
        {TEXT.send}
      </Button>
    </form>
  )
}

function PasteField({
  view,
  input,
  onAnswer,
}: Pick<FieldsProps, 'view' | 'onAnswer'> & { input: SignInSessionInputView }) {
  const [typed, setTyped] = useState('')
  const back = useBackInApp()
  const send = (text: string) => {
    if (!text || view.answering) return
    onAnswer(text)
    setTyped('')
  }
  const paste = async () => {
    const pasted = await navigator.clipboard.readText().catch(() => '')
    const address = pastedAddressOf(pasted)
    if (address) send(address)
    else setTyped(pasted.trim())
  }
  return (
    <form
      className="flex min-w-0 flex-col gap-1"
      onSubmit={(event) => {
        event.preventDefault()
        send(typed.trim())
      }}
    >
      <label htmlFor={`${view.id}-paste`} className="text-[12.5px] text-(--text-secondary)">
        {input.label}
      </label>
      <div className="flex min-w-0 items-center gap-2">
        <Input
          id={`${view.id}-paste`}
          type={input.secret ? 'password' : 'text'}
          autoComplete="off"
          spellCheck={false}
          className="min-w-0 flex-1"
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
        />
        {typed ? (
          <Button type="submit" variant="primary" loading={!!view.answering}>
            {TEXT.send}
          </Button>
        ) : (
          <Button
            type="button"
            variant={back ? 'primary' : 'secondary'}
            loading={!!view.answering}
            onClick={() => void paste()}
          >
            {TEXT.paste}
          </Button>
        )}
      </div>
    </form>
  )
}

function Fallback({ view, onAnswer, onAlternative }: Omit<FieldsProps, 'onOpenPage'>) {
  const { fallback } = view
  if (!fallback) return null
  return (
    <div className="flex min-w-0 flex-col gap-2 border-t border-(--border-subtle) pt-3">
      <span className="text-[12.5px] font-medium text-(--text-secondary)">{TEXT.notBack}</span>
      {fallback.kind === 'alternative' ? (
        <div>
          <Button
            variant="secondary"
            loading={!!view.switching}
            disabled={!!view.switching}
            onClick={onAlternative}
          >
            {fallback.label}
          </Button>
        </div>
      ) : (
        <PasteField view={view} input={fallback.input} onAnswer={onAnswer} />
      )}
    </div>
  )
}

function Fields({ view, onAnswer, onOpenPage, onAlternative }: FieldsProps) {
  const waiting = !view.input && !view.code
  return (
    <div className="flex w-full min-w-0 flex-col gap-3">
      {view.problem && !view.answering ? <Alert>{view.problem}</Alert> : null}
      {view.url ? (
        <div className="flex min-w-0 flex-col gap-2">
          <p className="m-0 flex items-center gap-2 text-sm font-semibold text-(--text-primary)">
            {waiting ? <Spinner size={16} className="shrink-0 text-(--text-muted)" /> : null}
            {TEXT.inBrowser}
          </p>
          {view.message ? (
            <p className="m-0 whitespace-pre-wrap break-words text-[13px] text-(--text-secondary)">
              {view.message}
            </p>
          ) : null}
          <div>
            <Button variant="secondary" onClick={onOpenPage}>
              <IconExternalLink className="h-3.5 w-3.5" />
              {TEXT.openPage}
            </Button>
          </div>
        </div>
      ) : view.message ? (
        <p className="m-0 flex items-center gap-2 text-sm text-(--text-primary)">
          {waiting ? <Spinner size={16} className="shrink-0 text-(--text-muted)" /> : null}
          <span className="min-w-0 whitespace-pre-wrap break-words">{view.message}</span>
        </p>
      ) : null}
      {view.code ? <Code code={view.code} /> : null}
      <AnswerField view={view} onAnswer={onAnswer} />
      <Fallback view={view} onAnswer={onAnswer} onAlternative={onAlternative} />
      {view.error ? <Alert>{view.error}</Alert> : null}
    </div>
  )
}

/**
 * A sign-in to an outside service: what is being signed in to, that it
 * closes by itself once the person is signed in, a way to close it by hand,
 * and what the session shows. A recording site shows its live page here. Any
 * other sign-in finishes in the device's own browser, where saved passwords
 * and passkeys work: the card says so, opens the page again, shows a code to
 * type there with Copy, a value to give back or answers to press one of, and, for a browser that does
 * not come back by itself, the provider's other way or a field for the
 * address the browser ended on, with Paste. The same for every sign-in.
 */
export default function SignInSessionPanel({
  view,
  page,
  onClose,
  onAnswer,
  onOpenPage,
  onAlternative,
  className,
}: SignInSessionPanelProps) {
  return (
    <section
      aria-label={view.title}
      className={`flex min-h-0 min-w-0 flex-1 flex-col bg-(--surface-base) ${className ?? ''}`}
    >
      <header className="flex shrink-0 items-center gap-3 border-b border-(--border-subtle) bg-(--surface-raised) px-3 py-2">
        <div className="flex min-w-0 flex-1 flex-col">
          <b className="truncate text-sm text-(--text-primary)">{view.title}</b>
          <span className="text-[12px] text-(--text-secondary)">{view.hint}</span>
        </div>
        <Button size="sm" variant="secondary" onClick={onClose}>
          {TEXT.close}
        </Button>
      </header>
      {view.surface === 'browser' ? (
        <div className="flex min-h-0 flex-1 flex-col">{page}</div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto p-5">
          <div className="flex w-full max-w-md">
            <Fields
              view={view}
              onAnswer={onAnswer}
              onOpenPage={onOpenPage}
              onAlternative={onAlternative}
            />
          </div>
        </div>
      )}
    </section>
  )
}
