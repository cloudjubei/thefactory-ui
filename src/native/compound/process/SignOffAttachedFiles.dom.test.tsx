import { cleanup, fireEvent, render } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { TicketUpdateCardFile } from '../../../headless/utils/ticketUpdateTypes'
import SignOffAttachedFiles from './SignOffAttachedFiles'

vi.mock('react-native', () => ({
  View: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  Text: ({ children }: { children?: ReactNode }) => <span>{children}</span>,
}))
vi.mock('../../hooks/useNativeTheme', async () => {
  const tokens = await import('../../../tokens/native')
  return {
    useNativeTheme: () => ({ theme: tokens.nativeLightTheme, status: tokens.nativeLightStatus }),
  }
})
vi.mock('./SignOffAttachmentAdd', () => ({ default: () => <i>add</i> }))
vi.mock('./SignOffAttachment', () => ({
  default: ({
    file,
    onRemove,
    uncited,
  }: {
    file: TicketUpdateCardFile
    onRemove?: () => void
    uncited?: boolean
  }) => (
    <figure aria-label={file.name}>
      {onRemove ? <button onClick={onRemove}>{`remove ${file.name}`}</button> : null}
      {uncited ? <span>{`uncited ${file.name}`}</span> : null}
    </figure>
  ),
}))

afterEach(cleanup)

const file = (name: string): TicketUpdateCardFile => ({
  key: name,
  name,
  projectId: 'p1',
  evidenceId: `ev-${name}`,
  link: { kind: 'evidence', projectId: 'p1', evidenceId: `ev-${name}` },
  kind: 'image',
})

describe('native SignOffAttachedFiles', () => {
  it('each file is one sign-off attachment, the uncited flagged, Remove handed to each', () => {
    const remove = vi.fn()
    const view = render(
      <SignOffAttachedFiles
        attachments={{ label: 'Attached', files: [file('a.png'), file('b.png')] }}
        onRemove={remove}
        uncited={new Set(['ev-b.png'])}
      />,
    )
    expect(view.getByText('Attached')).toBeTruthy()
    expect(view.getByText('uncited b.png')).toBeTruthy()
    expect(view.queryByText('uncited a.png')).toBeNull()
    fireEvent.click(view.getByText('remove a.png'))
    expect(remove).toHaveBeenCalledWith(file('a.png'))
  })

  it('shows one being attached at once and drops one being taken out', () => {
    const view = render(
      <SignOffAttachedFiles
        attachments={{ label: 'Attached', files: [file('a.png')] }}
        attaching={[file('c.png')]}
        removing={new Set(['ev-a.png'])}
      />,
    )
    expect(view.queryByLabelText('a.png')).toBeNull()
    expect(view.getByLabelText('c.png')).toBeTruthy()
    expect(view.queryByText(/^remove /)).toBeNull()
  })

  it('with nothing attached and no Add, shows nothing', () => {
    const view = render(<SignOffAttachedFiles attachments={{ label: 'Attached', files: [] }} />)
    expect(view.container.textContent).toBe('')
  })
})
