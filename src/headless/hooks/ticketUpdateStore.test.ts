import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({
  readTicketUpdate: vi.fn(),
  postTicketUpdate: vi.fn(),
  retryTicketUpdateInReviewMove: vi.fn(),
}))
vi.mock('../api/ticketUpdateApi', () => api)

import { TICKET_UPDATE_COPY } from '../utils/ticketUpdateConstants'
import type { TicketUpdateData } from '../utils/ticketUpdateTypes'
import { TicketUpdateStore } from './ticketUpdateStore'

const GROUP = { kind: 'group', groupRunId: 'grun1' } as const
const READY: TicketUpdateData = {
  offered: true,
  label: 'Slack Message',
  text: 'ABC-1',
  channel: { kind: 'channel', name: 'team', permalink: 'https://acme.slack.com/archives/C1' },
  problems: [],
}
const POSTED: TicketUpdateData = {
  ...READY,
  posted: {
    channel: 'C1',
    ts: '1.2',
    permalink: 'https://acme.slack.com/archives/C1/p12',
    postedAt: '2026-11-20T10:00:00.000Z',
  },
}

const deferred = <T>() => {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((res) => {
    resolve = res
  })
  return { promise, resolve }
}

beforeEach(() => {
  api.readTicketUpdate.mockReset().mockResolvedValue(READY)
  api.postTicketUpdate.mockReset().mockResolvedValue(POSTED)
})

describe('TicketUpdateStore', () => {
  it('reads the update of its work, once for reads asked together', async () => {
    const store = new TicketUpdateStore(GROUP)
    await Promise.all([store.refresh(), store.refresh()])
    expect(api.readTicketUpdate).toHaveBeenCalledTimes(1)
    expect(api.readTicketUpdate).toHaveBeenCalledWith(GROUP)
    expect(store.getState()).toEqual({ data: READY, readError: null, posting: false, error: null })
  })

  it('says why a read failed, keeping what it read before', async () => {
    const store = new TicketUpdateStore(GROUP)
    await store.refresh()
    api.readTicketUpdate.mockRejectedValue(new Error('down'))
    await store.refresh()
    expect(store.getState()).toMatchObject({ data: READY, readError: 'down' })
  })

  it('shows the post going at once, then where it went', async () => {
    const store = new TicketUpdateStore(GROUP)
    await store.refresh()
    const sent = deferred<TicketUpdateData>()
    api.postTicketUpdate.mockReturnValue(sent.promise)
    const seen: boolean[] = []
    store.subscribe(() => seen.push(store.getState().posting))
    const posting = store.post()
    expect(store.getState().posting).toBe(true)
    sent.resolve(POSTED)
    expect(await posting).toBe(true)
    expect(store.getState()).toMatchObject({ data: POSTED, posting: false, error: null })
    expect(seen).toEqual([true, false])
  })

  it('makes a second press while it goes the same press, and posts nothing once posted', async () => {
    const store = new TicketUpdateStore(GROUP)
    await store.refresh()
    const sent = deferred<TicketUpdateData>()
    api.postTicketUpdate.mockReturnValue(sent.promise)
    const first = store.post()
    const second = store.post()
    sent.resolve(POSTED)
    expect(await Promise.all([first, second])).toEqual([true, true])
    expect(await store.post()).toBe(true)
    expect(api.postTicketUpdate).toHaveBeenCalledTimes(1)
  })

  it('rolls back with why when the post is refused, and posts on the next press', async () => {
    const store = new TicketUpdateStore(GROUP)
    await store.refresh()
    api.postTicketUpdate.mockRejectedValueOnce(new Error('Slack did not post the update.'))
    expect(await store.post()).toBe(false)
    expect(store.getState()).toMatchObject({
      data: READY,
      posting: false,
      error: 'Slack did not post the update.',
    })
    expect(await store.post()).toBe(true)
    expect(store.getState()).toMatchObject({ data: POSTED, error: null })
  })

  it('says a refusal with no words of its own in the card’s', async () => {
    const store = new TicketUpdateStore(GROUP)
    api.postTicketUpdate.mockRejectedValue({})
    expect(await store.post()).toBe(false)
    expect(store.getState().error).toBe(TICKET_UPDATE_COPY.failed)
  })
})

