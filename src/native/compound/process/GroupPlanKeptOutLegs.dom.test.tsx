import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { groupPlanKeptOutRows, groupPlanRemovedRows, type GroupPlanView } from '../../../headless'

vi.mock('react-native', async () => (await import('../supervisor/nativeTestMocks')).reactNativeMock)
vi.mock('../../hooks/useNativeTheme', async () => {
  const tokens = await import('../../../tokens/native')
  return {
    useNativeTheme: () => ({ theme: tokens.nativeLightTheme, status: tokens.nativeLightStatus }),
  }
})

import GroupPlanKeptOutLegs from './GroupPlanKeptOutLegs'
import GroupPlanRemovedLegs from './GroupPlanRemovedLegs'

const VIEW: GroupPlanView = {
  groupRunId: 'g1',
  groupId: 'menu',
  title: 'The menu',
  legs: [],
  keptOutLegs: [
    {
      legId: 'k',
      projectId: 'site',
      storyId: 'sk',
      title: 'Show the menu',
      reason: 'open-run',
      openRunId: 'open-k',
      removesWith: [{ legId: 'u', because: 'k' }],
    },
    { legId: 'u', projectId: 'app', storyId: 'su', title: 'Print the menu', reason: 'planned' },
  ],
  removedLegs: [
    {
      legId: 'r',
      projectId: 'app',
      storyId: 'sr',
      title: 'Share the menu',
      reason: 'removed',
      at: 1,
      restorable: true,
    },
  ],
}

const button = (name: string) => screen.getAllByRole('button', { name })[0]!

afterEach(cleanup)

describe('GroupPlanKeptOutLegs', () => {
  it('lists each story with why, opens the run it follows, and asks before Remove', () => {
    const onAction = vi.fn()
    const onOpenRun = vi.fn()
    render(
      <GroupPlanKeptOutLegs
        rows={groupPlanKeptOutRows(VIEW, {})}
        onAction={onAction}
        onOpenRun={onOpenRun}
      />,
    )
    screen.getByText('Not planned again')
    screen.getByText('Has a run open: the group follows it')
    screen.getByText('Already planned: the group builds its plan')
    fireEvent.click(button('Open its run'))
    expect(onOpenRun).toHaveBeenCalledWith('open-k', 'site')
    fireEvent.click(button('Remove'))
    expect(onAction).not.toHaveBeenCalled()
    expect(document.body.textContent).toContain('Its run stays open')
    expect(document.body.textContent).toMatch(/Also removed, as they need it: ?Print the menu/)
    expect(document.body.textContent).toContain('No story is left, so the group ends.')
    fireEvent.click(button('Remove'))
    expect(onAction).toHaveBeenCalledWith('remove', 'k')
  })

  it('has no buttons under the approved line, and nothing with no story', () => {
    const approved = { ...VIEW, approved: { at: 1 } }
    render(<GroupPlanKeptOutLegs rows={groupPlanKeptOutRows(approved, {})} onOpenRun={vi.fn()} />)
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['Open its run'])
    cleanup()
    render(<GroupPlanKeptOutLegs rows={[]} />)
    expect(document.body.textContent).toBe('')
  })
})

describe('GroupPlanRemovedLegs', () => {
  it('brings a story back on one press', () => {
    const onAction = vi.fn()
    render(<GroupPlanRemovedLegs rows={groupPlanRemovedRows(VIEW, {})} onAction={onAction} />)
    fireEvent.click(button('Bring back'))
    expect(onAction).toHaveBeenCalledWith('restore', 'r')
  })

  it('has no button where nothing takes the press', () => {
    render(<GroupPlanRemovedLegs rows={groupPlanRemovedRows(VIEW, {})} />)
    expect(screen.queryByRole('button')).toBeNull()
  })
})
