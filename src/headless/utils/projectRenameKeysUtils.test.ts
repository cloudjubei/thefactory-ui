import { afterEach, describe, expect, it, vi } from 'vitest'
import { getChatContextKey, getChatsProjectsFolder } from 'thefactory-tools/utils'

import type { SyncKVStorage } from '../hooks/useStorageBackedState'
import { CHAT_DRAFT_STORAGE_PREFIX } from './chatDraftConstants'
import {
  APP_LAST_OPENED_STORAGE_PREFIX,
  APP_RUN_STRIP_DISMISSED_STORAGE_PREFIX,
  CHAT_LAST_READ_STORAGE_PREFIX,
  CHATS_SEEN_STORAGE_KEY,
  MERGE_PREFS_STORAGE_PREFIX,
  PROJECT_SETTINGS_STORAGE_PREFIX,
  PROJECT_VIEW_STORAGE_PREFIX,
} from './projectStorageKeysConstants'
import {
  moveProjectRenameStorage,
  projectRenameKeyMoves,
  projectRenameRecordKey,
  readProjectRenamed,
  renameProjectInChatKey,
  renameProjectInChatsSeen,
  renameProjectInList,
  renameProjectStorageKey,
} from './projectRenameKeysUtils'

vi.mock('thefactory-tools/utils', async (importOriginal) => {
  const actual = await importOriginal<typeof import('thefactory-tools/utils')>()
  return { ...actual, getChatsProjectsFolder: vi.fn(actual.getChatsProjectsFolder) }
})

const rename = { fromId: 'old-app', toId: 'new-app' }

function memoryStorage(
  entries: Record<string, string>,
  slots: { remove?: boolean } = { remove: true },
): SyncKVStorage & { data: Map<string, string> } {
  const data = new Map(Object.entries(entries))
  const storage: SyncKVStorage & { data: Map<string, string> } = {
    data,
    get: (key) => data.get(key) ?? null,
    set: (key, value) => void data.set(key, value),
    keys: () => [...data.keys()],
  }
  if (slots.remove) storage.remove = (key) => void data.delete(key)
  return storage
}

describe('readProjectRenamed', () => {
  it('reads a renamed event', () => {
    expect(
      readProjectRenamed({ action: 'renamed', projectId: 'new-app', previousProjectId: 'old-app' }),
    ).toEqual(rename)
  })

  it.each([
    ['nothing', undefined],
    ['null', null],
    ['a string', 'renamed'],
    ['another action', { action: 'updated', projectId: 'new-app', previousProjectId: 'old-app' }],
    ['no previous id', { action: 'renamed', projectId: 'new-app' }],
    ['no new id', { action: 'renamed', previousProjectId: 'old-app' }],
    ['an empty id', { action: 'renamed', projectId: '', previousProjectId: 'old-app' }],
    ['a number id', { action: 'renamed', projectId: 7, previousProjectId: 'old-app' }],
    ['the same id', { action: 'renamed', projectId: 'old-app', previousProjectId: 'old-app' }],
  ])('ignores %s', (_label, data) => {
    expect(readProjectRenamed(data)).toBeUndefined()
  })
})

describe('renameProjectInList', () => {
  it('gives the renamed project its new id in place and keeps its other fields', () => {
    const projects = [
      { id: 'a', title: 'A' },
      { id: 'old-app', title: 'Old', updatedAt: '2026-01-01' },
      { id: 'old-app-2' },
    ]
    expect(renameProjectInList(projects, rename)).toEqual([
      { id: 'a', title: 'A' },
      { id: 'new-app', title: 'Old', updatedAt: '2026-01-01' },
      { id: 'old-app-2' },
    ])
  })

  it('drops the old entry when the new id is already listed', () => {
    expect(
      renameProjectInList([{ id: 'old-app' }, { id: 'new-app', title: 'New' }], rename),
    ).toEqual([{ id: 'new-app', title: 'New' }])
  })

  it('returns the same list when the project is not in it', () => {
    const projects = [{ id: 'a' }]
    expect(renameProjectInList(projects, rename)).toBe(projects)
  })
})

