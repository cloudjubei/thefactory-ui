import { describe, expect, it } from 'vitest'

import { attachmentCitation } from './signOffMessage'
import { SignOffRemovalQueue } from './signOffRemovalQueue'

const A = '00000000-0000-4000-8000-00000000000a'
const B = '00000000-0000-4000-8000-00000000000b'
const C = '00000000-0000-4000-8000-00000000000c'
const file = (evidenceId: string, name = `${evidenceId}.png`) => ({ evidenceId, name })
const TEXT = [
  '*Proof:*',
  `• Before and after \`&web/evidence/${A}\` \`&web/evidence/${B}\``,
  `• \`&web/evidence/${C}\``,
  'Done',
].join('\n')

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

describe('SignOffRemovalQueue', () => {
  it('saves each removal once the one before it is saved, each on top of the last', async () => {
    const s = saver()
    const queue = new SignOffRemovalQueue(s.save, () => TEXT)
    const first = queue.remove(file(C))
    const second = queue.remove(file(A))
    await s.settle()
    expect(await first).toEqual({ saved: true, flagged: [] })
    expect(await second).toEqual({
      saved: true,
      flagged: [`• Before and after \`&web/evidence/${B}\``],
    })
    expect(s.saved).toEqual([
      ['*Proof:*', `• Before and after \`&web/evidence/${A}\` \`&web/evidence/${B}\``, 'Done'].join(
        '\n',
      ),
      ['*Proof:*', `• Before and after \`&web/evidence/${B}\``, 'Done'].join('\n'),
    ])
  })

  it('saves a removal whose line keeps words, naming that line', async () => {
    const s = saver()
    const queue = new SignOffRemovalQueue(s.save, () => TEXT)
    const done = queue.remove(file(B))
    await s.settle()
    expect(await done).toEqual({
      saved: true,
      flagged: [`• Before and after \`&web/evidence/${A}\``],
    })
    expect(s.saved).toHaveLength(1)
  })

  it('goes on from the last text saved when one fails, the failed one kept in', async () => {
    const s = saver([false, true])
    const queue = new SignOffRemovalQueue(s.save, () => TEXT)
    const failed = queue.remove(file(C))
    const next = queue.remove(file(A))
    await s.settle()
    expect((await failed).saved).toBe(false)
    expect((await next).saved).toBe(true)
    expect(s.saved).toEqual([
      [
        '*Proof:*',
        `• Before and after \`&web/evidence/${B}\``,
        `• \`&web/evidence/${C}\``,
        'Done',
      ].join('\n'),
    ])
  })

  it('reads the message afresh once everything queued is saved', async () => {
    const s = saver()
    let written = TEXT
    const queue = new SignOffRemovalQueue(s.save, () => written)
    const first = queue.remove(file(C))
    await s.settle()
    await first
    written = 'Something else entirely'
    const second = queue.remove(file(A))
    await s.settle()
    await second
    expect(s.saved.at(-1)).toBe('Something else entirely')
  })

  it('attaches an item at once, in the block, and a removal after it builds on it', async () => {
    const s = saver()
    const queue = new SignOffRemovalQueue(s.save, () => TEXT)
    const D = '00000000-0000-4000-8000-00000000000d'
    const added = queue.attach(attachmentCitation({ projectId: 'web', evidenceId: D }))
    const removed = queue.remove(file(C))
    await s.settle()
    expect(await added).toEqual({ saved: true, flagged: [] })
    expect(await removed).toEqual({ saved: true, flagged: [] })
    expect(s.saved[0]).toContain(`\`&web/evidence/${D}\``)
    expect(s.saved[1]).toContain(`\`&web/evidence/${D}\``)
    expect(s.saved[1]).not.toContain(C)
    expect(s.saved[1].split('\n\n')[0]).toBe(
      ['*Proof:*', `• Before and after \`&web/evidence/${A}\` \`&web/evidence/${B}\``, 'Done'].join(
        '\n',
      ),
    )
  })
})
