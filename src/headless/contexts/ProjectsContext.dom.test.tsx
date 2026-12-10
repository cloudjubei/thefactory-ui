import type { ReactNode } from 'react'
import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { SyncKVStorage } from '../hooks/useStorageBackedState'
import { PROJECT_SETTINGS_STORAGE_PREFIX } from '../utils/projectStorageKeysConstants'
import { AppSettingsProvider, useAppSettings } from './AppSettingsContext'
import { ProjectsProvider, useProjects } from './ProjectsContext'

const api = vi.hoisted(() => ({
  listProjects: vi.fn(),
  listeners: new Map<string, (data: unknown) => void>(),
}))

vi.mock('../api/generated', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/generated')>()
  return { ...actual, listProjects: api.listProjects }
})
vi.mock('../api/ApiContext', () => ({
  useApi: () => ({
    ws: {
      on: (event: string, handler: (data: unknown) => void) => {
        api.listeners.set(event, handler)
        return () => api.listeners.delete(event)
      },
    },
  }),
}))
vi.mock('../api/AuthContext', () => ({ useAuth: () => ({ token: 'test' }) }))

const project = (id: string, updatedAt: string) => ({
  id,
  title: id,
  updatedAt,
  createdAt: updatedAt,
})
const OLD = project('old-app', '2026-01-01T00:00:00Z')
const NEW = project('new-app', '2026-01-01T00:00:00Z')
const OTHER = project('other', '2026-06-01T00:00:00Z')
const RENAMED = { action: 'renamed', projectId: 'new-app', previousProjectId: 'old-app' }

function memoryStorage(entries: Record<string, string>): SyncKVStorage & {
  values: Map<string, string>
} {
  const values = new Map(Object.entries(entries))
  return {
    values,
    get: (key) => values.get(key) ?? null,
    set: (key, value) => void values.set(key, value),
    remove: (key) => void values.delete(key),
    keys: () => [...values.keys()],
  }
}

function listing(...projects: (typeof OLD)[]) {
  return { data: projects }
}

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((r) => (resolve = r))
  return { promise, resolve }
}

async function emit(data: unknown) {
  await act(async () => {
    api.listeners.get('projects:updated')?.(data)
  })
}

async function mount(lastActiveProjectId: string) {
  const storage = memoryStorage({
    'thefactory.appSettings': JSON.stringify({ userPreferences: { lastActiveProjectId } }),
    [`${PROJECT_SETTINGS_STORAGE_PREFIX}old-app`]: '{"x":1}',
  })
  const hook = renderHook(() => ({ projects: useProjects(), settings: useAppSettings() }), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <AppSettingsProvider storage={storage}>
        <ProjectsProvider>{children}</ProjectsProvider>
      </AppSettingsProvider>
    ),
  })
  await waitFor(() => expect(hook.result.current.projects.isLoaded).toBe(true))
  return { hook, storage }
}

describe('ProjectsProvider on a project rename', () => {
  beforeEach(() => {
    api.listProjects.mockReset()
    api.listeners.clear()
  })

  afterEach(() => cleanup())

  it('keeps the person on the renamed project, with its settings', async () => {
    api.listProjects.mockResolvedValue(listing(OLD, OTHER))
    const { hook, storage } = await mount('old-app')
    expect(hook.result.current.projects.activeProjectId).toBe('old-app')
    api.listProjects.mockResolvedValue(listing(NEW, OTHER))
    await emit(RENAMED)
    await waitFor(() => expect(hook.result.current.projects.activeProjectId).toBe('new-app'))
    expect(hook.result.current.settings.settings.userPreferences.lastActiveProjectId).toBe(
      'new-app',
    )
    expect(storage.values.get(`${PROJECT_SETTINGS_STORAGE_PREFIX}new-app`)).toBe('{"x":1}')
  })

  it('follows the rename when a refresh already fell back to another project', async () => {
    api.listProjects.mockResolvedValue(listing(OLD, OTHER))
    const { hook } = await mount('old-app')
    api.listProjects.mockResolvedValue(listing(NEW, OTHER))
    await emit({ action: 'updated', projectId: 'tools' })
    await waitFor(() => expect(hook.result.current.projects.activeProjectId).toBe('other'))
    await emit(RENAMED)
    await waitFor(() => expect(hook.result.current.projects.activeProjectId).toBe('new-app'))
    expect(hook.result.current.settings.settings.userPreferences.lastActiveProjectId).toBe(
      'new-app',
    )
  })

  it('returns to the renamed project when a refresh from before the rename resolves late', async () => {
    api.listProjects.mockResolvedValue(listing(OLD, OTHER))
    const { hook } = await mount('old-app')
    const stale = deferred<ReturnType<typeof listing>>()
    api.listProjects.mockReturnValueOnce(stale.promise)
    await emit({ action: 'updated', projectId: 'other' })
    const fresh = deferred<ReturnType<typeof listing>>()
    api.listProjects.mockReturnValueOnce(fresh.promise)
    await emit(RENAMED)
    expect(hook.result.current.projects.activeProjectId).toBe('new-app')
    await act(async () => stale.resolve(listing(OLD, OTHER)))
    await act(async () => fresh.resolve(listing(NEW, OTHER)))
    await waitFor(() => expect(hook.result.current.projects.activeProjectId).toBe('new-app'))
  })

  it('leaves a person on another project where they are', async () => {
    api.listProjects.mockResolvedValue(listing(OLD, OTHER))
    const { hook } = await mount('other')
    api.listProjects.mockResolvedValue(listing(NEW, OTHER))
    await emit(RENAMED)
    await waitFor(() =>
      expect(hook.result.current.projects.projects.map((p) => p.id)).toEqual(['new-app', 'other']),
    )
    expect(hook.result.current.projects.activeProjectId).toBe('other')
    expect(hook.result.current.settings.settings.userPreferences.lastActiveProjectId).toBe('other')
  })

  it('stays on a project the person picks after a fallback', async () => {
    api.listProjects.mockResolvedValue(listing(OLD, OTHER))
    const { hook } = await mount('old-app')
    api.listProjects.mockResolvedValue(listing(OTHER))
    await emit({ action: 'deleted', projectId: 'old-app' })
    await waitFor(() => expect(hook.result.current.projects.activeProjectId).toBe('other'))
    act(() => hook.result.current.projects.setActiveProjectId('other'))
    api.listProjects.mockResolvedValue(listing(OLD, OTHER))
    await emit({ action: 'created', projectId: 'old-app' })
    await waitFor(() => expect(hook.result.current.projects.projects).toHaveLength(2))
    expect(hook.result.current.projects.activeProjectId).toBe('other')
  })
})
