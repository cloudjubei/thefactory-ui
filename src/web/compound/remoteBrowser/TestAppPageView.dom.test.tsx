import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import TestAppPageView from './TestAppPageView'

afterEach(cleanup)

const show = (cover?: Parameters<typeof TestAppPageView>[0]['cover']) => {
  const onStartAgain = vi.fn()
  render(
    <TestAppPageView {...(cover ? { cover } : {})} onStartAgain={onStartAgain}>
      <p>the page</p>
    </TestAppPageView>,
  )
  return onStartAgain
}

describe('TestAppPageView', () => {
  it('keeps the page mounted but out of reach under a cover', () => {
    show({ kind: 'opening' })
    expect(screen.getByRole('status').textContent).toBe('Opening the app…')
    expect(screen.getByText('the page').parentElement?.hasAttribute('inert')).toBe(true)
  })

  it('shows the page alone once there is no cover', () => {
    show()
    expect(screen.queryByRole('status')).toBeNull()
    expect(screen.getByText('the page').parentElement?.hasAttribute('inert')).toBe(false)
  })

  it('offers Start again once the test stopped, and not while it is still going down', () => {
    const press = show({ kind: 'stopped', busy: false })
    fireEvent.click(screen.getByRole('button', { name: 'Start again' }))
    expect(press).toHaveBeenCalledTimes(1)
    cleanup()
    const early = show({ kind: 'stopped', busy: true })
    fireEvent.click(screen.getByRole('button'))
    expect(early).not.toHaveBeenCalled()
  })
})
