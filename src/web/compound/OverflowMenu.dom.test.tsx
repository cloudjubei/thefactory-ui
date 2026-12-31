import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import OverflowMenu from './OverflowMenu'

afterEach(cleanup)

const acts = { up: vi.fn(), limit: vi.fn(), turns: vi.fn(), remove: vi.fn() }

const around = vi.fn()

function opened(): HTMLElement {
  render(
    <div onKeyDown={around}>
      <OverflowMenu
        label="More for Codex"
        items={[
          { key: 'up', label: 'Move up', disabled: true, onSelect: acts.up },
          { key: 'remove', label: 'Remove', destructive: true, onSelect: acts.remove },
          { key: 'limit', label: 'Spending limit', onSelect: acts.limit },
          { key: 'turns', label: 'Turns per step', onSelect: acts.turns },
        ]}
      />
    </div>,
  )
  const button = screen.getByRole('button', { name: 'More for Codex' })
  button.focus()
  fireEvent.click(button)
  return button
}

const focused = () => document.activeElement?.textContent
const press = (key: string, more = {}) =>
  fireEvent.keyDown(document.activeElement!, { key, ...more })

describe('OverflowMenu from the keyboard', () => {
  it('opens on its first item that can be chosen, and the arrows go round', () => {
    opened()
    expect(focused()).toBe('Spending limit')
    press('ArrowDown')
    expect(focused()).toBe('Turns per step')
    press('ArrowDown')
    expect(focused()).toBe('Remove')
    press('ArrowDown')
    expect(focused()).toBe('Spending limit')
    press('ArrowUp')
    expect(focused()).toBe('Remove')
    press('Home')
    expect(focused()).toBe('Spending limit')
    press('End')
    expect(focused()).toBe('Remove')
  })

  it('keeps Tab inside, and tells nobody around it of the keys it took', () => {
    opened()
    press('Tab', { shiftKey: true })
    expect(focused()).toBe('Remove')
    press('Tab')
    expect(focused()).toBe('Spending limit')
    expect(around).not.toHaveBeenCalled()
  })

  it('gives the focus back to its button, chosen or closed', () => {
    const button = opened()
    press('Escape')
    expect(screen.queryByRole('menu')).toBeNull()
    expect(document.activeElement).toBe(button)
    fireEvent.click(button)
    fireEvent.click(document.activeElement!)
    expect(acts.limit).toHaveBeenCalledOnce()
    expect(document.activeElement).toBe(button)
  })
})
