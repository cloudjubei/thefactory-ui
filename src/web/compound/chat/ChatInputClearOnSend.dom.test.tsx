import type { ReactNode } from 'react'
import { useState } from 'react'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import ChatInput from './ChatInput'

vi.stubGlobal(
  'ResizeObserver',
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
)
vi.mock('../files/FileMentionsTextarea', () => ({
  default: ({ value, placeholder }: { value?: string; placeholder?: string }) => (
    <textarea aria-label="Message input" placeholder={placeholder} value={value} readOnly />
  ),
}))
vi.mock('../../primitives/Tooltip', () => ({
  default: ({ children }: { children: ReactNode }) => children,
}))

afterEach(cleanup)

type Sent = boolean | void

function Composer({
  onSend,
  start,
}: {
  onSend: () => Promise<Sent>
  start: { value: string; attachments: string[] }
}) {
  const [value, setValue] = useState(start.value)
  const [attachments, setAttachments] = useState(start.attachments)
  return (
    <>
      <output data-testid="draft">{JSON.stringify({ value, attachments })}</output>
      <button
        type="button"
        onClick={() => {
          setValue('Wait')
          setAttachments(['.factory/attachments/new.png'])
        }}
      >
        meanwhile
      </button>
      <ChatInput
        value={value}
        onChange={setValue}
        attachments={attachments}
        onChangeAttachments={setAttachments}
        onSend={onSend}
        clearOnSend
      />
    </>
  )
}

function deferred() {
  let resolve!: (sent: Sent) => void
  const promise = new Promise<Sent>((r) => {
    resolve = r
  })
  return { promise, resolve }
}

const draftOf = (view: ReturnType<typeof render>) =>
  JSON.parse(view.getByTestId('draft').textContent ?? '{}')

describe('ChatInput clearing on send, without app notes', () => {
  const START = { value: 'Ship it', attachments: ['.factory/attachments/plan.pdf'] }

  it('empties at once and stays empty once the message is taken', async () => {
    const taken = deferred()
    const view = render(<Composer onSend={() => taken.promise} start={START} />)
    fireEvent.click(view.getByLabelText('Send message'))
    expect(draftOf(view)).toEqual({ value: '', attachments: [] })
    await act(async () => taken.resolve(true))
    expect(draftOf(view)).toEqual({ value: '', attachments: [] })
  })

  it('leaves a refused message to whoever took it, as its host puts it back', async () => {
    const refused = deferred()
    const view = render(<Composer onSend={() => refused.promise} start={START} />)
    fireEvent.click(view.getByLabelText('Send message'))
    fireEvent.click(view.getByText('meanwhile'))
    await act(async () => refused.resolve(false))
    expect(draftOf(view)).toEqual({ value: 'Wait', attachments: ['.factory/attachments/new.png'] })
  })

  it('leaves the draft to the host when it does not clear on send', async () => {
    const onChange = vi.fn()
    const view = render(
      <ChatInput
        value="Ship it"
        onChange={onChange}
        attachments={START.attachments}
        onChangeAttachments={onChange}
        onSend={() => Promise.resolve(false)}
      />,
    )
    await act(async () => {
      fireEvent.click(view.getByLabelText('Send message'))
    })
    expect(onChange).not.toHaveBeenCalled()
  })
})