describe('renameProjectInChatKey', () => {
  it.each([
    ['/projects/old-app', '/projects/new-app'],
    ['/projects/old-app/topics/t1', '/projects/new-app/topics/t1'],
    [
      '/projects/old-app/stories/s1/features/f1/agents/r1',
      '/projects/new-app/stories/s1/features/f1/agents/r1',
    ],
  ])('moves %s', (key, expected) => {
    expect(renameProjectInChatKey(key, rename)).toBe(expected)
  })

  it.each([
    '/projects/old-app-2',
    '/projects/old-app-2/topics/t1',
    '/projects/other/stories/old-app',
    '/groups/old-app',
    '/general_123',
    'projects/old-app',
  ])('leaves %s', (key) => {
    expect(renameProjectInChatKey(key, rename)).toBe(key)
  })

  it.each([
    { projectId: 'old-app' },
    { projectId: 'old-app', topicId: 't1' },
    { projectId: 'old-app', featureRequestId: 'fr1' },
    { projectId: 'old-app', storyId: 's1', featureId: 'f1', agentRunId: 'r1' },
    { projectId: 'old-app', agentRunId: 'r2' },
  ])('moves the tools chat key of %o', (fields) => {
    const context = { type: 'PROJECT', ...fields } as Parameters<typeof getChatContextKey>[0]
    expect(renameProjectInChatKey(getChatContextKey(context), rename)).toBe(
      getChatContextKey({ ...context, projectId: 'new-app' }),
    )
  })

  it('leaves a group chat key of a group named like the project', () => {
    const key = getChatContextKey({ type: 'GROUP', groupId: 'old-app' } as Parameters<
      typeof getChatContextKey
    >[0])
    expect(renameProjectInChatKey(key, rename)).toBe(key)
  })

  describe('with a different tools chat layout', () => {
    afterEach(async () => {
      const actual =
        await vi.importActual<typeof import('thefactory-tools/utils')>('thefactory-tools/utils')
      vi.mocked(getChatsProjectsFolder).mockImplementation(actual.getChatsProjectsFolder)
    })

    it('follows the project folder the tools build', () => {
      vi.mocked(getChatsProjectsFolder).mockImplementation((id: string) => `/p/${id}`)
      expect(renameProjectInChatKey('/p/old-app/topics/t1', rename)).toBe('/p/new-app/topics/t1')
      expect(renameProjectInChatKey('/projects/old-app/topics/t1', rename)).toBe(
        '/projects/old-app/topics/t1',
      )
    })
  })
})

describe('renameProjectStorageKey', () => {
  it.each([
    [`${PROJECT_SETTINGS_STORAGE_PREFIX}old-app`, `${PROJECT_SETTINGS_STORAGE_PREFIX}new-app`],
    [`${MERGE_PREFS_STORAGE_PREFIX}old-app`, `${MERGE_PREFS_STORAGE_PREFIX}new-app`],
    [`${APP_LAST_OPENED_STORAGE_PREFIX}old-app`, `${APP_LAST_OPENED_STORAGE_PREFIX}new-app`],
    [
      `${CHAT_LAST_READ_STORAGE_PREFIX}/projects/old-app`,
      `${CHAT_LAST_READ_STORAGE_PREFIX}/projects/new-app`,
    ],
    [
      `${CHAT_LAST_READ_STORAGE_PREFIX}/projects/old-app/topics/t1`,
      `${CHAT_LAST_READ_STORAGE_PREFIX}/projects/new-app/topics/t1`,
    ],
    [
      `${CHAT_DRAFT_STORAGE_PREFIX}/projects/old-app/stories/s1`,
      `${CHAT_DRAFT_STORAGE_PREFIX}/projects/new-app/stories/s1`,
    ],
  ])('moves %s', (key, expected) => {
    expect(renameProjectStorageKey(key, rename)).toBe(expected)
  })

  it.each([
    `${PROJECT_SETTINGS_STORAGE_PREFIX}old-app-2`,
    `${MERGE_PREFS_STORAGE_PREFIX}old-ap`,
    `${APP_LAST_OPENED_STORAGE_PREFIX}other`,
    `${CHAT_LAST_READ_STORAGE_PREFIX}/projects/old-app-2`,
    `${CHAT_DRAFT_STORAGE_PREFIX}/groups/old-app`,
    CHATS_SEEN_STORAGE_KEY,
    'thefactory.appSettings',
    'old-app',
  ])('leaves %s', (key) => {
    expect(renameProjectStorageKey(key, rename)).toBeUndefined()
  })
})

