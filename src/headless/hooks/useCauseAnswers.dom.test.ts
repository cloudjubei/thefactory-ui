import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { causeAnsweredLine } from '../utils/causeAnswer'
import type { SupervisorCauseAskView } from '../utils/supervisorCauseAskTypes'
import type { SupervisorAnswerView, SupervisorAskView } from '../utils/supervisorPanelTypes'
import { useCauseAnswers } from './useCauseAnswers'

const cause = {
  key: 'disk',
  count: 2,
  answers: [],
  runs: ['a', 'b'].map((runId) => ({ runId, title: runId, scope: {}, ask: { key: runId } })),
} as unknown as SupervisorCauseAskView
const answer = { choice: 'retry', label: 'Try again' } as SupervisorAnswerView
const movedOn = { isAxiosError: true, response: { status: 409, data: { code: 'stop-moved-on' } } }

const shown = { shown: true, onMissed: vi.fn() }
const mixed = (ask: { key: string }) =>
  ask.key.startsWith('a') ? Promise.resolve() : Promise.reject(movedOn)

describe('useCauseAnswers', () => {
  it('tells the host of a run that missed the answer once the list is gone, and not before', async () => {
    const onMissed = vi.fn()
    const { result, unmount } = renderHook(() =>
      useCauseAnswers([cause], mixed, { shown: true, onMissed }),
    )
    act(() => result.current.answerAll(cause, answer))
    unmount()
    await act(async () => undefined)
    expect(onMissed.mock.calls).toEqual([[{ runId: 'b', title: 'b', scope: {}, why: 'moved-on' }]])
  })

  it('tells the host instead of the card while the list is not in view, never both', async () => {
    const onMissed = vi.fn()
    const { result, rerender } = renderHook(
      ({ inView }) => useCauseAnswers([], mixed, { shown: inView, onMissed }),
      { initialProps: { inView: false } },
    )
    await act(async () => result.current.answerAll(cause, answer))
    expect(onMissed).toHaveBeenCalledTimes(1)
    rerender({ inView: true })
    expect(result.current.cards).toEqual([])
    const stoppedAgain = {
      ...cause,
      runs: cause.runs.map((run) => ({ ...run, ask: { key: `${run.runId}:2` } })),
    } as SupervisorCauseAskView
    await act(async () => result.current.answerAll(stoppedAgain, answer))
    expect(onMissed).toHaveBeenCalledTimes(1)
    expect(result.current.cards[0]?.answered?.missed).toHaveLength(1)
  })

  it('says of an answer for several runs that it is, and lets a refused one for one run go quietly', async () => {
    const onAnswer = vi.fn(() => Promise.reject(new Error('offline')))
    const { result } = renderHook(() => useCauseAnswers([cause], onAnswer, shown))
    const { ask } = cause.runs[0]!
    await act(async () => result.current.answerOne?.(ask, answer))
    expect(onAnswer).toHaveBeenLastCalledWith(ask, answer)
    expect(result.current.cards).toEqual([{ key: 'disk', cause }])
    await act(async () => result.current.answerAll(cause, answer))
    expect(onAnswer).toHaveBeenLastCalledWith(cause.runs[1]!.ask, answer, { together: true })
  })

  it('sends the answer to every run, and says which did not take it once each has answered', async () => {
    const onAnswer = vi.fn((ask: { key: string }) =>
      ask.key === 'a' ? Promise.resolve() : Promise.reject(movedOn),
    )
    const { result, rerender } = renderHook(({ live }) => useCauseAnswers(live, onAnswer, shown), {
      initialProps: { live: [cause] },
    })
    await act(async () => result.current.answerAll(cause, answer))
    expect(onAnswer.mock.calls.map(([ask]) => ask.key)).toEqual(['a', 'b'])
    rerender({ live: [] })
    expect(result.current.cards).toMatchObject([
      { key: 'disk', answered: { label: 'Try again', missed: [{ runId: 'b', why: 'moved-on' }] } },
    ])
  })

  it('still does not ask a run that took the first answer, once the rest was answered again', async () => {
    const three = {
      ...cause,
      count: 3,
      answers: [],
      runs: ['a', 'b', 'c'].map((key) => ({ runId: key, title: key, scope: {}, ask: { key } })),
    } as unknown as SupervisorCauseAskView
    const { result } = renderHook(() =>
      useCauseAnswers(
        [three],
        (ask) => (ask.key === 'a' ? Promise.resolve() : Promise.reject(new Error('Network'))),
        shown,
      ),
    )
    const askedAgain = () => result.current.cards[1]?.cause.runs.map((run) => run.ask.key)
    await act(async () => result.current.answerAll(three, answer))
    expect(askedAgain()).toEqual(['b', 'c'])
    await act(async () => result.current.answerAll(result.current.cards[1]!.cause, answer))
    expect(askedAgain()).toEqual(['b', 'c'])
  })

  it('leaves the list as it is read when the host says nothing of how a run took it', () => {
    const { result, rerender } = renderHook(
      ({ live }) => useCauseAnswers(live, () => undefined, shown),
      {
        initialProps: { live: [cause] },
      },
    )
    act(() => result.current.answerAll(cause, answer))
    expect(result.current.cards).toEqual([{ key: 'disk', cause }])
    rerender({ live: [] })
    expect(result.current.cards).toEqual([])
  })
})

