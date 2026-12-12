import type { ReactNode } from 'react'
import { cleanup, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { ProjectsContext, type ProjectsContextValue } from '../contexts/ProjectsContext'
import { useRenamedProjectRoute } from './useRenamedProjectRoute'

const RENAME = { fromId: 'old-app', toId: 'new-app', renamedAt: '2026-12-12T10:00:00.000Z' }

function render(url: string, value: Partial<ProjectsContextValue>) {
  const full = {
    isLoaded: true,
    loadError: null,
    allProjects: [{ id: 'new-app' }],
    isRenamesLoaded: true,
    projectRenames: [RENAME],
    ...value,
  } as unknown as ProjectsContextValue
  return renderHook(() => useRenamedProjectRoute(url), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <ProjectsContext.Provider value={full}>{children}</ProjectsContext.Provider>
    ),
  }).result.current
}

describe('useRenamedProjectRoute', () => {
  afterEach(() => cleanup())

  it('replaces a renamed project route with the new id', () => {
    expect(render('/projects/old-app/git#x', {})).toEqual({
      kind: 'redirect',
      to: '/projects/new-app/git#x',
    })
  })

  it('waits while the rename map is not known', () => {
    expect(render('/projects/old-app', { isRenamesLoaded: false })).toEqual({ kind: 'wait' })
  })

  it('shows the route while the project list could not be read', () => {
    expect(
      render('/projects/old-app', { isRenamesLoaded: false, loadError: new Error('down') }),
    ).toEqual({ kind: 'show' })
  })

  it('shows a listed project', () => {
    expect(render('/projects/new-app', {})).toEqual({ kind: 'show' })
  })
})
