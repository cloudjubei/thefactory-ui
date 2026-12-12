import { describe, expect, it } from 'vitest'
import type { ProjectRenameRecord } from 'thefactory-tools/types'

import {
  pendingProjectRenames,
  projectIdsInPath,
  renamedProjectRoute,
  rewriteRenamedProjectPath,
} from './projectRenameRouteUtils'

const at = (minute: number) => `2026-12-12T10:${String(minute).padStart(2, '0')}:00.000Z`
const OLD_TO_NEW: ProjectRenameRecord = { fromId: 'old-app', toId: 'new-app', renamedAt: at(1) }
const NEW_TO_NEWEST: ProjectRenameRecord = {
  fromId: 'new-app',
  toId: 'newest-app',
  renamedAt: at(2),
}
const known = (...ids: string[]) => new Set(ids)

describe('rewriteRenamedProjectPath', () => {
  it('moves a project route to the new id, keeping the rest of the path, the query and the hash', () => {
    expect(
      rewriteRenamedProjectPath('/projects/old-app/stories/s1?feature=f1#top', known('new-app'), [
        OLD_TO_NEW,
      ]),
    ).toBe('/projects/new-app/stories/s1?feature=f1#top')
  })

  it('follows a chain of renames to the id the project goes by now', () => {
    expect(
      rewriteRenamedProjectPath('/projects/old-app', known('newest-app'), [
        NEW_TO_NEWEST,
        OLD_TO_NEW,
      ]),
    ).toBe('/projects/newest-app')
  })

  it('moves the project inside an encoded chat key segment', () => {
    const key = encodeURIComponent('/projects/old-app/topics/t1')
    expect(
      rewriteRenamedProjectPath(`/projects/old-app/chat/${key}`, known('new-app'), [OLD_TO_NEW]),
    ).toBe(`/projects/new-app/chat/${encodeURIComponent('/projects/new-app/topics/t1')}`)
  })

  it('moves the project inside a chat key spread over the path', () => {
    expect(
      rewriteRenamedProjectPath('/projects/old-app/chat/projects/old-app/topics/t1', known(), [
        OLD_TO_NEW,
      ]),
    ).toBe('/projects/new-app/chat/projects/new-app/topics/t1')
  })

  it('moves a settings route naming the project', () => {
    expect(
      rewriteRenamedProjectPath('/settings/project/old-app', known('new-app'), [OLD_TO_NEW]),
    ).toBe('/settings/project/new-app')
  })

  it('encodes a new id that needs it', () => {
    const rename = { fromId: 'old-app', toId: 'new app', renamedAt: at(1) }
    expect(rewriteRenamedProjectPath('/projects/old-app/git', known(), [rename])).toBe(
      '/projects/new%20app/git',
    )
  })

  it('reads an encoded old id', () => {
    const rename = { fromId: 'old app', toId: 'new-app', renamedAt: at(1) }
    expect(rewriteRenamedProjectPath('/projects/old%20app', known(), [rename])).toBe(
      '/projects/new-app',
    )
  })

  it('leaves a project that is listed under the old id where it is', () => {
    expect(
      rewriteRenamedProjectPath('/projects/old-app/stories', known('old-app'), [OLD_TO_NEW]),
    ).toBeUndefined()
  })

  it('leaves a route no rename names', () => {
    expect(
      rewriteRenamedProjectPath('/projects/other/stories', known(), [OLD_TO_NEW]),
    ).toBeUndefined()
    expect(rewriteRenamedProjectPath('/groups/old-app/home', known(), [OLD_TO_NEW])).toBeUndefined()
    expect(rewriteRenamedProjectPath('/stories/old-app', known(), [OLD_TO_NEW])).toBeUndefined()
  })

  it('keeps a segment that is not valid percent-encoding', () => {
    expect(rewriteRenamedProjectPath('/projects/%E0%A4%A', known(), [OLD_TO_NEW])).toBeUndefined()
  })

  it('leaves a query naming the old id as it is', () => {
    expect(rewriteRenamedProjectPath('/projects/old-app?from=old-app', known(), [OLD_TO_NEW])).toBe(
      '/projects/new-app?from=old-app',
    )
  })

  it('reads a hash before any query', () => {
    expect(rewriteRenamedProjectPath('/projects/old-app#a?b', known(), [OLD_TO_NEW])).toBe(
      '/projects/new-app#a?b',
    )
  })
})

describe('projectIdsInPath', () => {
  it('lists every project the path names, inside chat keys too', () => {
    const key = encodeURIComponent('/projects/b/topics/t1')
    expect(projectIdsInPath(`/projects/a/chat/${key}?x=/projects/c`)).toEqual(['a', 'b'])
  })

  it('lists the project of a settings route', () => {
    expect(projectIdsInPath('/settings/project/a')).toEqual(['a'])
  })

  it('lists none for a route without a project', () => {
    expect(projectIdsInPath('/groups/g/home')).toEqual([])
    expect(projectIdsInPath('/projects')).toEqual([])
    expect(projectIdsInPath('/projects/')).toEqual([])
  })
})

describe('renamedProjectRoute', () => {
  const state = {
    projectsLoaded: true,
    renamesLoaded: true,
    knownIds: known('new-app'),
    renames: [OLD_TO_NEW],
  }

  it('shows a route of a listed project', () => {
    expect(renamedProjectRoute('/projects/new-app', state)).toEqual({ kind: 'show' })
  })

  it('shows a route without a project', () => {
    expect(renamedProjectRoute('/settings', { ...state, renamesLoaded: false })).toEqual({
      kind: 'show',
    })
  })

  it('shows any route until the projects are listed', () => {
    expect(
      renamedProjectRoute('/projects/old-app', {
        ...state,
        projectsLoaded: false,
        renamesLoaded: false,
      }),
    ).toEqual({ kind: 'show' })
  })

  it('waits for the rename map before showing a project that is not listed', () => {
    expect(renamedProjectRoute('/projects/old-app', { ...state, renamesLoaded: false })).toEqual({
      kind: 'wait',
    })
  })

  it('sends a renamed project to its new id', () => {
    expect(renamedProjectRoute('/projects/old-app/git?x=1', state)).toEqual({
      kind: 'redirect',
      to: '/projects/new-app/git?x=1',
    })
  })

  it('shows a project no rename names once the map is known', () => {
    expect(renamedProjectRoute('/projects/gone', state)).toEqual({ kind: 'show' })
  })
})

describe('pendingProjectRenames', () => {
  it('lists the renames whose old id is not a project now, oldest first', () => {
    expect(pendingProjectRenames([NEW_TO_NEWEST, OLD_TO_NEW], known('newest-app'))).toEqual([
      OLD_TO_NEW,
      NEW_TO_NEWEST,
    ])
  })

  it('leaves out a rename whose old id names a project again', () => {
    expect(pendingProjectRenames([OLD_TO_NEW], known('old-app', 'new-app'))).toEqual([])
  })

  it('leaves out a rename to the same id', () => {
    expect(pendingProjectRenames([{ fromId: 'a', toId: 'a', renamedAt: at(1) }], known())).toEqual(
      [],
    )
  })
})
