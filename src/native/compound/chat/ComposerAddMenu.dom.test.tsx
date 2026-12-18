import { cleanup, fireEvent, render } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import ComposerAddMenu from './ComposerAddMenu'

vi.mock('react-native', async () => (await import('./appNoteTestMocks')).appNoteReactNativeMock)
vi.mock('../../hooks/useNativeTheme', async () => {
  const tokens = await import('../../../tokens/native')
  return {
    useNativeTheme: () => ({ theme: tokens.nativeLightTheme, status: tokens.nativeLightStatus }),
  }
})
vi.mock('../../icons', () => ({
  IconAttach: () => null,
  IconChevronLeft: () => null,
  IconGlobe: () => null,
  IconMonitor: () => null,
  IconPlus: () => null,
}))
vi.mock('../../primitives/BottomSheet', () => ({
  default: ({
    isOpen,
    onClose,
    children,
  }: {
    isOpen: boolean
    onClose: () => void
    children: ReactNode
  }) =>
    isOpen ? (
      <div role="dialog">
        <button onClick={onClose}>Close sheet</button>
        {children}
      </div>
    ) : null,
}))

afterEach(cleanup)

describe('native ComposerAddMenu', () => {
  it('opens a sheet with the three ways to add', () => {
    const point = vi.fn()
    const website = vi.fn()
    const view = render(
      <ComposerAddMenu onPointAtApp={point} appName="Acme app" onOpenWebsite={website} />,
    )
    expect(view.queryByRole('dialog')).toBeNull()
    fireEvent.click(view.getByLabelText('Add'))
    expect(view.getByText('Acme app, beside this chat')).toBeTruthy()
    expect(
      (view.getByRole('menuitem', { name: 'Attach a file' }) as HTMLButtonElement).disabled,
    ).toBe(true)
    fireEvent.click(view.getByRole('menuitem', { name: 'Point at the app' }))
    expect(point).toHaveBeenCalledOnce()
    expect(view.queryByRole('dialog')).toBeNull()
    fireEvent.click(view.getByLabelText('Add'))
    fireEvent.click(view.getByRole('menuitem', { name: 'Open a website' }))
    expect(website).toHaveBeenCalledOnce()
  })

  it('offers attaching when it can, and no pointing without hosts for it', () => {
    const attach = vi.fn()
    const view = render(<ComposerAddMenu onAttachFile={attach} />)
    fireEvent.click(view.getByLabelText('Add'))
    expect(view.getAllByRole('menuitem')).toHaveLength(1)
    fireEvent.click(view.getByRole('menuitem', { name: 'Attach a file' }))
    expect(attach).toHaveBeenCalledOnce()
  })

  const PROJECTS = [
    { id: 'ui', title: 'TheFactory UI', hasApp: true },
    { id: 'tools', title: 'TheFactory Tools', hasApp: false },
    { id: 'web', title: 'Overseer Web', hasApp: true },
  ]

  it('asks which project first in a group or Overseer chat, then opens the chosen one', () => {
    const point = vi.fn()
    const website = vi.fn()
    const view = render(
      <ComposerAddMenu projects={PROJECTS} onPointAtApp={point} onOpenWebsite={website} />,
    )
    fireEvent.click(view.getByLabelText('Add'))
    expect(view.getByText('A project’s app, beside this chat')).toBeTruthy()
    fireEvent.click(view.getByRole('menuitem', { name: /Point at the app/ }))
    expect(point).not.toHaveBeenCalled()
    expect(view.getByText('Which project?')).toBeTruthy()
    expect(view.getByText('The page opens beside this chat.')).toBeTruthy()
    expect(view.getAllByRole('menuitem').map((item) => item.textContent)).toEqual([
      'TheFactory UI app',
      'Overseer Web app',
    ])
    fireEvent.click(view.getByRole('menuitem', { name: 'Overseer Web app' }))
    expect(point).toHaveBeenCalledExactlyOnceWith('web')
    expect(view.queryByRole('menu')).toBeNull()
    fireEvent.click(view.getByLabelText('Add'))
    fireEvent.click(view.getByRole('menuitem', { name: /Open a website/ }))
    expect(view.getAllByRole('menuitem').map((item) => item.textContent)).toEqual([
      'TheFactory UI',
      'TheFactory Tools',
      'Overseer Web',
    ])
    fireEvent.click(view.getByRole('button', { name: 'Back' }))
    expect(view.queryByText('Which project?')).toBeNull()
    fireEvent.click(view.getByRole('menuitem', { name: /Open a website/ }))
    fireEvent.click(view.getByRole('menuitem', { name: 'TheFactory Tools' }))
    expect(website).toHaveBeenCalledExactlyOnceWith('tools')
  })

  it('opens the only project there is without asking, and starts over when opened again', () => {
    const point = vi.fn()
    const view = render(
      <ComposerAddMenu
        projects={PROJECTS.slice(0, 2)}
        onPointAtApp={point}
        onOpenWebsite={vi.fn()}
      />,
    )
    fireEvent.click(view.getByLabelText('Add'))
    expect(view.getByText('TheFactory UI app, beside this chat')).toBeTruthy()
    fireEvent.click(view.getByRole('menuitem', { name: /Point at the app/ }))
    expect(point).toHaveBeenCalledExactlyOnceWith('ui')
    fireEvent.click(view.getByLabelText('Add'))
    fireEvent.click(view.getByRole('menuitem', { name: /Open a website/ }))
    expect(view.getByText('Which project?')).toBeTruthy()
    fireEvent.click(view.getByRole('button', { name: 'Close sheet' }))
    fireEvent.click(view.getByLabelText('Add'))
    expect(view.queryByText('Which project?')).toBeNull()
  })

  it('offers no app when none of the projects has one, and a website without asking where there are none', () => {
    const none = render(
      <ComposerAddMenu projects={[PROJECTS[1]!]} onPointAtApp={vi.fn()} onOpenWebsite={vi.fn()} />,
    )
    fireEvent.click(none.getByLabelText('Add'))
    expect(none.queryByText(/Point at the app/)).toBeNull()
    none.unmount()
    const website = vi.fn()
    const empty = render(
      <ComposerAddMenu projects={[]} onPointAtApp={vi.fn()} onOpenWebsite={website} />,
    )
    fireEvent.click(empty.getByLabelText('Add'))
    expect(empty.getAllByRole('menuitem')).toHaveLength(2)
    fireEvent.click(empty.getByRole('menuitem', { name: /Open a website/ }))
    expect(website).toHaveBeenCalledExactlyOnceWith()
  })
})