describe('the states a run on a cause is in', () => {
  const causeOf = (...keys: string[]) =>
    ({
      key: 'disk',
      title: '',
      count: keys.length,
      answers: [],
      runs: keys.map((key) => ({ runId: key, title: key, scope: {}, ask: { key } })),
    }) as unknown as SupervisorCauseAskView
  const failure = new Error('offline')

  /** The list of `live`, each answer sent waiting for `reply`. */
  const list = (...live: string[]) => {
    const waiting = new Map<string, { ok: () => void; no: (err: unknown) => void }>()
    const onAnswer = vi.fn(
      ({ key }: { key: string }) =>
        new Promise<void>((ok, no) => void waiting.set(key, { ok, no })),
    )
    const onMissed = vi.fn()
    const hook = renderHook(
      ({ keys, inView }: { keys: string[]; inView: boolean }) =>
        useCauseAnswers(keys.length > 0 ? [causeOf(...keys)] : [], onAnswer, {
          shown: inView,
          onMissed,
        }),
      { initialProps: { keys: live, inView: true } },
    )
    const cards = () => hook.result.current.cards
    const offered = () => cards().find((card) => !card.answered)
    return {
      onAnswer,
      onMissed,
      reread: (...keys: string[]) => hook.rerender({ keys, inView: true }),
      look: (inView: boolean, ...keys: string[]) => hook.rerender({ keys, inView }),
      offered: () => offered()?.cause.runs.map((run) => run.ask.key) ?? [],
      offeredKey: () => offered()?.key,
      /** Each card of an answer: its runs, and the ones it says missed it. */
      sent: () =>
        cards().flatMap(({ cause: { runs }, answered }) =>
          answered
            ? [
                [
                  runs.map((run) => run.runId).join(''),
                  answered.missed.map((m) => `${m.runId}:${m.why}`),
                ],
              ]
            : [],
        ),
      keys: () => cards().map((card) => card.key),
      line: () => {
        const card = cards().find(({ answered }) => answered)
        return card && causeAnsweredLine(card.cause.count, card.answered!)
      },
      all: () => act(() => hook.result.current.answerAll(offered()!.cause, answer)),
      one: (key: string) =>
        act(() => hook.result.current.answerOne!({ key } as SupervisorAskView, answer)),
      reply: (key: string, err?: unknown) =>
        act(async () => (err ? waiting.get(key)!.no(err) : waiting.get(key)!.ok())),
    }
  }

  it('offered, on its way, taken: not offered again however often the list is read', async () => {
    const at = list('a', 'b')
    expect(at.offered()).toEqual(['a', 'b'])
    at.all()
    expect([at.offered(), at.sent()]).toEqual([[], [['ab', []]]])
    at.reread('a', 'b')
    expect(at.offered()).toEqual([])
    await at.reply('a')
    await at.reply('b')
    expect(at.keys()).toEqual([])
    at.reread('b', 'a')
    expect(at.keys()).toEqual([])
  })

  it('keeps each answer that overlaps another, and says what each of them missed', async () => {
    const at = list('a', 'b')
    at.all()
    at.reread('a', 'b', 'd')
    expect(at.offered()).toEqual(['d'])
    at.one('d')
    expect(at.offered()).toEqual([])
    at.reread('a', 'b', 'd', 'e', 'f')
    expect(at.offered()).toEqual(['e', 'f'])
    at.all()
    expect(at.offered()).toEqual([])
    expect(at.sent()).toEqual([
      ['ab', []],
      ['ef', []],
    ])
    expect(new Set(at.keys()).size).toBe(2)
    await at.reply('e')
    await at.reply('f', failure)
    await at.reply('b')
    await at.reply('a', movedOn)
    expect(at.sent()).toEqual([
      ['ab', ['a:moved-on']],
      ['ef', ['f:failed']],
    ])
    expect(at.offered()).toEqual(['f'])
    expect(at.onMissed).not.toHaveBeenCalled()
  })

  it('tells the host of a run an earlier answer missed, after a later one went', async () => {
    const at = list('a', 'b')
    at.all()
    at.reread('a', 'b', 'd', 'e')
    at.all()
    at.look(false, 'a', 'b', 'd', 'e')
    await at.reply('a', movedOn)
    await at.reply('b')
    await at.reply('d')
    await at.reply('e')
    expect(at.onMissed.mock.calls.map(([run]) => [run.runId, run.why])).toEqual([['a', 'moved-on']])
    at.look(true)
    expect(at.keys()).toEqual([])
  })

  it('failed, asked again alone, taken: the first answer’s card no longer says it missed', async () => {
    const at = list('a', 'b', 'c')
    at.all()
    await at.reply('a')
    await at.reply('b', movedOn)
    await at.reply('c', failure)
    expect(at.sent()).toEqual([['abc', ['b:moved-on', 'c:failed']]])
    expect(at.offered()).toEqual(['c'])
    at.one('c')
    expect(at.offered()).toEqual([])
    await at.reply('c', failure)
    expect(at.offered()).toEqual(['c'])
    expect(at.sent()).toEqual([['abc', ['b:moved-on', 'c:failed']]])
    at.one('c')
    await at.reply('c')
    at.reread('c')
    expect(at.offered()).toEqual([])
    expect(at.sent()).toEqual([['abc', ['b:moved-on']]])
  })

  it('counts as answered only the runs that took that answer, not one that took another alone', async () => {
    const at = list('a', 'b', 'u')
    at.all()
    expect(at.line()).toBe('Answered for all 3 runs: Try again.')
    await at.reply('a')
    await at.reply('b', failure)
    await at.reply('u', movedOn)
    expect(at.line()).toBe('Answered for 1 of 3 runs: Try again.')
    at.one('b')
    expect(at.line()).toBe('Answered for 1 of 3 runs: Try again.')
    await at.reply('b')
    expect(at.line()).toBe('Answered for 1 of 3 runs: Try again.')
  })

  it('offers a run answered alone at once no more, and again when it did not go through', async () => {
    const at = list('a', 'b', 'c')
    const key = at.offeredKey()
    at.one('a')
    expect(at.offered()).toEqual(['b', 'c'])
    expect(at.offeredKey()).toBe(key)
    at.one('a')
    expect(at.onAnswer).toHaveBeenCalledTimes(1)
    await at.reply('a', failure)
    expect(at.offered()).toEqual(['a', 'b', 'c'])
    at.one('a')
    await at.reply('a', movedOn)
    expect(at.offered()).toEqual(['b', 'c'])
    expect(at.onMissed).not.toHaveBeenCalled()
  })

  it('sends an answer for all to none that was answered meanwhile', async () => {
    const at = list('a', 'b', 'c')
    at.one('a')
    at.reread('a', 'b', 'c')
    at.all()
    expect(at.onAnswer.mock.calls.map(([ask]) => ask.key)).toEqual(['a', 'b', 'c'])
    expect(at.sent()).toEqual([['bc', []]])
  })
})
