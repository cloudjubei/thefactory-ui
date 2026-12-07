import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { UploadChatFile } from '../api/chatAttachmentUploadTypes'
import type { AppNote } from '../utils/appNotesTypes'
import {
  appPixels,
  deferred,
  fakeAdapter,
  flush,
} from '../utils/testUtils/screenshotAnnotationFakes'
import { useAppPageCapture, type UseAppPageCaptureOptions } from './useAppPageCapture'

const CONTEXT = { type: 'PROJECT', projectId: 'p' } as const
const KEPT = '.factory/attachments/chat/app-shot.png'
const PERSON: AppNote = {
  id: 'app-note-1',
  projectId: 'p',
  comment: '',
  targets: [{ kind: 'element', selector: '#a', outerHtml: '<b>a</b>' }],
}
const AGENT: AppNote = { ...PERSON, id: 'agent-1', author: 'agent' }

function setup(overrides: Partial<UseAppPageCaptureOptions> = {}) {
  const fake = fakeAdapter()
  const upload = vi.fn<UploadChatFile>(async () => KEPT)
  const onChangeNotes = vi.fn()
  const onEnd = vi.fn()
  const options: UseAppPageCaptureOptions = {
    host: { adapter: fake.adapter, upload },
    context: CONTEXT,
    projectId: 'p',
    deepLink: { view: 'billing', params: { tab: 'plan' } },
    source: { kind: 'app', url: '/settings/billing', title: 'Billing' },
    notes: [PERSON, AGENT],
    onChangeNotes,
    onEnd,
    ...overrides,
  }
  const hook = renderHook((props: UseAppPageCaptureOptions) => useAppPageCapture(props), {
    initialProps: options,
  })
  return { hook, fake, upload, onChangeNotes, onEnd, options }
}

async function held(setupResult: ReturnType<typeof setup>) {
  act(() => setupResult.hook.result.current.start())
  await act(async () => {
    setupResult.fake.captures[0]!.resolve(appPixels())
    await flush()
  })
}