describe('projectRenameKeyMoves', () => {
  it('always lists the keys named by the project id, even with nothing enumerated', () => {
    expect(projectRenameKeyMoves([], rename)).toEqual([
      {
        from: `${PROJECT_SETTINGS_STORAGE_PREFIX}old-app`,
        to: `${PROJECT_SETTINGS_STORAGE_PREFIX}new-app`,
      },
      { from: `${MERGE_PREFS_STORAGE_PREFIX}old-app`, to: `${MERGE_PREFS_STORAGE_PREFIX}new-app` },
      {
        from: `${APP_LAST_OPENED_STORAGE_PREFIX}old-app`,
        to: `${APP_LAST_OPENED_STORAGE_PREFIX}new-app`,
      },
      {
        from: `${PROJECT_VIEW_STORAGE_PREFIX}old-app`,
        to: `${PROJECT_VIEW_STORAGE_PREFIX}new-app`,
      },
      {
        from: `${APP_RUN_STRIP_DISMISSED_STORAGE_PREFIX}old-app`,
        to: `${APP_RUN_STRIP_DISMISSED_STORAGE_PREFIX}new-app`,
      },
    ])
  })

  it('adds the enumerated chat keys once each and skips unrelated ones', () => {
    const moves = projectRenameKeyMoves(
      [
        `${CHAT_DRAFT_STORAGE_PREFIX}/projects/old-app/topics/t1`,
        `${PROJECT_SETTINGS_STORAGE_PREFIX}old-app`,
        `${CHAT_LAST_READ_STORAGE_PREFIX}/projects/old-app`,
        `${CHAT_LAST_READ_STORAGE_PREFIX}/projects/old-app-2`,
        'thefactory.appSettings',
      ],
      rename,
    )
    expect(moves.map((m) => m.from)).toEqual([
      `${PROJECT_SETTINGS_STORAGE_PREFIX}old-app`,
      `${MERGE_PREFS_STORAGE_PREFIX}old-app`,
      `${APP_LAST_OPENED_STORAGE_PREFIX}old-app`,
      `${PROJECT_VIEW_STORAGE_PREFIX}old-app`,
      `${APP_RUN_STRIP_DISMISSED_STORAGE_PREFIX}old-app`,
      `${CHAT_DRAFT_STORAGE_PREFIX}/projects/old-app/topics/t1`,
      `${CHAT_LAST_READ_STORAGE_PREFIX}/projects/old-app`,
    ])
    expect(moves[5].to).toBe(`${CHAT_DRAFT_STORAGE_PREFIX}/projects/new-app/topics/t1`)
  })
})

describe('renameProjectInChatsSeen', () => {
  it('moves the renamed project chats and keeps the rest', () => {
    expect(
      renameProjectInChatsSeen(
        {
          '/projects/old-app': '2026-01-01',
          '/projects/old-app/topics/t1': '2026-01-02',
          '/projects/old-app-2': '2026-01-03',
          '/groups/g1': '2026-01-04',
        },
        rename,
      ),
    ).toEqual({
      '/projects/new-app': '2026-01-01',
      '/projects/new-app/topics/t1': '2026-01-02',
      '/projects/old-app-2': '2026-01-03',
      '/groups/g1': '2026-01-04',
    })
  })

  it('keeps a value already stored under the new key', () => {
    expect(
      renameProjectInChatsSeen(
        { '/projects/new-app': '2026-02-01', '/projects/old-app': '2026-01-01' },
        rename,
      ),
    ).toEqual({ '/projects/new-app': '2026-02-01' })
  })

  it('returns the same map when nothing belongs to the project', () => {
    const map = { '/groups/g1': '2026-01-04' }
    expect(renameProjectInChatsSeen(map, rename)).toBe(map)
  })
})

