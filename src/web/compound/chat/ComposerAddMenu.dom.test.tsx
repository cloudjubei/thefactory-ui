import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import ComposerAddMenu from './ComposerAddMenu'

afterEach(cleanup)

describe('ComposerAddMenu', () => {
  it('opens a menu to attach a file, point at the app or open a website', () => {
    const attach = vi.fn()
    const point = vi.fn()
    const website = vi.fn()
    const view = render(
      <ComposerAddMenu
        onAttachFile={attach}
        onPointAtApp={point}
        appName="Acme app"
        onOpenWebsite={website}
      />,
    )
    const add = view.getByLabelText('Add')
    expect(add.getAttribute('aria-expanded')).toBe('false')
    expect(view.queryByRole('menu')).toBeNull()
    fireEvent.click(add)
    expect(add.getAttribute('aria-expanded')).toBe('true')
    expect(view.getByText('Acme app, beside this chat')).toBeTruthy()
    expect(view.getByText('Any address, same tools')).toBeTruthy()
    fireEvent.click(view.getByRole('menuitem', { name: /Point at the app/ }))
    expect(point).toHaveBeenCalledOnce()
    expect(view.queryByRole('menu')).toBeNull()
    fireEvent.click(add)
    fireEvent.click(view.getByRole('menuitem', { name: /Open a website/ }))
    expect(website).toHaveBeenCalledOnce()
    fireEvent.click(add)
    fireEvent.click(view.getByRole('menuitem', { name: 'Attach a file' }))
    expect(attach).toHaveBeenCalledOnce()
  })

  it('offers only what the chat can do, and names the app plainly without a name', () => {
    const view = render(<ComposerAddMenu onPointAtApp={vi.fn()} />)
    fireEvent.click(view.getByLabelText('Add'))
    const items = view.getAllByRole('menuitem')
    expect(items).toHaveLength(2)
    expect((items[0] as HTMLButtonElement).disabled).toBe(true)
    expect(view.getByText('The app, beside this chat')).toBeTruthy()
    expect(view.queryByText(/Open a website/)).toBeNull()
  })

  it('closes on Escape and on a press outside', () => {
    const view = render(<ComposerAddMenu onOpenWebsite={vi.fn()} />)
    fireEvent.click(view.getByLabelText('Add'))
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(view.queryByRole('menu')).toBeNull()
    fireEvent.click(view.getByLabelText('Add'))
    fireEvent.pointerDown(document.body)
    expect(view.queryByRole('menu')).toBeNull()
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
    fireEvent.keyDown(document, { key: 'Escape' })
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