describe('useAppPageCapture', () => {
  it('is offered only when the host can take a picture of the page', () => {
    expect(setup().hook.result.current.capture).toBeDefined()
    expect(setup({ host: undefined }).hook.result.current.capture).toBeUndefined()
    expect(
      setup({ host: { adapter: null, upload: vi.fn() } }).hook.result.current.capture,
    ).toBeUndefined()
    const cannot = fakeAdapter().adapter
    expect(
      setup({ host: { adapter: { ...cannot, unavailableReason: 'Not here' }, upload: vi.fn() } })
        .hook.result.current.capture,
    ).toBeUndefined()
  })

  it('names the next Capture after the person’s notes and the page it is of', () => {
    const capture = setup().hook.result.current.capture!
    expect(capture.title).toBe('Capture 2')
    expect(capture.where).toBe('Billing')
    expect(capture.phase).toBe('idle')
    expect(setup({ source: { kind: 'app' }, notes: [] }).hook.result.current.capture).toMatchObject(
      { title: 'Capture 1', where: 'Billing' },
    )
    expect(
      setup({ source: { kind: 'app' }, deepLink: null }).hook.result.current.capture!.where,
    ).toBe('')
  })

  it('takes the picture at once, holds it, then keeps a crop with its note as a Capture row', async () => {
    const run = setup()
    await held(run)
    const capture = run.hook.result.current.capture!
    expect(run.fake.adapter.capture).toHaveBeenCalledOnce()
    expect(capture.phase).toBe('preview')
    expect(capture.picture?.name).toBe('shot.png')
    expect(capture.image).toEqual({ width: 800, height: 600 })
    act(() => capture.onCrop({ x: 20, y: 10, width: 100, height: 50 }, { width: 400, height: 300 }))
    expect(run.hook.result.current.capture!.crop).toEqual({ x: 40, y: 20, width: 200, height: 100 })
    const cropped = appPixels('crop.png', { image: { width: 200, height: 100 } })
    await act(async () => {
      run.hook.result.current.capture!.onAdd('Bolder, please')
      await flush()
      run.fake.crops[0]!.resolve(cropped)
      await flush()
    })
    expect(run.upload).toHaveBeenCalledWith(CONTEXT, cropped.file, expect.anything())
    const [notes] = run.onChangeNotes.mock.calls[0]! as [AppNote[]]
    const added = notes[2]!
    expect(notes.slice(0, 2)).toEqual([PERSON, AGENT])
    expect(added).toEqual({
      id: added.id,
      projectId: 'p',
      view: 'billing',
      params: { tab: 'plan' },
      comment: 'Bolder, please',
      kind: 'capture',
      targets: [
        { kind: 'area', rect: { x: 20, y: 10, width: 100, height: 50, space: 'app-viewport' } },
      ],
      source: { kind: 'app', url: '/settings/billing', title: 'Billing' },
      screenshotFile: KEPT,
    })
    expect(run.onEnd).toHaveBeenCalledWith(true)
    expect(run.hook.result.current.capture!.phase).toBe('idle')
  })

  it('keeps the whole picture when nothing is cropped, on the page it was taken of', async () => {
    const run = setup()
    await held(run)
    run.hook.rerender({
      ...run.options,
      source: { kind: 'app', url: '/other', title: 'Other' },
      deepLink: null,
    })
    await act(async () => {
      run.hook.result.current.capture!.onAdd('')
      await flush()
    })
    const [notes] = run.onChangeNotes.mock.calls[0]! as [AppNote[]]
    expect(notes[2]).toMatchObject({
      view: 'billing',
      source: { kind: 'app', url: '/settings/billing', title: 'Billing' },
      targets: [{ kind: 'area', rect: { x: 0, y: 0, width: 400, height: 300 } }],
    })
  })

  it('says why a picture failed and takes it again on Try again', async () => {
    const run = setup()
    act(() => run.hook.result.current.start())
    await act(async () => {
      run.fake.captures[0]!.reject(new Error('Sharing was cancelled.'))
      await flush()
    })
    expect(run.hook.result.current.capture).toMatchObject({
      phase: 'idle',
      error: 'Sharing was cancelled.',
    })
    act(() => run.hook.result.current.capture!.onRetry())
    expect(run.fake.adapter.capture).toHaveBeenCalledTimes(2)
    expect(run.hook.result.current.capture!.phase).toBe('capturing')
  })

  it('adds again after the upload failed', async () => {
    const run = setup()
    const first = deferred<string>()
    run.upload.mockImplementationOnce(() => first.promise)
    await held(run)
    await act(async () => {
      run.hook.result.current.capture!.onAdd('Note')
      await flush()
      first.reject(new Error('Offline'))
      await flush()
    })
    expect(run.hook.result.current.capture).toMatchObject({ phase: 'failed', error: 'Offline' })
    await act(async () => {
      run.hook.result.current.capture!.onRetry()
      await flush()
    })
    expect(run.upload).toHaveBeenCalledTimes(2)
    expect(run.onEnd).toHaveBeenCalledWith(true)
  })

  it('Cancel drops the picture and ends Capture with no note', async () => {
    const run = setup()
    await held(run)
    act(() => run.hook.result.current.capture!.onCancel())
    expect(run.fake.released).toHaveLength(1)
    expect(run.hook.result.current.capture!.phase).toBe('idle')
    expect(run.onEnd).toHaveBeenCalledWith(false)
    expect(run.onChangeNotes).not.toHaveBeenCalled()
  })

  it('cancel drops a picture on its way without ending', async () => {
    const run = setup()
    act(() => run.hook.result.current.start())
    act(() => run.hook.result.current.cancel())
    expect(run.fake.signals[0]!.aborted).toBe(true)
    expect(run.onEnd).not.toHaveBeenCalled()
  })

  it('does nothing to start without a host, and releases what arrives after it is gone', async () => {
    const none = setup({ host: undefined })
    act(() => none.hook.result.current.start())
    expect(none.fake.adapter.capture).not.toHaveBeenCalled()
    const run = setup()
    act(() => run.hook.result.current.start())
    run.hook.unmount()
    await act(async () => {
      run.fake.captures[0]!.resolve(appPixels())
      await flush()
    })
    expect(run.fake.released).toHaveLength(1)
  })

  it('ignores a crop before the picture is held', () => {
    const run = setup()
    act(() =>
      run.hook.result.current.capture!.onCrop(
        { x: 0, y: 0, width: 5, height: 5 },
        { width: 400, height: 300 },
      ),
    )
    expect(run.hook.result.current.capture!.crop).toBeNull()
  })
})
