import { describe, expect, it } from 'vitest'
import {
  attachedHtmlFrameMessage,
  attachedHtmlFrameStart,
  attachedHtmlNoteSource,
  attachedHtmlOnFile,
  nextAttachedHtmlFrame,
} from './attachedHtmlFrame'
import type { AppNoteAttachmentSource } from './appNotesTypes'

const SERVED = 'http://localhost:7001/api/v1/chat-attachments/media?file=a&sig=1'
const FILE: AppNoteAttachmentSource = { kind: 'attachment', file: 'a/landing.html', media: 'html' }
const report = (url: string) => ({ type: 'overseer:attachment.location', payload: { url } })

describe('the attached HTML frame', () => {
  it('is on the file as it loads and while it reports the served address or a # within it', () => {
    let state = attachedHtmlFrameStart(SERVED)
    expect(attachedHtmlOnFile(state)).toBe(true)
    state = nextAttachedHtmlFrame(state, { type: 'message', data: report(SERVED) })
    state = nextAttachedHtmlFrame(state, { type: 'load' })
    expect(attachedHtmlOnFile(state)).toBe(true)
    state = nextAttachedHtmlFrame(state, {
      type: 'message',
      data: JSON.stringify(report(`${SERVED}#pricing`)),
    })
    expect(attachedHtmlOnFile(state)).toBe(true)
    expect(attachedHtmlNoteSource(state, FILE)).toBe(FILE)
  })

  it('has left the file when it reports another address, as a website note with that address', () => {
    const state = nextAttachedHtmlFrame(attachedHtmlFrameStart(SERVED), {
      type: 'message',
      data: report('https://acme.dev/signup'),
    })
    expect(attachedHtmlOnFile(state)).toBe(false)
    expect(attachedHtmlNoteSource(state, FILE)).toEqual({
      kind: 'website',
      url: 'https://acme.dev/signup',
    })
  })

  it('has left the file when a page loads with no report, as a website note with no address', () => {
    let state = nextAttachedHtmlFrame(attachedHtmlFrameStart(SERVED), {
      type: 'message',
      data: report(SERVED),
    })
    state = nextAttachedHtmlFrame(state, { type: 'load' })
    state = nextAttachedHtmlFrame(state, { type: 'load' })
    expect(attachedHtmlOnFile(state)).toBe(false)
    expect(attachedHtmlNoteSource(state, FILE)).toEqual({ kind: 'website' })
    state = nextAttachedHtmlFrame(state, { type: 'message', data: report(SERVED) })
    expect(attachedHtmlOnFile(state)).toBe(true)
  })

  it('drops every message but the frame’s own notices', () => {
    const state = attachedHtmlFrameStart(SERVED)
    for (const data of [
      { type: 'overseer:settings.get', id: '1' },
      { type: 'overseer:attachment.location', id: 'x', payload: { url: 'https://evil.dev' } },
      'not json',
      { type: 'overseer:attachment.location', payload: { url: 3 } },
    ])
      expect(nextAttachedHtmlFrame(state, { type: 'message', data })).toBe(state)
    expect(
      attachedHtmlFrameMessage({ type: 'overseer:pick.selected', payload: { selector: '#a' } }),
    ).toEqual({
      type: 'overseer:pick.selected',
      payload: { selector: '#a' },
    })
    expect(attachedHtmlFrameMessage({ type: 'overseer:data.get', id: '1' })).toBeUndefined()
  })
})