describe('moveProjectRenameStorage', () => {
  const seededEntries = () => ({
    [`${PROJECT_SETTINGS_STORAGE_PREFIX}old-app`]: '{"notifications":{"categories":{}}}',
    [`${MERGE_PREFS_STORAGE_PREFIX}old-app`]: '{"deleteBranch":true}',
    [`${APP_LAST_OPENED_STORAGE_PREFIX}old-app`]: '2026-01-01T00:00:00.000Z',
    [`${CHAT_LAST_READ_STORAGE_PREFIX}/projects/old-app/topics/t1`]: '2026-01-02T00:00:00.000Z',
    [`${CHAT_DRAFT_STORAGE_PREFIX}/projects/old-app`]: '{"text":"hi"}',
    [`${PROJECT_SETTINGS_STORAGE_PREFIX}other`]: '{"x":1}',
    [CHATS_SEEN_STORAGE_KEY]: JSON.stringify({
      '/projects/old-app': '2026-01-03',
      '/groups/g1': '2026-01-04',
    }),
  })

  it('moves every per-project key and the seen map to the new id', () => {
    const storage = memoryStorage(seededEntries())
    moveProjectRenameStorage(storage, rename)
    expect(Object.fromEntries(storage.data)).toEqual({
      [`${PROJECT_SETTINGS_STORAGE_PREFIX}new-app`]: '{"notifications":{"categories":{}}}',
      [`${MERGE_PREFS_STORAGE_PREFIX}new-app`]: '{"deleteBranch":true}',
      [`${APP_LAST_OPENED_STORAGE_PREFIX}new-app`]: '2026-01-01T00:00:00.000Z',
      [`${CHAT_LAST_READ_STORAGE_PREFIX}/projects/new-app/topics/t1`]: '2026-01-02T00:00:00.000Z',
      [`${CHAT_DRAFT_STORAGE_PREFIX}/projects/new-app`]: '{"text":"hi"}',
      [`${PROJECT_SETTINGS_STORAGE_PREFIX}other`]: '{"x":1}',
      [CHATS_SEEN_STORAGE_KEY]: JSON.stringify({
        '/projects/new-app': '2026-01-03',
        '/groups/g1': '2026-01-04',
      }),
    })
  })

  it('without removal empties the old keys', () => {
    const storage = memoryStorage(seededEntries(), {})
    moveProjectRenameStorage(storage, rename)
    expect(storage.data.get(`${MERGE_PREFS_STORAGE_PREFIX}old-app`)).toBe('')
    expect(storage.data.get(`${MERGE_PREFS_STORAGE_PREFIX}new-app`)).toBe('{"deleteBranch":true}')
  })

  it('keeps a value already stored under the new id and drops the old one', () => {
    const storage = memoryStorage({
      [`${APP_LAST_OPENED_STORAGE_PREFIX}old-app`]: 'old',
      [`${APP_LAST_OPENED_STORAGE_PREFIX}new-app`]: 'new',
    })
    moveProjectRenameStorage(storage, rename)
    expect(Object.fromEntries(storage.data)).toEqual({
      [`${APP_LAST_OPENED_STORAGE_PREFIX}new-app`]: 'new',
    })
  })

  it('treats an emptied key as nothing stored', () => {
    const storage = memoryStorage(
      {
        [`${MERGE_PREFS_STORAGE_PREFIX}old-app`]: '',
        [`${APP_LAST_OPENED_STORAGE_PREFIX}old-app`]: 'old',
        [`${APP_LAST_OPENED_STORAGE_PREFIX}new-app`]: '',
      },
      {},
    )
    moveProjectRenameStorage(storage, rename)
    expect(storage.data.has(`${MERGE_PREFS_STORAGE_PREFIX}new-app`)).toBe(false)
    expect(storage.data.get(`${APP_LAST_OPENED_STORAGE_PREFIX}new-app`)).toBe('old')
  })

  it('moves nothing chat-keyed when listing the keys throws', () => {
    const storage = memoryStorage(seededEntries())
    storage.keys = () => {
      throw new Error('locked')
    }
    moveProjectRenameStorage(storage, rename)
    expect(storage.data.has(`${CHAT_DRAFT_STORAGE_PREFIX}/projects/old-app`)).toBe(true)
    expect(storage.data.has(`${MERGE_PREFS_STORAGE_PREFIX}new-app`)).toBe(true)
  })

  it.each([
    ['unreadable', '{nope'],
    ['an array', '["/projects/old-app"]'],
    ['null', 'null'],
    ['with nothing of the project', '{"/groups/g1":"2026-01-04"}'],
  ])('leaves a seen map that is %s', (_label, raw) => {
    const storage = memoryStorage({ [CHATS_SEEN_STORAGE_KEY]: raw })
    moveProjectRenameStorage(storage, rename)
    expect(storage.data.get(CHATS_SEEN_STORAGE_KEY)).toBe(raw)
  })

  it('does nothing on an empty storage', () => {
    const storage = memoryStorage({})
    moveProjectRenameStorage(storage, rename)
    expect(storage.data.size).toBe(0)
  })

  it('carries on when the storage throws', () => {
    const storage = memoryStorage(seededEntries())
    storage.set = () => {
      throw new Error('quota')
    }
    expect(() => moveProjectRenameStorage(storage, rename)).not.toThrow()
  })
})

describe('projectRenameRecordKey', () => {
  const record = { fromId: 'a', toId: 'b', renamedAt: '2026-12-12T10:00:00.000Z' }

  it('is the same for the same rename', () => {
    expect(projectRenameRecordKey({ ...record })).toBe(projectRenameRecordKey(record))
  })

  it('tells apart renames that differ in any field', () => {
    const keys = new Set([
      projectRenameRecordKey(record),
      projectRenameRecordKey({ ...record, fromId: 'c' }),
      projectRenameRecordKey({ ...record, toId: 'c' }),
      projectRenameRecordKey({ ...record, renamedAt: '2026-12-12T11:00:00.000Z' }),
      projectRenameRecordKey({ fromId: 'a', toId: 'b2', renamedAt: record.renamedAt }),
    ])
    expect(keys.size).toBe(5)
  })
})
