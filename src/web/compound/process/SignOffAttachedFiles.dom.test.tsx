import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { TicketUpdateCardFile } from '../../../headless/utils/ticketUpdateTypes'
import SignOffAttachedFiles from './SignOffAttachedFiles'

vi.mock('./SignOffAttachmentAdd', () => ({ default: () => <i>add</i> }))
vi.mock('./SignOffAttachment', () => ({
  default: ({ file, uncited }: { file: TicketUpdateCardFile; uncited?: boolean }) => (
    <figure aria-label={file.name}>{uncited ? <span>{`uncited ${file.name}`}</span> : null}</figure>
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

describe('web SignOffAttachedFiles', () => {
  it('each file is one sign-off attachment, the uncited flagged, none with Remove', () => {
    render(
      <SignOffAttachedFiles
        attachments={{ label: 'Attached', files: [file('a.png'), file('b.png')] }}
        uncited={new Set(['ev-b.png'])}
        add={{ filed: [], onAttach: vi.fn() }}
      />,
    )
    expect(screen.getByText('Attached')).toBeTruthy()
    expect(screen.getByText('uncited b.png')).toBeTruthy()
    expect(screen.queryByText('uncited a.png')).toBeNull()
    expect(screen.getByText('add')).toBeTruthy()
    expect(screen.queryByText(/^remove /)).toBeNull()
  })

  it('shows one being attached at once and drops one being taken out', () => {
    render(
      <SignOffAttachedFiles
        attachments={{ label: 'Attached', files: [file('a.png')] }}
        attaching={[file('c.png')]}
        removing={new Set(['ev-a.png'])}
      />,
    )
    expect(screen.queryByLabelText('a.png')).toBeNull()
    expect(screen.getByLabelText('c.png')).toBeTruthy()
    expect(screen.queryByText(/^remove /)).toBeNull()
  })

  it('with nothing attached and no Add, shows nothing', () => {
    const view = render(<SignOffAttachedFiles attachments={{ label: 'Attached', files: [] }} />)
    expect(view.container.textContent).toBe('')
  })
})
