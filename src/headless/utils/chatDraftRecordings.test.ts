import { describe, expect, it } from 'vitest'
import type { ChatRecordingRef } from 'thefactory-tools/types'
import { draftRecordingsOf, mergeDraftRecordings } from './chatDraftRecordings'

const ref = (name: string): ChatRecordingRef => ({
  clip: `.factory/attachments/c/${name}.webm`,
  bundle: `.factory/attachments/c/${name}.webm.recording`,
  streams: ['video', 'console'],
  ticked: ['video'],
})

describe('draftRecordingsOf', () => {
  it('keeps the refs a stored draft holds', () => {
    expect(draftRecordingsOf([ref('a'), ref('b')])).toEqual([ref('a'), ref('b')])
  })

  it('drops what is not a ref, and reads anything else as none', () => {
    expect(draftRecordingsOf([ref('a'), { bundle: 1 }, 'x', null])).toEqual([ref('a')])
    expect(draftRecordingsOf(undefined)).toEqual([])
    expect(draftRecordingsOf({})).toEqual([])
  })
})

describe('mergeDraftRecordings', () => {
  it('keeps the first list, then refs of the second with other bundles', () => {
    expect(mergeDraftRecordings([ref('a')], [ref('a'), ref('b')])).toEqual([ref('a'), ref('b')])
  })

  it('takes missing lists as empty', () => {
    expect(mergeDraftRecordings(undefined, [ref('b')])).toEqual([ref('b')])
    expect(mergeDraftRecordings(undefined, undefined)).toEqual([])
  })
})
