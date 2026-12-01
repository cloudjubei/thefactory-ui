import { describe, expect, it } from 'vitest'
import { groupFilesRows, groupGitRows, groupKnowledgeRows } from './groupMemberTabs'

const titleOf = (id: string) => ({ web: 'Web', api: 'API' })[id] ?? id
const ok = { ok: true as const, result: { code: 0, stdout: '', stderr: '' } }

describe('groupFilesRows', () => {
  it('names a member’s first top entries and counts the rest', () => {
    expect(
      groupFilesRows(
        [
          { projectId: 'web', result: ['src', 'docs', 'public', 'README.md', 'a', 'b'] },
          { projectId: 'api', result: ['server.ts'] },
        ],
        titleOf,
      ),
    ).toEqual([
      {
        projectId: 'web',
        title: 'Web',
        detail: 'src, docs, public, README.md +2',
        tone: 'neutral',
      },
      { projectId: 'api', title: 'API', detail: 'server.ts', tone: 'neutral' },
    ])
  })

  it('says a member is empty, and carries why one could not be read', () => {
    expect(
      groupFilesRows(
        [
          { projectId: 'web', result: [] },
          { projectId: 'gone', error: 'Project gone has no checkout here.' },
          { projectId: 'odd' },
        ],
        titleOf,
      ),
    ).toEqual([
      { projectId: 'web', title: 'Web', detail: 'Empty', tone: 'muted' },
      {
        projectId: 'gone',
        title: 'gone',
        detail: 'Project gone has no checkout here.',
        tone: 'muted',
      },
      { projectId: 'odd', title: 'odd', detail: 'Empty', tone: 'muted' },
    ])
  })
})

describe('groupGitRows', () => {
  it('counts each changed file once, with the branch it is on', () => {
    expect(
      groupGitRows(
        [
          {
            projectId: 'web',
            result: {
              ...ok,
              branch: 'feature/cart',
              status: { staged: ['a.ts'], unstaged: ['a.ts', 'b.ts'], untracked: ['c.ts'] },
            },
          },
          {
            projectId: 'api',
            result: {
              ...ok,
              branch: 'main',
              status: { staged: [], unstaged: ['x'], untracked: [] },
            },
          },
        ],
        titleOf,
      ),
    ).toEqual([
      {
        projectId: 'web',
        title: 'Web',
        branch: 'feature/cart',
        detail: '3 changes',
        tone: 'attention',
      },
      { projectId: 'api', title: 'API', branch: 'main', detail: '1 change', tone: 'attention' },
    ])
  })

  it('says a clean member has no changes, and a member mid-merge is merging', () => {
    const rows = groupGitRows(
      [
        {
          projectId: 'web',
          result: { ...ok, status: { staged: [], unstaged: [], untracked: [] } },
        },
        { projectId: 'api', result: ok },
        {
          projectId: 'admin',
          result: {
            ...ok,
            branch: 'dev',
            status: {
              staged: [],
              unstaged: ['m.ts'],
              untracked: [],
              merging: { message: 'Merge', conflictedFiles: ['m.ts'] },
            },
          },
        },
      ],
      titleOf,
    )
    expect(rows.map((r) => [r.detail, r.tone, r.branch])).toEqual([
      ['No changes', 'neutral', undefined],
      ['No changes', 'neutral', undefined],
      ['Merging · 1 change', 'attention', 'dev'],
    ])
  })

  it('carries git’s own failure, and a member it could not read', () => {
    expect(
      groupGitRows(
        [
          { projectId: 'web', result: { ok: false, error: 'not a git repository' } },
          { projectId: 'api', result: { ok: false, error: '' } },
          { projectId: 'gone', error: 'Project gone has no checkout here.' },
        ],
        titleOf,
      ).map((r) => [r.detail, r.tone]),
    ).toEqual([
      ['not a git repository', 'muted'],
      ['Git couldn’t read it', 'muted'],
      ['Project gone has no checkout here.', 'muted'],
    ])
  })
})

describe('groupKnowledgeRows', () => {
  it('reads a member’s purpose, or says there is no overview or checkout yet', () => {
    expect(
      groupKnowledgeRows(
        [
          {
            projectId: 'web',
            result: {
              hasCheckout: true,
              overview: { purpose: { text: 'Sells shoes.' } },
            } as never,
          },
          { projectId: 'api', result: { hasCheckout: true } },
          { projectId: 'away', result: { hasCheckout: false } },
          { projectId: 'broken', error: 'map unreadable' },
          { projectId: 'odd' },
        ],
        titleOf,
      ).map((r) => [r.projectId, r.detail, r.tone]),
    ).toEqual([
      ['web', 'Sells shoes.', 'neutral'],
      ['api', 'No overview yet', 'muted'],
      ['away', 'No checkout here', 'muted'],
      ['broken', 'map unreadable', 'muted'],
      ['odd', 'No overview yet', 'muted'],
    ])
  })
})
