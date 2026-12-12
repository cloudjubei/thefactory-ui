import { describe, expect, it } from 'vitest'

import { attachmentCitation } from './signOffMessage'
import { SignOffAttachQueue } from './signOffAttachQueue'

const A = '00000000-0000-4000-8000-00000000000a'
const B = '00000000-0000-4000-8000-00000000000b'
const C = '00000000-0000-4000-8000-00000000000c'
const cite = (evidenceId: string) => attachmentCitation({ projectId: 'web', evidenceId })
const TEXT = ['*Proof:*', 'Done', '', `\`&web/evidence/${A}\``].join('\n')

function saver(results: boolean[] = []) {
  const saved: string[] = []
  let release: (() => void)[] = []
  const save = (text: string) =>
    new Promise<boolean>((resolve) => {
      release.push(() => {
        const ok = results.shift() ?? true
        if (ok) saved.push(text)
        resolve(ok)
      })
    })
  const settle = async () => {
    for (let tick = 0; tick < 20; tick++) {
      await new Promise((r) => setTimeout(r, 0))
      const next = release
      release = []
      next.forEach((go) => go())
    }
  }
  return { save, saved, settle }
}

describe('SignOffAttachQueue', () => {
  it('saves each attachment once the one before it is saved, each on top of the last', async () => {
    const s = saver()
    const queue = new SignOffAttachQueue(s.save, () => TEXT)
    const first = queue.attach(cite(B))
    const second = queue.attach(cite(C))
    await s.settle()
    expect([await first, await second]).toEqual([true, true])
    expect(s.saved).toEqual([
      `${TEXT}\n\`&web/evidence/${B}\``,
      `${TEXT}\n\`&web/evidence/${B}\`\n\`&web/evidence/${C}\``,
    ])
  })

  it('goes on from the last text saved when one fails, the failed one left out', async () => {
    const s = saver([false, true])
    const queue = new SignOffAttachQueue(s.save, () => TEXT)
    const failed = queue.attach(cite(B))
    const next = queue.attach(cite(C))
    await s.settle()
    expect([await failed, await next]).toEqual([false, true])
    expect(s.saved).toEqual([`${TEXT}\n\`&web/evidence/${C}\``])
  })

  it('reads the message afresh once everything queued is saved', async () => {
    const s = saver()
    let written = TEXT
    const queue = new SignOffAttachQueue(s.save, () => written)
    const first = queue.attach(cite(B))
    await s.settle()
    await first
    written = 'Something else entirely'
    const second = queue.attach(cite(C))
    await s.settle()
    await second
    expect(s.saved.at(-1)).toBe(`Something else entirely\n\n\`&web/evidence/${C}\``)
  })
})
