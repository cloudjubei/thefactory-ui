import { createRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { act, cleanup, fireEvent, render, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { APP_POINTING_DEFAULT_OPTIONS } from '../../../headless/utils/appNotesConstants'
import type { AppNote, AppPagePointing } from '../../../headless/utils/appNotesTypes'
import { pageCaptureOf } from '../../../headless/utils/testUtils/screenshotAnnotationFakes'
import OverseerPointingLayer from './OverseerPointingLayer'

beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  )
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function page(overrides: Partial<AppPagePointing> = {}): AppPagePointing {
  return {
    mode: 'pick',
    options: APP_POINTING_DEFAULT_OPTIONS,
    notes: [],
    onAddNote: vi.fn(),
    ...overrides,
  }
}

function KeyDialog() {
  const [key, setKey] = useState('')
  return createPortal(
    <div role="dialog" aria-label="Settings" className="fixed inset-0 z-[1000]">
      <label data-testid="key-card">
        API key
        <input type="password" value={key} onChange={(event) => setKey(event.target.value)} />
      </label>
    </div>,
    document.body,
  )
}

function mount(pointing: AppPagePointing, props: { dim?: boolean; dialog?: boolean } = {}) {
  const rootRef = createRef<HTMLDivElement>()
  const view = render(
    <div>
      <div data-report-issue="">
        <button type="button">Record</button>
      </div>
      <div ref={rootRef}>
        <button type="button">Run sign-off</button>
        {props.dialog ? <KeyDialog /> : null}
        <OverseerPointingLayer
          pointing={pointing}
          rootRef={rootRef}
          {...(props.dim !== undefined ? { dim: props.dim } : {})}
        />
      </div>
    </div>,
  )
  const layer = document.querySelector('[data-report-pointing]') as HTMLElement
  const surface = layer.querySelector('[data-report-surface]') as HTMLElement
  return { view, rootRef, layer, surface }
}

async function addNote(view: ReturnType<typeof render>, comment: string) {
  const note = await view.findByRole('dialog', { name: /Pick 1/ })
  fireEvent.change(within(note).getByRole('textbox'), { target: { value: comment } })
  await act(async () =>
    fireEvent.click(within(note).getByRole('button', { name: 'Add to message' })),
  )
}

describe('OverseerPointingLayer', () => {
  it('picks the Overseer element under the pointer and adds its note', async () => {
    const pointing = page()
    const { view, surface } = mount(pointing)
    const target = view.getByText('Run sign-off')
    document.elementsFromPoint = vi.fn(() => [surface, target])
    fireEvent.pointerMove(surface, { clientX: 10, clientY: 10 })
    fireEvent.click(surface, { clientX: 10, clientY: 10 })
    await addNote(view, 'Nothing happens')
    expect(pointing.onAddNote).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: 'element',
        selector: expect.stringMatching(/button:nth-of-type\(1\)$/),
        outerHtml: '<button type="button">Run sign-off</button>',
      }),
      'Nothing happens',
      { title: document.title },
    )
  })

  it('picks inside an Overseer dialog, and keeps no typed secret in the note', async () => {
    const pointing = page()
    const { view, surface } = mount(pointing, { dialog: true })
    const dialog = view.getByRole('dialog', { name: 'Settings' })
    fireEvent.change(within(dialog).getByLabelText('API key'), {
      target: { value: 'sk-ant-secret123' },
    })
    const card = view.getByTestId('key-card')
    expect(card.outerHTML).toContain('sk-ant-secret123')
    document.elementsFromPoint = vi.fn(() => [surface, card, dialog])
    fireEvent.click(surface, { clientX: 10, clientY: 10 })
    await addNote(view, 'The key does not save')
    const target = vi.mocked(pointing.onAddNote!).mock.calls[0]![0]
    expect(target).toMatchObject({ kind: 'element', selector: expect.stringContaining('label') })
    expect(JSON.stringify(target)).not.toContain('sk-ant-secret123')
  })

  it('sits above Overseer’s dialogs with its note', async () => {
    const { view, layer, surface } = mount(page(), { dialog: true })
    expect(layer.parentElement).toBe(document.body)
    expect(layer.className).toContain('z-[1001]')
    document.elementsFromPoint = vi.fn(() => [surface, view.getByText('Run sign-off')])
    fireEvent.click(surface, { clientX: 10, clientY: 10 })
    const note = await view.findByRole('dialog', { name: /Pick 1/ })
    expect(layer.contains(note)).toBe(true)
  })

  it('never picks the report’s own bar', () => {
    const { view, surface } = mount(page())
    document.elementsFromPoint = vi.fn(() => [surface, view.getByText('Record')])
    fireEvent.click(surface, { clientX: 10, clientY: 10 })
    expect(view.queryByRole('dialog')).toBeNull()
  })

  it('lets Overseer be used in Browse', () => {
    const { surface } = mount(page({ mode: 'browse' }))
    expect(surface.className).toContain('pointer-events-none')
  })

  it('dims Overseer while pointing, but not for its picture nor while recording', () => {
    const dimmed = (surface: HTMLElement) => surface.className.includes('bg-[')
    expect(dimmed(mount(page()).surface)).toBe(true)
    cleanup()
    expect(dimmed(mount(page({ mode: 'capture', capture: pageCaptureOf({}) })).surface)).toBe(false)
    cleanup()
    expect(dimmed(mount(page({ mode: 'browse' }), { dim: false }).surface)).toBe(false)
  })

  it('lets the desktop take Overseer’s picture again from Try again', () => {
    const { layer } = mount(
      page({
        mode: 'capture',
        capture: pageCaptureOf({ phase: 'failed', error: 'Could not take a picture.' }),
      }),
    )
    const retry = within(layer).getByRole('button', { name: 'Try again' })
    expect(retry.closest('[data-window-capture]')).not.toBeNull()
    cleanup()
    const picking = mount(page()).layer
    expect(picking.querySelector('[data-window-capture]')).toBeNull()
    expect(picking.hasAttribute('data-window-capture')).toBe(false)
  })

  it('numbers the notes where they sit', () => {
    const note = {
      id: 'n1',
      projectId: '',
      comment: '',
      targets: [
        { kind: 'area', rect: { x: 4, y: 8, width: 40, height: 20, space: 'app-viewport' } },
      ],
      source: { kind: 'overseer', path: '/', title: 'Home' },
    } as AppNote
    const { layer } = mount(page({ notes: [note] }))
    expect(layer.querySelector('[data-note-mark="n1"]')?.textContent).toBe('1')
  })
})
