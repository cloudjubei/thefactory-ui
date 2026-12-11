import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  useAttachmentPointing,
  type AttachmentPointing,
} from '../../../../headless/hooks/useAttachmentPointing'
import type { AppNote } from '../../../../headless/utils/appNotesTypes'
import { attachmentFileOf } from '../../../../headless/utils/attachmentPointing'
import type { AttachmentFile } from '../../../../headless/utils/attachmentPointingTypes'
import AttachmentLinesBody from './AttachmentLinesBody'

const CODE = attachmentFileOf('.factory/attachments/d/0a1b2f-annual.ts')!
const MD = attachmentFileOf('.factory/attachments/d/0a1b2e-pricing-notes.md')!
const MEDIA = { url: 'http://h/media?file=x', expiresAt: '2999-01-01T00:00:00.000Z' }
const CODE_TEXT = ['const a = 1', 'const b = 2', 'const c = 3', 'export { a, b, c }'].join('\n')
const MD_TEXT = ['# Pricing', '', 'Team plan.', '', '## Annual', '', 'Ten months.'].join('\n')

const lines = (id: string, startLine: number, endLine: number, author?: 'agent'): AppNote => ({
  id,
  projectId: '',
  comment: id,
  kind: 'mark',
  targets: [{ kind: 'lines', startLine, endLine }],
  source: { kind: 'attachment', file: CODE.file, media: 'document', title: CODE.title },
  ...(author ? { author } : {}),
})

function Harness({
  attachment,
  notes = [],
  agent = [],
  pointing: on = false,
  text,
  sidebar = false,
  onWhere = vi.fn(),
  spy = () => {},
}: {
  attachment: AttachmentFile
  notes?: AppNote[]
  agent?: AppNote[]
  pointing?: boolean
  text?: string
  sidebar?: boolean
  onWhere?: () => void
  spy?: (pointing: AttachmentPointing) => void
}) {
  const pointing = useAttachmentPointing({
    attachment,
    context: { type: 'GROUP', groupId: 'g' },
    projectId: '',
    notes,
    onChangeNotes: vi.fn(),
    agentReplies: [agent],
    pointing: on,
    fixedMedia: MEDIA,
  })
  spy(pointing)
  return (
    <AttachmentLinesBody
      pointing={pointing}
      url={MEDIA.url}
      where="Lines"
      onWhere={onWhere}
      sidebar={sidebar}
      {...(text !== undefined ? { text } : {})}
    />
  )
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const row = (container: HTMLElement, line: number) =>
  container.querySelector<HTMLElement>(`[data-line="${line}"]`)!

describe('web AttachmentLinesBody', () => {
  it('reads the file’s words from its address, numbered, and tells the lines in view', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ text: async () => CODE_TEXT })),
    )
    const onWhere = vi.fn()
    const { container } = render(<Harness attachment={CODE} onWhere={onWhere} />)
    expect(screen.getByText('Opening the file…')).toBeTruthy()
    await waitFor(() => expect(row(container, 4)).toBeTruthy())
    expect(row(container, 1).textContent).toContain('const a = 1')
    expect(onWhere).toHaveBeenLastCalledWith({ lines: expect.objectContaining({ of: 4 }) })
  })

  it('tints the lines of each note with its number, the agent’s in its colour, and ticks each', () => {
    const { container } = render(
      <Harness
        attachment={CODE}
        text={CODE_TEXT}
        notes={[lines('mine', 1, 2)]}
        agent={[lines('theirs', 4, 4, 'agent')]}
      />,
    )
    expect(row(container, 1).className).toContain('accent-soft-bg')
    expect(row(container, 2).className).toContain('accent-soft-bg')
    expect(row(container, 3).className).not.toContain('soft-bg')
    expect(row(container, 4).className).toContain('status-running-soft-bg')
    expect(screen.getByLabelText('Agent note 1')).toBeTruthy()
    expect(container.querySelector('[data-tick="mine"]')).toBeTruthy()
    expect(container.querySelector('[data-tick="theirs"]')?.className).toContain('status-running')
  })

  it('takes a line when pointing, and shift takes the lines up to another', () => {
    let latest: AttachmentPointing | undefined
    const { container } = render(
      <Harness attachment={CODE} text={CODE_TEXT} pointing spy={(now) => (latest = now)} />,
    )
    fireEvent.click(row(container, 2).querySelector('button')!)
    expect(latest?.draft?.target).toMatchObject({ kind: 'lines', startLine: 2, endLine: 2 })
    fireEvent.click(row(container, 4).querySelector('button')!, { shiftKey: true })
    expect(latest?.draft?.target).toMatchObject({ kind: 'lines', startLine: 2, endLine: 4 })
    expect(row(container, 3).className).toContain('accent-primary')
  })

  it('takes nothing on a press when only reading', () => {
    let latest: AttachmentPointing | undefined
    const { container } = render(
      <Harness attachment={CODE} text={CODE_TEXT} spy={(now) => (latest = now)} />,
    )
    fireEvent.click(row(container, 2).querySelector('button')!)
    expect(latest?.draft).toBeNull()
  })

  it('reads Markdown as a document with its Outline, and names the heading in view', () => {
    const onWhere = vi.fn()
    const { container } = render(
      <Harness attachment={MD} text={MD_TEXT} sidebar onWhere={onWhere} />,
    )
    const outline = screen.getByRole('navigation', { name: 'Outline' })
    expect([...outline.querySelectorAll('button')].map((one) => one.textContent)).toEqual([
      'Pricing',
      'Annual',
    ])
    expect(container.querySelector('article')).toBeTruthy()
    expect(onWhere).toHaveBeenLastCalledWith({ heading: 'Pricing' })
  })
})