describe('TicketUpdateStore — the person’s own words', () => {
  const EARLY: TicketUpdateData = {
    offered: false,
    label: 'Slack Message',
    channel: READY.channel!,
    problems: ['The group run is not at its sign-off.'],
    edit: { text: 'Draft', draft: true },
  }

  it('keeps what the person typed', () => {
    const store = new TicketUpdateStore(GROUP)
    store.setDraft('Mine')
    expect(store.getState().draft).toBe('Mine')
  })

  it('posts what they typed, else the draft as it stands', async () => {
    api.readTicketUpdate.mockResolvedValue(EARLY)
    const store = new TicketUpdateStore(GROUP)
    await store.refresh()
    await store.postOwn()
    expect(api.postTicketUpdate).toHaveBeenLastCalledWith(GROUP, 'Draft')

    const typed = new TicketUpdateStore(GROUP)
    await typed.refresh()
    typed.setDraft('Mine')
    await typed.postOwn()
    expect(api.postTicketUpdate).toHaveBeenLastCalledWith(GROUP, 'Mine')
  })

  it('shows the post going at once and takes where it went, forgetting the typed words', async () => {
    api.readTicketUpdate.mockResolvedValue(EARLY)
    const answer = deferred<TicketUpdateData>()
    api.postTicketUpdate.mockReturnValue(answer.promise)
    const store = new TicketUpdateStore(GROUP)
    await store.refresh()
    store.setDraft('Mine')

    const going = store.postOwn()
    expect(store.getState().posting).toBe(true)
    answer.resolve(POSTED)

    expect(await going).toBe(true)
    expect(store.getState()).toMatchObject({ data: POSTED, posting: false })
    expect(store.getState().draft).toBeUndefined()
  })

  it('keeps the typed words and says why when the post is refused', async () => {
    api.readTicketUpdate.mockResolvedValue(EARLY)
    api.postTicketUpdate.mockRejectedValue(new Error('Empty.'))
    const store = new TicketUpdateStore(GROUP)
    await store.refresh()
    store.setDraft('Mine')

    expect(await store.postOwn()).toBe(false)
    expect(store.getState()).toMatchObject({ draft: 'Mine', posting: false, error: 'Empty.' })
  })

  it('posts nothing once the update was posted', async () => {
    api.readTicketUpdate.mockResolvedValue(POSTED)
    const store = new TicketUpdateStore(GROUP)
    await store.refresh()
    expect(await store.postOwn()).toBe(true)
    expect(api.postTicketUpdate).not.toHaveBeenCalled()
  })

  it('posts nothing before the update is read', async () => {
    const store = new TicketUpdateStore(GROUP)
    expect(await store.postOwn()).toBe(false)
    expect(api.postTicketUpdate).not.toHaveBeenCalled()
  })
})

describe('TicketUpdateStore — the ticket’s move to in review', () => {
  const refusedMove = {
    ticketKey: 'ABC-1',
    at: '2026-12-04T10:00:01.000Z',
    move: { moved: false, status: 'In Review', error: 'ABC-1 was not moved to In Review: no' },
    canRetry: true,
  }
  const movedMove = {
    ticketKey: 'ABC-0',
    at: '2026-12-04T10:00:01.000Z',
    move: { moved: true, status: 'In Review', detail: 'Moved ABC-0 to In Review' },
    canRetry: false,
  }
  const REFUSED: TicketUpdateData = {
    ...POSTED,
    posted: { ...POSTED.posted!, inReviewMoves: [movedMove, refusedMove] },
  }
  const MOVED: TicketUpdateData = {
    ...POSTED,
    posted: {
      ...POSTED.posted!,
      inReviewMoves: [movedMove, { ...movedMove, ticketKey: 'ABC-1' }],
    },
  }

  beforeEach(() => {
    api.readTicketUpdate.mockResolvedValue(REFUSED)
    api.retryTicketUpdateInReviewMove.mockReset().mockResolvedValue(MOVED)
  })

  it('shows the retry going at once, then where the ticket is', async () => {
    const store = new TicketUpdateStore(GROUP)
    await store.refresh()
    const sent = deferred<TicketUpdateData>()
    api.retryTicketUpdateInReviewMove.mockReturnValue(sent.promise)
    const retrying = store.retryMove()
    expect(store.getState()).toMatchObject({ retryingMove: true, moveError: null })
    sent.resolve(MOVED)
    expect(await retrying).toBe(true)
    expect(api.retryTicketUpdateInReviewMove).toHaveBeenCalledWith(GROUP)
    expect(store.getState()).toMatchObject({ data: MOVED, retryingMove: false, moveError: null })
  })

  it('makes a second press while it goes the same press', async () => {
    const store = new TicketUpdateStore(GROUP)
    await store.refresh()
    expect(await Promise.all([store.retryMove(), store.retryMove()])).toEqual([true, true])
    expect(api.retryTicketUpdateInReviewMove).toHaveBeenCalledTimes(1)
  })

  it('rolls back with why when the retry is refused, keeping the move as it was', async () => {
    const store = new TicketUpdateStore(GROUP)
    await store.refresh()
    api.retryTicketUpdateInReviewMove.mockRejectedValueOnce(new Error('No in-review status.'))
    expect(await store.retryMove()).toBe(false)
    expect(store.getState()).toMatchObject({
      data: REFUSED,
      retryingMove: false,
      moveError: 'No in-review status.',
    })
    api.retryTicketUpdateInReviewMove.mockRejectedValueOnce({})
    await store.retryMove()
    expect(store.getState().moveError).toBe(TICKET_UPDATE_COPY.moveFailed)
  })

  it('tries nothing when no refused move is offered again', async () => {
    api.readTicketUpdate.mockResolvedValue(MOVED)
    const store = new TicketUpdateStore(GROUP)
    expect(await store.retryMove()).toBe(false)
    await store.refresh()
    expect(await store.retryMove()).toBe(false)
    expect(api.retryTicketUpdateInReviewMove).not.toHaveBeenCalled()
  })
})
