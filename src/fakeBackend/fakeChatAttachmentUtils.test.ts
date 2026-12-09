import { describe, expect, it } from 'vitest'
import {
  fakeChatKeyOf,
  fakeKeptName,
  fakeRecordingManifestErrors,
  fakeRecordingStreamsOf,
} from './fakeChatAttachmentUtils'

const MANIFEST = {
  v: 1,
  source: { kind: 'overseer', path: '/', title: 'Home' },
  client: { app: 'web' },
  streams: { console: {}, video: {} },
  ticked: ['video'],
}

describe('fakeChatKeyOf', () => {
  it('keys a chat by what names it, whatever the order of its fields', () => {
    expect(fakeChatKeyOf({ type: 'PROJECT', projectId: 'p1' })).toBe(
      fakeChatKeyOf({ projectId: 'p1', type: 'PROJECT' }),
    )
    expect(fakeChatKeyOf({ type: 'PROJECT', projectId: 'p1' })).not.toBe(
      fakeChatKeyOf({ type: 'PROJECT', projectId: 'p2' }),
    )
  })
})

describe('fakeKeptName', () => {
  it('keeps a plain name as it is', () => {
    expect(fakeKeptName('recording-1.webm')).toBe('recording-1.webm')
  })

  it('turns what a kept path may not hold into dashes, and drops leading dots', () => {
    expect(fakeKeptName(' my shot?#1%.png ')).toBe('my-shot-1-.png')
    expect(fakeKeptName('../a/b.png')).toBe('a-b.png')
  })

  it('answers nothing for a name that holds nothing', () => {
    expect(fakeKeptName('  ')).toBe('')
  })
})

describe('fakeRecordingManifestErrors', () => {
  it('finds nothing wrong with a manifest the recorder makes', () => {
    expect(fakeRecordingManifestErrors(MANIFEST)).toEqual([])
  })

  it('names each part that is wrong', () => {
    expect(fakeRecordingManifestErrors(null)).toEqual(['RecordingManifest must be an object'])
    expect(
      fakeRecordingManifestErrors({ v: 2, source: 'x', streams: { sound: {} }, ticked: ['x'] }),
    ).toEqual([
      'RecordingManifest.v must be 1',
      'RecordingManifest.source must be an object',
      'RecordingManifest.client must be an object',
      'RecordingManifest.streams.sound is no stream',
      'RecordingManifest.ticked must be a list of streams',
    ])
    expect(fakeRecordingManifestErrors({ ...MANIFEST, streams: [] })).toEqual([
      'RecordingManifest.streams must be an object',
    ])
  })
})

describe('fakeRecordingStreamsOf', () => {
  it('lists the streams a manifest holds in the recorder’s order', () => {
    expect(fakeRecordingStreamsOf(MANIFEST.streams)).toEqual(['video', 'console'])
  })
})
