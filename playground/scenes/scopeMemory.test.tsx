// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { SCOPE_MEMORY_SCENES } from './scopeMemory'

afterEach(cleanup)

const decisions = () =>
  [...screen.getByRole('region', { name: 'Decisions' }).querySelectorAll('li')].map(
    (row) => row.textContent,
  )

const open = (id: string) =>
  render(<>{SCOPE_MEMORY_SCENES[0]!.states.find((s) => s.id === id)!.render()}</>)

describe('the memory scenes', () => {
  it('put back: the entry is the person’s from now', async () => {
    open('put-back')
    await waitFor(() => expect(decisions()[0]).toContain('You · just now'), { timeout: 10_000 })
    expect(decisions()[0]).toContain('Group runs merge into main, never dev.')
    expect(decisions()).toHaveLength(3)
  }, 20_000)

  it('already kept: the add is counted on the manager’s entry', async () => {
    open('already-kept')
    await waitFor(() => expect(decisions().join()).toContain('Manager · Seen 2× · 2 days ago'), {
      timeout: 10_000,
    })
    expect(decisions()).toHaveLength(4)
  }, 20_000)
})
