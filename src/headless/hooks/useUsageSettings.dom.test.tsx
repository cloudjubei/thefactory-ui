import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { UsageScopeView } from 'thefactory-tools/types'

const mocks = vi.hoisted(() => ({
  projects: null as unknown,
  groups: null as unknown,
  useUsageView: vi.fn(),
}))

vi.mock('../contexts/ProjectsContext', () => ({ useProjectsOptional: () => mocks.projects }))
vi.mock('../contexts/ProjectsGroupsContext', () => ({
  useOptionalProjectsGroups: () => mocks.groups,
}))
vi.mock('./useUsageView', () => ({ useUsageView: mocks.useUsageView }))

import { useUsageSettings } from './useUsageSettings'

const reasons = { 'no-plan-set': 0, 'no-price': 0, 'tokens-incomplete': 0, 'sign-in-unreadable': 0 }

const VIEW: UsageScopeView = {
  scope: { kind: 'all' },
  range: '30d',
  fromDay: '2026-11-22',
  toDay: '2026-12-21',
  bucket: 'week',
  totals: {
    spentMicroUSD: 0,
    billedPerTokenMicroUSD: 0,
    planFeesMicroUSD: 0,
    planFeesApportioned: false,
    includedListValueMicroUSD: 0,
    overageListValueMicroUSD: 0,
    calls: 3,
    unpriced: { calls: 0, byReason: reasons },
  },
  plans: [],
  byKind: [],
  byProject: [
    {
      key: 'p1',
      billedPerTokenMicroUSD: 1,
      includedListValueMicroUSD: 0,
      calls: 3,
      unpricedCalls: 0,
    },
  ],
  byModel: [],
  overTime: [],
}

beforeEach(() => {
  mocks.projects = {
    activeProjectId: 'p1',
    activeProject: { id: 'p1', title: 'Tools' },
    allProjects: [{ id: 'p1', title: 'Tools' }],
  }
  mocks.groups = { activeGroupId: 'g1', getGroupById: () => ({ id: 'g1', title: 'Factory' }) }
  mocks.useUsageView.mockReset()
  mocks.useUsageView.mockReturnValue({ view: VIEW, computing: false, error: undefined })
})
afterEach(cleanup)

describe('useUsageSettings', () => {
  it('starts on all projects over 30 days, naming the active project and group', () => {
    const { result } = renderHook(() => useUsageSettings())
    expect(result.current.scope).toBe('all')
    expect(result.current.range).toBe('30d')
    expect(result.current.scopeOptions.map((o) => o.label)).toEqual([
      'All projects',
      'Project: Tools',
      'Group: Factory',
    ])
    expect(mocks.useUsageView).toHaveBeenLastCalledWith('all', '30d')
  })

  it('reads the picked project or group and range', () => {
    const { result } = renderHook(() => useUsageSettings())
    act(() => result.current.onScopeChange('group'))
    act(() => result.current.onRangeChange('1y'))
    expect(mocks.useUsageView).toHaveBeenLastCalledWith('group:g1', '1y')
    expect(result.current.byOptions[1]?.label).toBe('Project in group')
  })

  it('names projects in the table by their titles', () => {
    const { result } = renderHook(() => useUsageSettings())
    act(() => result.current.onByChange('project'))
    expect(result.current.page?.table.rows[0]?.name).toBe('Tools')
  })

  it('falls back to all projects, choices disabled, with no project or group around', () => {
    mocks.projects = null
    mocks.groups = null
    const { result } = renderHook(() => useUsageSettings())
    act(() => result.current.onScopeChange('project'))
    expect(result.current.scope).toBe('all')
    expect(result.current.scopeOptions.filter((o) => o.disabled).map((o) => o.value)).toEqual([
      'project',
      'group',
    ])
    expect(mocks.useUsageView).toHaveBeenLastCalledWith('all', '30d')
  })

  it('passes on computing and the error, with no page before the first view', () => {
    mocks.useUsageView.mockReturnValue({ view: undefined, computing: true, error: 'down' })
    const { result } = renderHook(() => useUsageSettings())
    expect(result.current).toMatchObject({ page: undefined, computing: true, error: 'down' })
  })
})
