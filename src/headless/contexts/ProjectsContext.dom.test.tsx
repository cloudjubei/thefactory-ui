import type { ReactNode } from 'react'
import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { SyncKVStorage } from '../hooks/useStorageBackedState'
import { PROJECT_SETTINGS_STORAGE_PREFIX } from '../utils/projectStorageKeysConstants'
import { AppSettingsProvider, useAppSettings } from './AppSettingsContext'
import { ProjectsProvider, useProjects } from './ProjectsContext'

const api = vi.hoisted(() => ({
  listProjects: vi.fn(),
  listProjectRenames: vi.fn(),
  listeners: new Map<string, (data: unknown) => void>(),
  reconnects: new Set<() => void>(),
}))

vi.mock('../api/generated', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/generated')>()
  return {
    ...actual,
    listProjects: api.listProjects,
    listProjectRenames: api.listProjectRenames,
  }
})
vi.mock('../api/ApiContext', () => ({
  useApi: () => ({
    ws: {
      on: (event: string, handler: (data: unknown) => void) => {
        api.listeners.set(event, handler)
        return () => api.listeners.delete(event)
      },
      onReconnect: (handler: () => void) => {
        api.reconnects.add(handler)
        return () => api.reconnects.delete(handler)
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

async function mount(lastActiveProjectId: string, extra: Record<string, string> = {}) {
  const storage = memoryStorage({
    'thefactory.appSettings': JSON.stringify({ userPreferences: { lastActiveProjectId } }),
    [`${PROJECT_SETTINGS_STORAGE_PREFIX}old-app`]: '{"x":1}',
    ...extra,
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

function renameMap(...renames: { fromId: string; toId: string; renamedAt: string }[]) {
  return { data: { renames } }
}

describe('ProjectsProvider on a project rename', () => {
  beforeEach(() => {
    api.listProjects.mockReset()
    api.listProjectRenames.mockReset()
    api.listProjectRenames.mockResolvedValue(renameMap())
    api.listeners.clear()
    api.reconnects.clear()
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

const AT_1 = '2026-12-12T10:01:00.000Z'
const AT_2 = '2026-12-12T10:02:00.000Z'
const OLD_TO_NEW = { fromId: 'old-app', toId: 'new-app', renamedAt: AT_1 }

async function reconnect() {
  await act(async () => {
    for (const handler of api.reconnects) handler()
  })
}

describe('ProjectsProvider catching up on renames it missed', () => {
  beforeEach(() => {
    api.listProjects.mockReset()
    api.listProjectRenames.mockReset()
    api.listeners.clear()
    api.reconnects.clear()
  })

  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('moves the selection, the last project and the stored keys of a rename made while away', async () => {
    api.listProjects.mockResolvedValue(listing(NEW, OTHER))
    api.listProjectRenames.mockResolvedValue(renameMap(OLD_TO_NEW))
    const { hook, storage } = await mount('old-app')
    await waitFor(() => expect(hook.result.current.projects.activeProjectId).toBe('new-app'))
    expect(hook.result.current.settings.settings.userPreferences.lastActiveProjectId).toBe(
      'new-app',
    )
    expect(storage.values.get(`${PROJECT_SETTINGS_STORAGE_PREFIX}new-app`)).toBe('{"x":1}')
    expect(storage.values.has(`${PROJECT_SETTINGS_STORAGE_PREFIX}old-app`)).toBe(false)
    expect(hook.result.current.projects.projectRenames).toEqual([OLD_TO_NEW])
    expect(hook.result.current.projects.isRenamesLoaded).toBe(true)
  })

  it('follows a chain of renames to the id the project goes by now', async () => {
    api.listProjects.mockResolvedValue(listing(project('newest-app', AT_1), OTHER))
    api.listProjectRenames.mockResolvedValue(
      renameMap(OLD_TO_NEW, { fromId: 'new-app', toId: 'newest-app', renamedAt: AT_2 }),
    )
    const { hook, storage } = await mount('old-app')
    await waitFor(() => expect(hook.result.current.projects.activeProjectId).toBe('newest-app'))
    expect(hook.result.current.settings.settings.userPreferences.lastActiveProjectId).toBe(
      'newest-app',
    )
    expect(storage.values.get(`${PROJECT_SETTINGS_STORAGE_PREFIX}newest-app`)).toBe('{"x":1}')
  })

  it('lists the projects without waiting for the rename map', async () => {
    api.listProjects.mockResolvedValue(listing(NEW, OTHER))
    const map = deferred<ReturnType<typeof renameMap>>()
    api.listProjectRenames.mockReturnValue(map.promise)
    const { hook } = await mount('other')
    expect(hook.result.current.projects.isLoaded).toBe(true)
    expect(hook.result.current.projects.isRenamesLoaded).toBe(false)
    await act(async () => map.resolve(renameMap(OLD_TO_NEW)))
    await waitFor(() => expect(hook.result.current.projects.isRenamesLoaded).toBe(true))
  })

  it('keeps going when the map cannot be read, and catches up on the next reconnect', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    api.listProjects.mockResolvedValue(listing(NEW, OTHER))
    api.listProjectRenames.mockRejectedValueOnce(new Error('offline'))
    const { hook, storage } = await mount('old-app')
    await waitFor(() => expect(hook.result.current.projects.isRenamesLoaded).toBe(true))
    expect(warn).toHaveBeenCalled()
    expect(hook.result.current.projects.projectRenames).toEqual([])
    expect(storage.values.get(`${PROJECT_SETTINGS_STORAGE_PREFIX}old-app`)).toBe('{"x":1}')
    api.listProjectRenames.mockResolvedValue(renameMap(OLD_TO_NEW))
    await reconnect()
    await waitFor(() => expect(hook.result.current.projects.activeProjectId).toBe('new-app'))
    expect(storage.values.get(`${PROJECT_SETTINGS_STORAGE_PREFIX}new-app`)).toBe('{"x":1}')
  })

  it('applies a rename once, however often the map is read again', async () => {
    api.listProjects.mockResolvedValue(listing(NEW, OTHER))
    api.listProjectRenames.mockResolvedValue(renameMap(OLD_TO_NEW))
    const { hook } = await mount('old-app')
    await waitFor(() => expect(hook.result.current.projects.activeProjectId).toBe('new-app'))
    const told = vi.fn()
    act(() => void hook.result.current.projects.subscribeProjectRenamed(told))
    await reconnect()
    await emit({ action: 'updated', projectId: 'other' })
    await waitFor(() => expect(api.listProjectRenames).toHaveBeenCalledTimes(2))
    expect(told).not.toHaveBeenCalled()
  })

  it('leaves a project that goes by an old id again alone', async () => {
    api.listProjects.mockResolvedValue(listing(OLD, NEW, OTHER))
    api.listProjectRenames.mockResolvedValue(renameMap(OLD_TO_NEW))
    const { hook, storage } = await mount('old-app')
    await waitFor(() => expect(hook.result.current.projects.isRenamesLoaded).toBe(true))
    expect(hook.result.current.projects.activeProjectId).toBe('old-app')
    expect(storage.values.get(`${PROJECT_SETTINGS_STORAGE_PREFIX}old-app`)).toBe('{"x":1}')
  })

  it('moves nothing while the project list could not be read', async () => {
    api.listProjects.mockRejectedValue(new Error('down'))
    api.listProjectRenames.mockResolvedValue(renameMap(OLD_TO_NEW))
    const { hook, storage } = await mount('old-app')
    await waitFor(() => expect(hook.result.current.projects.isRenamesLoaded).toBe(true))
    expect(storage.values.get(`${PROJECT_SETTINGS_STORAGE_PREFIX}old-app`)).toBe('{"x":1}')
    expect(hook.result.current.settings.settings.userPreferences.lastActiveProjectId).toBe(
      'old-app',
    )
  })

  it('tells subscribers of a missed rename and of a live one, and adds the live one to the map', async () => {
    api.listProjects.mockResolvedValue(listing(project('later', AT_1), OTHER))
    const map = deferred<ReturnType<typeof renameMap>>()
    api.listProjectRenames.mockReturnValue(map.promise)
    const { hook } = await mount('other')
    const told = vi.fn()
    act(() => void hook.result.current.projects.subscribeProjectRenamed(told))
    await act(async () =>
      map.resolve(renameMap({ fromId: 'old-app', toId: 'later', renamedAt: AT_1 })),
    )
    await waitFor(() => expect(told).toHaveBeenCalledWith({ fromId: 'old-app', toId: 'later' }))
    await emit({ action: 'renamed', projectId: 'latest', previousProjectId: 'later' })
    expect(told).toHaveBeenLastCalledWith({ fromId: 'later', toId: 'latest' })
    expect(told).toHaveBeenCalledTimes(2)
    expect(hook.result.current.projects.projectRenames.map((r) => r.toId)).toEqual([
      'later',
      'latest',
    ])
  })
})
