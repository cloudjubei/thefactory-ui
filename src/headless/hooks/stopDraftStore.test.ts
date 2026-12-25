import { describe, expect, it, vi } from 'vitest'

import { StopDraftStore } from './stopDraftStore'

const settled = () => new Promise((done) => setTimeout(done))

const answer = () => {
  let done = (_: boolean) => {}
  let lost = (_: Error) => {}
  const sending = new Promise<boolean>((resolve, reject) => {
    done = resolve
    lost = reject
  })
  const settle = async (how: boolean | Error) => {
    if (typeof how === 'boolean') done(how)
    else lost(how)
    await settled()
  }
  return { sending, settle }
}

const at = (stop: string) => {
  const store = new StopDraftStore()
  store.moved(stop)
  return store
}

describe('StopDraftStore', () => {
  it('keeps open words as unsent once the stop changes, straight on or by way of no stop', () => {
    for (const way of [['b'], [undefined, 'b']]) {
      const store = at('a')
      const heard = vi.fn()
      store.subscribe(heard)
      store.report('note', { words: ' Both sides. ' })
      for (const stop of way) store.moved(stop)
      expect(store.unsent()).toEqual({ why: 'changed', words: 'Both sides.' })
      expect(heard).toHaveBeenCalled()
    }
  })

  it('says a form or question with no words went too, and nothing where nothing was open', () => {
    const store = at('a')
    store.report('confirm', { words: '' })
    store.moved('b')
    expect(store.unsent()).toEqual({ why: 'changed', words: '' })
    const idle = at('a')
    idle.report('note', { words: 'Typed, then cancelled' })
    idle.report('note', undefined)
    idle.moved('b')
    expect(idle.unsent()).toBeUndefined()
  })

  it('says nothing of the same stop read again', () => {
    const store = at('a')
    store.report('note', { words: 'Both sides.' })
    store.moved('a')
    expect(store.unsent()).toBeUndefined()
  })

  it('never calls words that were sent unsent, and puts older ones away with them', async () => {
    const store = at('a')
    store.report('note', { words: 'First' })
    store.moved('b')
    store.report('note', { words: 'Second' })
    store.sent(Promise.resolve(true))
    await settled()
    expect(store.unsent()).toBeUndefined()
    store.moved('c')
    expect(store.unsent()).toBeUndefined()
  })

  it('says nothing when the same stop comes back after its answer went through', async () => {
    const store = at('a')
    store.report('note', { words: 'Both sides.' })
    const { sending, settle } = answer()
    store.sent(sending)
    store.moved(undefined)
    await settle(true)
    store.moved('a')
    expect(store.unsent()).toBeUndefined()
  })

  it('counts words still open as open again once the answer was refused, or they were edited after', async () => {
    const refused = at('a')
    refused.report('note', { words: 'Both sides.' })
    refused.sent(Promise.resolve(false))
    await settled()
    expect(refused.unsent()).toBeUndefined()
    refused.moved('b')
    expect(refused.unsent()).toEqual({ why: 'changed', words: 'Both sides.' })
    const edited = at('a')
    edited.report('note', { words: 'Both' })
    edited.sent(answer().sending)
    edited.report('note', { words: 'Both sides.' })
    edited.moved('b')
    expect(edited.unsent()?.words).toBe('Both sides.')
  })

  it.each([
    ['refused', false],
    ['lost', new Error('offline')],
  ])(
    'gives back words whose field closed as they were sent, once the answer is %s',
    async (_, how) => {
      for (const next of ['a', 'b', undefined]) {
        const store = at('a')
        store.report('note', { words: 'Both sides.' })
        const { sending, settle } = answer()
        store.sent(sending)
        store.report('note', undefined)
        expect(store.unsent()).toBeUndefined()
        if (next !== 'a') store.moved(next)
        await settle(how)
        expect(store.unsent()).toEqual({ why: 'refused', words: 'Both sides.' })
      }
    },
  )

  it('gives a form back as it was to the same stop alone, once, and puts the words away with it', async () => {
    const store = at('a')
    const form = { name: 'split', value: { title: 'Print', points: [1] } }
    store.report('one', { words: 'Print', form })
    const { sending, settle } = answer()
    store.sent(sending)
    store.report('one', undefined)
    expect(store.formBack('split', 'a')).toBe(form.value)
    await settle(false)
    expect(store.formBack('split', 'a')).toBe(form.value)
    expect(store.formBack('note', 'a')).toBeUndefined()
    store.report('two', { words: 'Print', form })
    expect(store.unsent()).toBeUndefined()
    store.report('two', undefined)
    expect(store.formBack('split', 'a')).toBeUndefined()
  })

  it('never gives a form back to another stop, or after it was sent', async () => {
    const form = { name: 'split', value: 1 }
    const moved = at('a')
    moved.report('one', { words: 'Print', form })
    moved.sent(Promise.resolve(false))
    moved.report('one', undefined)
    await settled()
    moved.moved('b')
    expect(moved.formBack('split', 'b')).toBeUndefined()
    expect(moved.formBack('split', 'a')).toBeUndefined()
    const sent = at('a')
    sent.report('one', { words: 'Print', form })
    sent.sent(Promise.resolve(true))
    sent.report('one', undefined)
    await settled()
    expect(sent.formBack('split', 'a')).toBeUndefined()
  })

  it('names the feature words came from at another one’s stop, and starts no note there with them', () => {
    const store = new StopDraftStore()
    const menu = { id: 'r1', label: 'The menu' }
    store.moved('a', menu)
    store.report('note', { words: 'Both sides.' })
    store.moved(undefined)
    expect(store.unsent()).toEqual({ why: 'changed', words: 'Both sides.' })
    store.moved('b', { id: 'r2', label: 'The guide' })
    expect(store.unsent()).toEqual({ why: 'changed', words: 'Both sides.', from: 'The menu' })
    expect(store.toStartWith()).toBe('')
    store.moved('c', menu)
    expect(store.unsent()).toEqual({ why: 'changed', words: 'Both sides.' })
    expect(store.toStartWith()).toBe('Both sides.')
  })

  it('keeps words in view while something else that only contains them is typed', () => {
    const store = at('a')
    store.report('note', { words: 'ok' })
    store.moved('b')
    store.report('note', { words: 'It looks fine.' })
    expect(store.unsent()?.words).toBe('ok')
    store.report('note', { words: 'More.\n\nok' })
    expect(store.unsent()).toBeUndefined()
  })

  it('keeps words over several changes, once each, until they are put away', () => {
    const store = at('a')
    store.report('note', { words: 'One' })
    store.moved('b')
    store.report('note', { words: 'Two' })
    store.report('title', { words: 'One' })
    store.moved('c')
    expect(store.unsent()?.words).toBe('Two\n\nOne')
    store.moved('d')
    expect(store.unsent()?.words).toBe('Two\n\nOne')
    store.drop()
    expect(store.unsent()).toBeUndefined()
  })
})
