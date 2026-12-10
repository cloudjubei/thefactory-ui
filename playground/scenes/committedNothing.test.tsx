// @vitest-environment jsdom
import { cleanup, render, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { COMMITTED_NOTHING_SCENES } from './committedNothing'

afterEach(cleanup)

const show = (id: string) => {
  const scene = COMMITTED_NOTHING_SCENES.find((s) => s.id === 'group-leg-committed-nothing')
  const state = scene?.states.find((s) => s.id === id)
  if (!state) throw new Error(`The committed-nothing scene has no ${id} state`)
  return render(state.render())
}

describe('group totals on the committed-nothing scene', () => {
  it.each([
    ['group-all-merged', '2 projects · 2 merged', 'Done · every project merged'],
    [
      'group-all-nothing-changed',
      '2 projects · 2 done · nothing changed',
      'Done — nothing changed in any project',
    ],
    ['group-mixed', '3 projects · 2 merged · 1 nothing changed', 'Every project done'],
    ['group-left-out', '1 project · 1 merged', 'Done · every project merged'],
  ])(
    'counts and heads a finished group: %s',
    async (id, count, headline) => {
      const view = show(id)
      await waitFor(() => expect(view.getByText(headline)).toBeTruthy(), { timeout: 10000 })
      expect(view.getAllByText(count)).toHaveLength(2)
    },
    15000,
  )

  it.each([
    [
      'group-rejected',
      '3 projects · 2 merged · 1 nothing changed · 1 rejected',
      'Partly done',
      'Partly done — 2 merged · 1 nothing changed · 1 rejected (shop-docs)',
    ],
    [
      'group-all-skipped',
      'nothing to bring in',
      'Failed',
      'Nothing to bring in: shop-api was skipped and shop-web was left out.',
    ],
  ])(
    'counts a group that ended failed and says why: %s',
    async (id, count, badge, summary) => {
      const view = show(id)
      await waitFor(() => expect(view.getByText(summary)).toBeTruthy(), { timeout: 10000 })
      expect(view.getAllByText(count)).toHaveLength(2)
      expect(view.getAllByText(badge).length).toBeGreaterThan(0)
    },
    15000,
  )

  it.each(['group-left-out', 'group-all-skipped'])(
    'reads a left-out project as left out, never merged: %s',
    async (id) => {
      const view = show(id)
      await waitFor(() => expect(view.getByText('Left out')).toBeTruthy(), { timeout: 10000 })
    },
    15000,
  )

  it('counts the projects done while the group still goes, with no headline', async () => {
    const view = show('group-going')
    await waitFor(() => expect(view.getAllByText('3 projects · 1 of 3 done')).toHaveLength(2), {
      timeout: 10000,
    })
    expect(view.container.textContent).not.toMatch(/every project|nothing changed in any/i)
  }, 15000)

  it('says a leg goes after a project that changed nothing is done', async () => {
    const view = show('group-waits-on-nothing-changed')
    await waitFor(() => expect(view.getAllByText('2 projects · 1 of 2 done')).toHaveLength(2), {
      timeout: 10000,
    })
    expect(view.getByText('Goes after shop-research is done')).toBeTruthy()
    expect(view.container.textContent).not.toMatch(/Merges after/)
  }, 15000)
})
