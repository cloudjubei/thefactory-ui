import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ModelChip, type ModelChipProps } from './ModelChip'

afterEach(cleanup)

const LOGINS = [
  { id: 'login-1', label: 'Main login' },
  { id: 'login-2', label: 'Second login' },
]

function show(over: Partial<ModelChipProps> = {}): void {
  render(
    <ModelChip
      editable
      defaultOpen
      activeConfig={null}
      recents={[]}
      configs={[]}
      onPick={vi.fn()}
      onOpenSettings={vi.fn()}
      getPrice={async () => undefined}
      useCli
      onToggleUseCli={vi.fn()}
      enabledClis={['codex']}
      activeCli="codex"
      cliModels={[{ id: 'gpt-5', label: 'GPT-5', cli: 'codex' }]}
      model="gpt-5"
      {...over}
    />,
  )
}

describe('a model chip from the keyboard', () => {
  const chip = () => screen.getByRole('button', { name: /GPT-5/ })
  const press = (key: string) => fireEvent.keyDown(document.activeElement!, { key })

  it('is reached, opened and left again', () => {
    show({ defaultOpen: false })
    expect(chip().tabIndex).toBe(0)
    chip().focus()
    press('Enter')
    const picker = screen.getByRole('menu')
    expect(chip().getAttribute('aria-expanded')).toBe('true')
    expect(picker.contains(document.activeElement)).toBe(true)
    press('Escape')
    expect(screen.queryByRole('menu')).toBeNull()
    expect(document.activeElement).toBe(chip())
    press(' ')
    expect(screen.getByRole('menu')).toBeTruthy()
  })

  it('goes through all of its picker, the API side included', () => {
    const recents = [{ id: 'c1', name: 'Main', provider: 'openai', model: 'gpt-5' }]
    const onPick = vi.fn()
    show({ useCli: false, recents, onPick, activeConfig: recents[0]! })
    const seen: (string | null)[] = []
    for (let i = 0; i < 4; i++) {
      seen.push(document.activeElement!.textContent)
      press('ArrowDown')
    }
    expect(seen.map((text) => text?.slice(0, 6))).toEqual(['API', 'CLI', 'Maingp', 'Manage'])
    expect(document.activeElement?.textContent).toBe('API')
    expect(press('Enter')).toBe(true)
    expect(onPick).not.toHaveBeenCalled()
  })

  it('leaves the arrows to a field of its picker', () => {
    show()
    const model = screen.getByRole('combobox')
    model.focus()
    expect(press('ArrowDown')).toBe(true)
    expect(document.activeElement).toBe(model)
  })

  it('cannot be reached where nothing can be picked', () => {
    show({ editable: false, defaultOpen: false })
    expect(screen.getByRole('note').hasAttribute('tabindex')).toBe(false)
  })
})

describe('the login in a model chip’s picker', () => {
  it('is picked from the stored ones where an agent keeps its own', () => {
    const onPickCliLogin = vi.fn()
    show({ cliLogins: LOGINS, activeCliLogin: 'login-1', onPickCliLogin })
    const login = screen.getByLabelText('Login') as HTMLSelectElement
    expect(login.value).toBe('login-1')
    fireEvent.change(login, { target: { value: 'login-2' } })
    expect(onPickCliLogin).toHaveBeenCalledExactlyOnceWith('login-2')
  })

  it('is not there for one login, nor in a chip that keeps none', () => {
    show({ cliLogins: LOGINS.slice(0, 1), activeCliLogin: 'login-1', onPickCliLogin: vi.fn() })
    expect(screen.queryByLabelText('Login')).toBeNull()
    cleanup()
    show()
    expect(screen.getByRole('menu')).toBeTruthy()
    expect(screen.queryByLabelText('Login')).toBeNull()
  })
})
