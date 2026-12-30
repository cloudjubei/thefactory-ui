import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useSyncExternalStore } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const world = vi.hoisted(() => {
  type Delivery = Record<string, unknown>
  const listeners = new Set<() => void>()
  let state: { project: Delivery | undefined; group: Delivery | undefined } = {
    project: undefined,
    group: undefined,
  }
  return {
    get: () => state,
    set: (next: Partial<typeof state>) => {
      state = { ...state, ...next }
      listeners.forEach((listener) => listener())
    },
    subscribe: (listener: () => void) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    updateProject: vi.fn(),
    readBranchCleanUp: vi.fn(),
    confirmBranchCleanUp: vi.fn(),
  }
})

vi.mock('../../../headless/api/generated', async (original) => ({
  ...(await original<object>()),
  updateProject: world.updateProject,
}))
vi.mock('../../../headless/api/branchCleanUpApi', () => ({
  readBranchCleanUp: world.readBranchCleanUp,
  confirmBranchCleanUp: world.confirmBranchCleanUp,
}))
vi.mock('../../../headless/contexts/ProjectsContext', async (original) => ({
  ...(await original<object>()),
  useProjects: () => {
    const { project } = useSyncExternalStore(world.subscribe, world.get)
    const metadata = { colour: 'red', ...(project ? { delivery: project } : {}) }
    return {
      projects: [{ id: 'shop-web', title: 'Shop web', mainGroupId: 'shop', metadata }],
      refresh: async () => {},
    }
  },
}))
vi.mock('../../../headless/contexts/ProjectsGroupsContext', async (original) => ({
  ...(await original<object>()),
  useProjectsGroups: () => {
    const { group } = useSyncExternalStore(world.subscribe, world.get)
    return {
      groups: [{ id: 'shop', title: 'Shop', type: 'MAIN', ...(group ? { delivery: group } : {}) }],
      refresh: async () => {},
    }
  },
}))

import DeliverySettings from './DeliverySettings'

const LIST = {
  enabled: true,
  confirmed: false,
  remove: [{ branch: 'feature/a', tip: 'a1', local: true, remote: 'origin' }],
  keep: [],
}
const show = () => render(<DeliverySettings owner={{ kind: 'project', projectId: 'shop-web' }} />)
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const pick = (index: number) =>
  fireEvent.click(
    screen
      .getByRole('radiogroup', { name: 'Delete merged branches' })
      .querySelectorAll('[role="radio"]')[index]!,
  )
const picked = () =>
  screen
    .getByRole('radiogroup', { name: 'Delete merged branches' })
    .querySelector('[aria-checked="true"]')?.textContent

type Update = { body: { metadata: { delivery?: Record<string, unknown> } } }

afterEach(cleanup)

beforeEach(() => {
  for (const fn of [world.updateProject, world.readBranchCleanUp, world.confirmBranchCleanUp]) {
    fn.mockReset()
  }
  world.set({ project: undefined, group: undefined })
  world.updateProject.mockImplementation(async ({ body }: Update) =>
    world.set({ project: body.metadata.delivery }),
  )
  world.readBranchCleanUp.mockResolvedValue(LIST)
  world.confirmBranchCleanUp.mockResolvedValue({ removed: ['feature/a'], kept: [] })
})

describe('DeliverySettings, deleting merged branches', () => {
  it('opens the first clean-up at once when saved as on, reads it only once saved, and confirms it', async () => {
    let saved!: () => void
    world.updateProject.mockImplementationOnce(
      ({ body }: Update) =>
        new Promise<void>((resolve) => {
          saved = () => {
            world.set({ project: body.metadata.delivery })
            resolve()
          }
        }),
    )
    show()
    pick(1)
    expect(screen.queryByRole('region')).toBeNull()
    press('Save')
    expect(await screen.findByText('Looking for merged branches…')).toBeTruthy()
    expect(world.readBranchCleanUp).not.toHaveBeenCalled()
    await act(async () => saved())
    expect(await screen.findByText('feature/a')).toBeTruthy()
    press('Delete 1 branch')
    expect(screen.getByText('1 branch deleted. New ones go once they’re merged.')).toBeTruthy()
    await waitFor(() =>
      expect(world.confirmBranchCleanUp).toHaveBeenCalledWith('shop-web', {
        branches: [{ branch: 'feature/a', tip: 'a1' }],
      }),
    )
  })

  it('shows the first clean-up of a project turned on by its group, and turns off only the project', async () => {
    world.set({ group: { deleteMergedBranches: true }, project: { baseBranch: 'dev' } })
    show()
    expect(await screen.findByText('feature/a')).toBeTruthy()
    expect(picked()).toBe('Group: On')
    press('Turn off')
    expect(screen.queryByRole('region')).toBeNull()
    expect(picked()).toBe('Off')
    await waitFor(() =>
      expect(world.get().project).toEqual({
        baseBranch: 'dev',
        deleteMergedBranches: false,
      }),
    )
    expect(world.updateProject.mock.calls[0]![0].body.metadata.colour).toBe('red')
    expect(screen.queryByRole('region')).toBeNull()
  })

  it('comes back with why when turning off is refused, and keeps what is typed', async () => {
    world.set({ project: { deleteMergedBranches: true } })
    world.updateProject.mockRejectedValueOnce(new Error('Down.'))
    show()
    await screen.findByText('feature/a')
    fireEvent.change(screen.getByLabelText(/Base branch/), { target: { value: 'main' } })
    press('Turn off')
    expect(picked()).toBe('Off')
    expect((await screen.findByRole('alert')).textContent).toBe('Down.')
    expect(picked()).toBe('On')
    expect(screen.getByText('feature/a')).toBeTruthy()
    expect((screen.getByLabelText(/Base branch/) as HTMLInputElement).value).toBe('main')
  })

  it('shows nothing, not even the reading, for a project confirmed before', async () => {
    world.set({ project: { deleteMergedBranches: true } })
    world.readBranchCleanUp.mockResolvedValue({ ...LIST, confirmed: true, remove: [] })
    show()
    expect(screen.queryByRole('region')).toBeNull()
    await waitFor(() => expect(world.readBranchCleanUp).toHaveBeenCalledTimes(1))
    await act(async () => {})
    expect(screen.queryByRole('region')).toBeNull()
  })

  it('takes the card away again when saving on is refused', async () => {
    world.updateProject.mockRejectedValueOnce(new Error('Down.'))
    show()
    pick(1)
    press('Save')
    expect((await screen.findByRole('alert')).textContent).toBe('Down.')
    expect(screen.queryByRole('region')).toBeNull()
    expect(picked()).toBe('On')
    expect(world.readBranchCleanUp).not.toHaveBeenCalled()
  })
})
