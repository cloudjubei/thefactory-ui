import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'

import ProjectViewSwitch from './ProjectViewSwitch'

afterEach(cleanup)

it.each([false, true])('switches between Dev and Template (collapsed: %s)', (collapsed) => {
  const onChange = vi.fn()
  render(<ProjectViewSwitch view="dev" onChange={onChange} collapsed={collapsed} />)
  expect(screen.getByRole('radio', { name: 'Dev' }).getAttribute('aria-checked')).toBe('true')
  fireEvent.click(screen.getByRole('radio', { name: 'Template' }))
  expect(onChange).toHaveBeenCalledExactlyOnceWith('template')
  expect(screen.queryByText('Everything, as you build it.') !== null).toBe(!collapsed)
})
