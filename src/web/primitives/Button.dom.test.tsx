import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { Button } from './Button'

afterEach(cleanup)

describe('Button', () => {
  it('says it is pressed and looks pressed while pressed', () => {
    render(
      <Button variant="secondary" pressed>
        Point at it
      </Button>,
    )
    const button = screen.getByRole('button', { name: 'Point at it' })
    expect(button.getAttribute('aria-pressed')).toBe('true')
    expect(button.className).toContain('btn-pressed')
  })

  it('says it is not pressed when it can be pressed but is not', () => {
    render(<Button pressed={false}>Pin</Button>)
    const button = screen.getByRole('button', { name: 'Pin' })
    expect(button.getAttribute('aria-pressed')).toBe('false')
    expect(button.className).not.toContain('btn-pressed')
  })

  it('is no toggle when pressed is left out', () => {
    render(<Button>Send</Button>)
    expect(screen.getByRole('button', { name: 'Send' }).hasAttribute('aria-pressed')).toBe(false)
  })
})
