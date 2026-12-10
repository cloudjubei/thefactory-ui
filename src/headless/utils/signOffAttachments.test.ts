import { describe, expect, it } from 'vitest'

import type { EvidenceReferenceState } from './evidenceReferenceTypes'
import type { SignOffOutputChipView, SignOffOutputSectionView } from './groupSignOffTypes'
import {
  attachmentPreviewText,
  handoffOutputSection,
  shownAttachments,
  withAttaching,
  signOffAttachmentMedia,
  withoutAttachment,
} from './signOffAttachments'

const SHOT = '00000000-0000-4000-8000-000000000001'
const WALK = '00000000-0000-4000-8000-000000000002'
const shot = { evidenceId: SHOT, name: 'Your week — AFTER.png' }
const walk = { evidenceId: WALK, name: 'Walkthrough.webm' }

describe('withoutAttachment', () => {
  it('drops a citation on a line of its own, flagging nothing', () => {
    const text = `*Proof:*\n• \`&web/evidence/${SHOT}\`\nDone`
    expect(withoutAttachment(text, shot)).toEqual({ text: '*Proof:*\nDone', flagged: [] })
  })

  it('drops every citation of it, with or without its project and at a moment', () => {
    const text = `See \`&evidence/${WALK}\` and \`&web/evidence/${WALK}@12.5\`, twice.\n• \`&web/evidence/${WALK}\``
    expect(withoutAttachment(text, walk)).toEqual({
      text: 'See and, twice.',
      flagged: ['See and, twice.'],
    })
  })

  it('flags a line whose words still speak of it, keeping the others', () => {
    const text = `Before and after \`&web/evidence/${SHOT}\` \`&web/evidence/${WALK}\`, on a phone.`
    expect(withoutAttachment(text, shot)).toEqual({
      text: `Before and after \`&web/evidence/${WALK}\`, on a phone.`,
      flagged: [`Before and after \`&web/evidence/${WALK}\`, on a phone.`],
    })
  })

  it('drops its file name in backticks, whatever the case', () => {
    expect(withoutAttachment('Attached `your week — after.PNG`', shot)).toEqual({
      text: 'Attached',
      flagged: ['Attached'],
    })
  })

  it('leaves text that does not cite it as it is', () => {
    const text = `Attached \`after.png\` and \`&web/evidence/${WALK}\``
    expect(withoutAttachment(text, shot)).toEqual({ text, flagged: [] })
  })
})

describe('signOffAttachmentMedia', () => {
  const ready = (media?: { kind: 'image' | 'video'; url: string }): EvidenceReferenceState =>
    ({
      status: 'ready',
      item: {
        title: 'x',
        ...(media
          ? { media: { ...media, mediaType: 'x', expiresAt: '2999-01-01T00:00:00.000Z' } }
          : {}),
      },
    }) as unknown as EvidenceReferenceState

  it('is loading until the item is read', () => {
    expect(signOffAttachmentMedia({ status: 'loading' })).toEqual({ kind: 'loading' })
  })

  it('gives a picture its URL, with the backend in front of a server-relative one', () => {
    expect(
      signOffAttachmentMedia(ready({ kind: 'image', url: '/m/1' }), 'http://api:7001/'),
    ).toEqual({
      kind: 'image',
      url: 'http://api:7001/m/1',
    })
  })

  it('gives a recording what it plays from, until it runs out', () => {
    expect(signOffAttachmentMedia(ready({ kind: 'video', url: 'https://cdn/v' }))).toEqual({
      kind: 'video',
      source: { url: 'https://cdn/v', expiresAt: '2999-01-01T00:00:00.000Z' },
    })
  })

  it('shows a file with no media, one gone, or one not readable, as a file', () => {
    expect(signOffAttachmentMedia(ready())).toEqual({ kind: 'file' })
    expect(signOffAttachmentMedia({ status: 'gone' })).toEqual({ kind: 'file' })
    expect(signOffAttachmentMedia({ status: 'failed' })).toEqual({ kind: 'file' })
  })
})

describe('handoffOutputSection', () => {
  const section = (key: string, over: Partial<SignOffOutputSectionView> = {}) =>
    ({
      key,
      projectId: 'web',
      written: true,
      loading: false,
      segments: [],
      unfilled: [],
      editable: true,
      ...over,
    }) as SignOffOutputSectionView
  const chip = (label: string, perRepo: boolean, sections: SignOffOutputSectionView[]) =>
    ({
      key: label,
      row: {},
      panel: { label, perRepo, sections, missingPullRequests: [] },
    }) as unknown as SignOffOutputChipView

  it('finds the shared output named, else the only shared one', () => {
    const outputs = [
      chip('PR Text', true, [section('pr')]),
      chip('Slack Message', false, [section('slack')]),
    ]
    expect(handoffOutputSection(outputs, 'Slack Message')?.key).toBe('slack')
    expect(handoffOutputSection(outputs, undefined)?.key).toBe('slack')
  })

  it('finds none when no shared output can be edited', () => {
    expect(
      handoffOutputSection([chip('PR Text', true, [section('pr')])], 'Slack Message'),
    ).toBeUndefined()
    expect(
      handoffOutputSection(
        [chip('Slack Message', false, [section('s', { editable: false })])],
        'Slack Message',
      ),
    ).toBeUndefined()
  })
})

describe('shownAttachments', () => {
  it('leaves out the files being removed', () => {
    expect(shownAttachments([shot, walk], new Set([WALK]))).toEqual([shot])
    expect(shownAttachments([shot, walk], new Set())).toEqual([shot, walk])
  })
})

describe('attachmentPreviewText', () => {
  it('keeps words short enough to read whole as they are', () => {
    expect(attachmentPreviewText('# Notes\n\nAll good.')).toBe('# Notes\n\nAll good.')
  })

  it('cuts long words at the limit, saying more follows', () => {
    const long = 'x'.repeat(30)
    expect(attachmentPreviewText(long, 10)).toBe(`${'x'.repeat(10)}\n…`)
  })
})

describe('withAttaching', () => {
  it('shows the files being attached after those attached, each once, those removed left out', () => {
    const a = { evidenceId: 'a' }
    const b = { evidenceId: 'b' }
    const c = { evidenceId: 'c' }
    expect(withAttaching([a, b], [b, c], new Set(['a']))).toEqual([b, c])
    expect(withAttaching([], [c], new Set())).toEqual([c])
  })
})
