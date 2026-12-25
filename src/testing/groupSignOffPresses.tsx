import type { ComponentType } from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'

import { groupSignOffScreen, PARK_NOTE_COPY, STOP_DRAFT_COPY } from '../headless'
import { GROUP_SIGN_OFF_CHOICE_TEXT } from '../headless/utils/groupSignOffConstants'
import { DECIDING, DOCUMENTS } from './groupSignOffPressesConstants'
import type { GroupSignOffBoardProps } from './groupSignOffPressesTypes'

const spinning = () =>
  screen
    .getAllByRole('button')
    .filter((b) => b.querySelector('[role="status"],[role="progressbar"]'))
    .map((b) => b.textContent)

/** A group's sign-off names the decision on its way, on its button and in words: the same on web and native. */
export function groupSignOffPresses(Board: ComponentType<GroupSignOffBoardProps>): void {
  const refused = vi.fn(async () => false)
  const board = (over: Partial<GroupSignOffBoardProps> = {}) => (
    <Board
      screen={groupSignOffScreen(DECIDING, DOCUMENTS, (id) => id)}
      outputs={[]}
      outputActions={{
        startEdit: vi.fn(),
        changeDraft: vi.fn(),
        cancelEdit: vi.fn(),
        saveDraft: refused,
        keepEdit: refused,
        rewrite: refused,
      }}
      onDecide={refused}
      onComplete={refused}
      onRetry={refused}
      onOpenRun={vi.fn()}
      renderEvidence={() => null}
      {...over}
    />
  )

  it('shows which decision is on its way', () => {
    render(board({ acting: 'approve' }))
    expect(spinning()).toEqual([expect.stringContaining('Approve')])
    expect(screen.getAllByText('Approving…')).toHaveLength(1)
  })

  it('shows a request for changes on its way where it was written, and sends it once', () => {
    const onDecide = vi.fn(() => new Promise<boolean>(() => {}))
    const { rerender } = render(board({ onDecide }))
    const send = () => screen.getByRole('button', { name: new RegExp(PARK_NOTE_COPY.submitLabel) })
    fireEvent.click(screen.getByRole('button', { name: 'Request changes' }))
    fireEvent.change(screen.getByLabelText(PARK_NOTE_COPY.prompt), {
      target: { value: 'Print both sides.' },
    })
    expect(screen.queryByText('Sending it back…')).toBeNull()
    fireEvent.click(send())
    expect(onDecide).toHaveBeenCalledWith(
      expect.objectContaining({ choice: 'request-changes', note: 'Print both sides.' }),
    )
    rerender(board({ onDecide, acting: 'request-changes' }))
    expect(screen.getAllByText('Sending it back…')).toHaveLength(1)
    expect(spinning()).toEqual([expect.stringContaining(PARK_NOTE_COPY.submitLabel)])
    fireEvent.click(send())
    expect(onDecide).toHaveBeenCalledTimes(1)
  })

  it('holds a request for changes while something else is on its way, without calling it sent', () => {
    const onDecide = vi.fn(async () => false)
    const { rerender } = render(board({ onDecide }))
    fireEvent.click(screen.getByRole('button', { name: 'Request changes' }))
    rerender(board({ onDecide, acting: 'bring-in-pushed' }))
    fireEvent.click(screen.getByRole('button', { name: PARK_NOTE_COPY.submitLabel }))
    expect(onDecide).not.toHaveBeenCalled()
    expect(spinning()).toEqual([])
  })

  const working = { ...DECIDING, canDecide: false, status: 'running' as const }
  const asked = async (ok: boolean) => {
    let end = (_: boolean) => {}
    const onDecide = vi.fn(() => new Promise<boolean>((resolve) => (end = resolve)))
    const { rerender } = render(board({ onDecide }))
    const show = (data: typeof DECIDING) =>
      rerender(board({ onDecide, screen: groupSignOffScreen(data, DOCUMENTS, (id) => id) }))
    fireEvent.click(screen.getByRole('button', { name: 'Request changes' }))
    fireEvent.change(screen.getByLabelText(PARK_NOTE_COPY.prompt), {
      target: { value: 'Print both sides.' },
    })
    fireEvent.click(screen.getByRole('button', { name: PARK_NOTE_COPY.submitLabel }))
    show(working)
    expect(document.body.textContent).not.toContain('Print both sides.')
    await act(async () => end(ok))
    show(DECIDING)
    return document.body.textContent
  }

  it('says nothing when the group is back at the same sign-off after a request for changes went through', async () => {
    const text = await asked(true)
    expect(text).not.toContain('Print both sides.')
    expect(text).not.toContain('not sent')
  })

  it('names the sign-offs the person saw with each decision', () => {
    const onDecide = vi.fn(() => new Promise<boolean>(() => {}))
    const held = (parkedAt: number) =>
      groupSignOffScreen(
        { ...DECIDING, repos: DECIDING.repos.map((repo) => ({ ...repo, parkedAt })) },
        DOCUMENTS,
        (id) => id,
      )
    const { rerender } = render(board({ onDecide, screen: held(5) }))
    fireEvent.click(screen.getByRole('button', { name: 'Request changes' }))
    fireEvent.change(screen.getByLabelText(PARK_NOTE_COPY.prompt), {
      target: { value: 'Print both sides.' },
    })
    rerender(board({ onDecide, screen: held(9) }))
    expect(screen.queryByLabelText(PARK_NOTE_COPY.prompt)).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Request changes' }))
    fireEvent.click(screen.getByRole('button', { name: PARK_NOTE_COPY.submitLabel }))
    expect(onDecide).toHaveBeenLastCalledWith(
      expect.objectContaining({ choice: 'request-changes', stops: { menu: 9 } }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    fireEvent.click(screen.getByRole('button', { name: 'Approve' }))
    expect(onDecide).toHaveBeenLastCalledWith({ choice: 'approve', stops: { menu: 9 } })
  })

  it('gives back a request for changes refused after the group moved on', async () => {
    const text = await asked(false)
    expect(text).toContain(STOP_DRAFT_COPY.refused)
    expect(text).toContain('Print both sides.')
  })

  it('keeps a request for changes the host refused, open where it was', async () => {
    const onDecide = vi.fn(async () => false)
    render(board({ onDecide }))
    fireEvent.click(screen.getByRole('button', { name: 'Request changes' }))
    const field = () => screen.getByLabelText(PARK_NOTE_COPY.prompt) as HTMLTextAreaElement
    fireEvent.change(field(), { target: { value: 'Print both sides.' } })
    await act(async () =>
      fireEvent.click(screen.getByRole('button', { name: PARK_NOTE_COPY.submitLabel })),
    )
    expect(field().value).toBe('Print both sides.')
  })

  it('closes what is open once the group’s sign-off is another, and keeps the words in view', () => {
    const onDecide = vi.fn(async () => false)
    const runBy = (runId: string) =>
      groupSignOffScreen(
        { ...DECIDING, repos: DECIDING.repos.map((repo) => ({ ...repo, runId })) },
        DOCUMENTS,
        (id) => id,
      )
    const { rerender } = render(board({ onDecide }))
    fireEvent.click(screen.getByRole('button', { name: 'Request changes' }))
    fireEvent.change(screen.getByLabelText(PARK_NOTE_COPY.prompt), {
      target: { value: 'Print both sides.' },
    })
    rerender(board({ onDecide, screen: runBy('run-menu-2') }))
    expect(screen.queryByLabelText(PARK_NOTE_COPY.prompt)).toBeNull()
    expect(document.body.textContent).toContain(STOP_DRAFT_COPY.changed)
    expect(document.body.textContent).toContain('Print both sides.')
    fireEvent.click(screen.getByRole('button', { name: 'Reject' }))
    const confirm = () =>
      screen.queryByRole('button', { name: GROUP_SIGN_OFF_CHOICE_TEXT.rejectConfirmLabel })
    expect(confirm()).not.toBeNull()
    rerender(board({ onDecide, screen: runBy('run-menu-3') }))
    expect(confirm()).toBeNull()
    rerender(board({ onDecide }))
    expect(screen.queryByLabelText(PARK_NOTE_COPY.prompt)).toBeNull()
    expect(onDecide).not.toHaveBeenCalled()
  })
}
