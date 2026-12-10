import { describe, expect, it } from 'vitest'

import {
  addableAttachments,
  attachmentCitation,
  joinSignOffMessage,
  splitSignOffMessage,
  uncitedAttachments,
  withAttachmentCited,
  withSignOffWords,
} from './signOffMessage'

const A = '00000000-0000-4000-8000-00000000000a'
const B = '00000000-0000-4000-8000-00000000000b'
const C = '00000000-0000-4000-8000-00000000000c'
const cite = (id: string, project = 'web') => `\`&${project}/evidence/${id}\``

describe('splitSignOffMessage', () => {
  it('splits the words from the trailing block of citations, keeping each item once in order', () => {
    const text = `Proof: before ${cite(A)} and after.\n\n${cite(B)}\n${cite(A)}\n${cite(C)}`
    const parts = splitSignOffMessage(text)
    expect(parts.words).toBe(`Proof: before ${cite(A)} and after.`)
    expect(parts.citations.map((c) => c.evidenceId)).toEqual([A, B, C])
    expect([...parts.citedInWords]).toEqual([A])
  })

  it('reads a message with no block as all words, its inline citations its attachments', () => {
    const text = `• Live ${cite(A)} ${cite(B)}\nDone`
    const parts = splitSignOffMessage(text)
    expect(parts.words).toBe(text)
    expect(parts.citations.map((c) => c.evidenceId)).toEqual([A, B])
    expect([...parts.citedInWords]).toEqual([A, B])
  })

  it('reads a citation with or without its project, and at a moment, as one item', () => {
    const parts = splitSignOffMessage(`Words\n\n\`&evidence/${A}\`\n\`&web/evidence/${A}@12.5\``)
    expect(parts.citations).toEqual([{ raw: `&evidence/${A}`, evidenceId: A }])
  })

  it('keeps bulleted citation lines in the block, and file names in backticks in the words', () => {
    const parts = splitSignOffMessage(`Attached \`after.png\`\n\n• ${cite(A)}\n- ${cite(B)}`)
    expect(parts.words).toBe('Attached `after.png`')
    expect(parts.citations.map((c) => c.evidenceId)).toEqual([A, B])
  })

  it('reads a message of citations only as no words', () => {
    expect(splitSignOffMessage(`${cite(A)}\n${cite(B)}`).words).toBe('')
  })
})

describe('joinSignOffMessage', () => {
  it('writes the words, then each attachment on its own line', () => {
    const { citations } = splitSignOffMessage(`${cite(A)}\n${cite(B, 'api')}`)
    expect(joinSignOffMessage('Hello\n\n', citations)).toBe(
      `Hello\n\n${cite(A)}\n${cite(B, 'api')}`,
    )
  })

  it('writes only the words when nothing is attached, and only the block when there are no words', () => {
    expect(joinSignOffMessage('Hello', [])).toBe('Hello')
    expect(joinSignOffMessage('', [attachmentCitation({ projectId: 'web', evidenceId: A })])).toBe(
      cite(A),
    )
  })

  it('reads back as it was split', () => {
    const text = `Words ${cite(A)}\n\n${cite(A)}\n${cite(B)}`
    const parts = splitSignOffMessage(text)
    expect(joinSignOffMessage(parts.words, parts.citations)).toBe(text)
  })
})

describe('withSignOffWords', () => {
  it('keeps every attachment when the words lose their citations', () => {
    const text = `• Live ${cite(A)}\n• Past ${cite(B)}`
    expect(withSignOffWords(text, 'Loom + screenshots.')).toBe(
      `Loom + screenshots.\n\n${cite(A)}\n${cite(B)}`,
    )
  })

  it('attaches an item the new words cite, after those already attached', () => {
    expect(withSignOffWords(`Hi\n\n${cite(A)}`, `Hi ${cite(C)}`)).toBe(
      `Hi ${cite(C)}\n\n${cite(A)}\n${cite(C)}`,
    )
  })
})

describe('withAttachmentCited', () => {
  it('adds an item to the block once, keeping the words', () => {
    const citation = attachmentCitation({ projectId: 'web', evidenceId: B })
    const once = withAttachmentCited(`Words\n\n${cite(A)}`, citation)
    expect(once).toBe(`Words\n\n${cite(A)}\n${cite(B)}`)
    expect(withAttachmentCited(once, citation)).toBe(once)
  })

  it('moves a message with inline citations only to words and a block', () => {
    const citation = attachmentCitation({ projectId: 'web', evidenceId: B })
    expect(withAttachmentCited(`Before ${cite(A)}`, citation)).toBe(
      `Before ${cite(A)}\n\n${cite(A)}\n${cite(B)}`,
    )
  })
})

describe('uncitedAttachments', () => {
  it('names each attached item its words neither cite nor name in backticks', () => {
    const text = `Before ${cite(A)}; see \`notes.md\`.\n\n${cite(A)}\n${cite(B)}\n${cite(C)}`
    const files = [
      { evidenceId: A, name: 'a.png' },
      { evidenceId: B, name: 'b.png' },
      { evidenceId: C, name: 'notes.md' },
    ]
    expect([...uncitedAttachments(text, files)]).toEqual([B])
  })

  it('flags every attachment once the words cite none', () => {
    const files = [
      { evidenceId: A, name: 'a.png' },
      { evidenceId: B, name: 'b.png' },
    ]
    expect([...uncitedAttachments(`Loom + screenshots.\n\n${cite(A)}\n${cite(B)}`, files)]).toEqual(
      [A, B],
    )
  })
})

describe('addableAttachments', () => {
  it('offers each filed item with bytes that is not attached, as its tile', () => {
    const filed = [
      {
        evidenceId: A,
        projectId: 'web',
        name: 'a.png',
        mediaType: 'image/png',
        downloadPath: '/a',
      },
      {
        evidenceId: B,
        projectId: 'web',
        name: 'b.webm',
        mediaType: 'video/webm',
        downloadPath: '/b',
      },
      { evidenceId: C, projectId: 'web', name: 'Link', url: 'https://x' },
    ]
    const offered = addableAttachments(filed, [{ evidenceId: A }])
    expect(offered.map((f) => [f.evidenceId, f.kind])).toEqual([[B, 'video']])
  })
})
