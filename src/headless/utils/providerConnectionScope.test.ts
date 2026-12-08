import { describe, expect, it, vi } from 'vitest'
import {
  connectionNotUsedHere,
  connectionScopeKind,
  connectionScopeLabel,
  connectionScopeOf,
  connectionScopeSections,
  connectionsUsableIn,
  connectionUseContext,
  connectionUsedInTitle,
  scopeForUsedIn,
  toggleUsedBy,
  usedByDraftOf,
  usedByChanged,
  usedByEverywhere,
  usedByHint,
  usedByOptions,
  usedByScopeOf,
  withConnectionScope,
  withSignInScope,
} from './providerConnectionScope'
import type { ProviderOAuthActions } from './providerConnectionFormTypes'
import type { ConnectionScopeNames } from './providerConnectionScopeTypes'

const NAMES: ConnectionScopeNames = {
  groups: [
    { id: 'orb', title: 'ORB', type: 'MAIN' },
    { id: 'cotterly', title: 'Cotterly', type: 'MAIN' },
    { id: 'mobile', title: 'Mobile apps', type: 'SCOPE' },
  ],
  projects: [
    { id: 'cornice', title: 'Cornice', mainGroupId: 'orb' },
    { id: 'android', title: 'Cotterly Android', mainGroupId: 'cotterly' },
    { id: 'ios', title: 'Cotterly iOS', mainGroupId: 'mobile' },
    { id: 'loose', title: 'Loose' },
  ],
}

const EVERYWHERE = { id: 'jira', name: 'Acme Jira' }
const ORB_ONLY = { id: 'orb-jira', name: 'ORB Jira', scope: { groupIds: ['orb'] } }
const AZURE = { id: 'azure', name: 'Cotterly boards', scope: { groupIds: ['cotterly'] } }
const ANDROID = { id: 'gh', name: 'Android GitHub', scope: { projectIds: ['android'] } }
const MOBILE = { id: 'slack', name: 'Mobile Slack', scope: { groupIds: ['mobile'] } }
const NOWHERE = { id: 'old', name: 'Old Jira', scope: {} }

describe('connectionScopeOf', () => {
  it('reads no scope as everywhere', () => {
    expect(connectionScopeOf({ id: 'a' })).toBeUndefined()
    expect(connectionScopeOf({ id: 'a', scope: null })).toBeUndefined()
    expect(connectionScopeOf({ id: 'a', scope: 'orb' })).toBeUndefined()
    expect(connectionScopeOf({ id: 'a', scope: ['orb'] })).toBeUndefined()
  })

  it('keeps only lists of string ids', () => {
    expect(
      connectionScopeOf({ id: 'a', scope: { groupIds: ['orb', 3], projectIds: 'android' } }),
    ).toEqual({ groupIds: ['orb'] })
  })

  it('keeps a scope that names no one', () => {
    expect(connectionScopeOf({ id: 'a', scope: {} })).toEqual({})
  })
})

describe('connectionScopeKind', () => {
  it('tells everywhere, some and nowhere apart', () => {
    expect(connectionScopeKind(undefined)).toBe('everywhere')
    expect(connectionScopeKind({})).toBe('nowhere')
    expect(connectionScopeKind({ groupIds: [], projectIds: [] })).toBe('nowhere')
    expect(connectionScopeKind({ projectIds: ['android'] })).toBe('some')
  })
})

describe('connectionUseContext', () => {
  it('is the group itself for a group', () => {
    expect(connectionUseContext({ groupId: 'mobile' }, NAMES)).toEqual({ groupId: 'mobile' })
  })

  it('adds a project’s main group only when that group is a MAIN group', () => {
    expect(connectionUseContext({ projectId: 'android' }, NAMES)).toEqual({
      projectId: 'android',
      mainGroupId: 'cotterly',
    })
    expect(connectionUseContext({ projectId: 'ios' }, NAMES)).toEqual({ projectId: 'ios' })
    expect(connectionUseContext({ projectId: 'loose' }, NAMES)).toEqual({ projectId: 'loose' })
    expect(connectionUseContext({ projectId: 'gone' }, NAMES)).toEqual({ projectId: 'gone' })
  })
})

describe('connectionsUsableIn', () => {
  const all = [EVERYWHERE, ORB_ONLY, AZURE, ANDROID, MOBILE, NOWHERE]

  it('lists every connection where nothing is named', () => {
    expect(connectionsUsableIn(all, undefined, NAMES)).toEqual(all)
  })

  it('lists a group its own and everywhere ones', () => {
    expect(connectionsUsableIn(all, { groupId: 'cotterly' }, NAMES)).toEqual([EVERYWHERE, AZURE])
    expect(connectionsUsableIn(all, { groupId: 'mobile' }, NAMES)).toEqual([EVERYWHERE, MOBILE])
  })

  it('lists a project its own, its MAIN group’s and everywhere ones', () => {
    expect(connectionsUsableIn(all, { projectId: 'android' }, NAMES)).toEqual([
      EVERYWHERE,
      AZURE,
      ANDROID,
    ])
  })

  it('never gives a project its scope group’s', () => {
    expect(connectionsUsableIn(all, { projectId: 'ios' }, NAMES)).toEqual([EVERYWHERE])
  })

  it('reads a malformed scope as everywhere, as the backend does an absent one', () => {
    const odd = { id: 'odd', name: 'Odd', scope: 'orb' }
    expect(connectionsUsableIn([odd], { groupId: 'cotterly' }, NAMES)).toEqual([odd])
  })
})

describe('connectionScopeLabel', () => {
  it('says Everywhere with no scope', () => {
    expect(connectionScopeLabel(undefined, NAMES)).toBe('Everywhere')
  })

  it('says Not used anywhere for a scope naming no one, or only the deleted', () => {
    expect(connectionScopeLabel({}, NAMES)).toBe('Not used anywhere')
    expect(connectionScopeLabel({ groupIds: ['gone'] }, NAMES)).toBe('Not used anywhere')
  })

  it('names groups, then projects, in the order they are shown', () => {
    expect(connectionScopeLabel({ groupIds: ['orb'] }, NAMES)).toBe('ORB')
    expect(connectionScopeLabel({ projectIds: ['android'], groupIds: ['orb'] }, NAMES)).toBe(
      'ORB · Cotterly Android',
    )
    expect(connectionScopeLabel({ groupIds: ['cotterly', 'orb'] }, NAMES)).toBe('ORB · Cotterly')
  })

  it('counts the names past two', () => {
    expect(
      connectionScopeLabel(
        { groupIds: ['orb', 'cotterly'], projectIds: ['android', 'ios'] },
        NAMES,
      ),
    ).toBe('ORB · Cotterly +2')
  })
})

describe('connectionScopeSections', () => {
  it('heads Everywhere, each group, each project, then Not used anywhere, skipping empty ones', () => {
    const both = { id: 'both', name: 'Both', scope: { groupIds: ['orb'], projectIds: ['android'] } }
    const sections = connectionScopeSections([NOWHERE, ANDROID, both, EVERYWHERE, AZURE], NAMES)
    expect(sections.map((s) => [s.kind, s.title, s.connections.map((c) => c.id)])).toEqual([
      ['everywhere', 'Everywhere', ['jira']],
      ['group', 'ORB', ['both']],
      ['group', 'Cotterly', ['azure']],
      ['project', 'Cotterly Android', ['gh', 'both']],
      ['nowhere', 'Not used anywhere', ['old']],
    ])
  })

  it('keys each section apart', () => {
    const sections = connectionScopeSections([ORB_ONLY, ANDROID, EVERYWHERE, NOWHERE], NAMES)
    expect(sections.map((s) => s.key)).toEqual([
      'everywhere',
      'group:orb',
      'project:android',
      'nowhere',
    ])
  })

  it('puts a connection naming only the deleted under Not used anywhere', () => {
    const gone = { id: 'gone', name: 'Gone', scope: { projectIds: ['deleted'] } }
    expect(connectionScopeSections([gone], NAMES)).toEqual([
      { key: 'nowhere', kind: 'nowhere', title: 'Not used anywhere', connections: [gone] },
    ])
  })

  it('is empty with no connections', () => {
    expect(connectionScopeSections([], NAMES)).toEqual([])
  })
})

describe('Used by drafts', () => {
  it('starts everywhere with nothing chosen when there is no scope', () => {
    expect(usedByDraftOf(undefined)).toEqual({ everywhere: true, groupIds: [], projectIds: [] })
  })

  it('starts from the scope’s ids', () => {
    expect(usedByDraftOf({ groupIds: ['orb'] })).toEqual({
      everywhere: false,
      groupIds: ['orb'],
      projectIds: [],
    })
  })

  it('stores everywhere as null, so the scope is cleared', () => {
    expect(usedByScopeOf({ everywhere: true, groupIds: ['orb'], projectIds: [] })).toBeNull()
  })

  it('stores only the lists that hold ids', () => {
    expect(usedByScopeOf({ everywhere: false, groupIds: ['orb'], projectIds: [] })).toEqual({
      groupIds: ['orb'],
    })
    expect(usedByScopeOf({ everywhere: false, groupIds: [], projectIds: [] })).toEqual({})
  })

  it('toggles a group or project in and out, and leaves everywhere once one is chosen', () => {
    const start = usedByDraftOf(undefined)
    const withOrb = toggleUsedBy(start, 'group', 'orb')
    expect(withOrb).toEqual({ everywhere: false, groupIds: ['orb'], projectIds: [] })
    const withAndroid = toggleUsedBy(withOrb, 'project', 'android')
    expect(withAndroid.projectIds).toEqual(['android'])
    expect(toggleUsedBy(withAndroid, 'group', 'orb').groupIds).toEqual([])
  })

  it('keeps what was chosen across the Everywhere switch', () => {
    const chosen = usedByDraftOf({ groupIds: ['orb'] })
    const on = usedByEverywhere(chosen, true)
    expect(on).toEqual({ everywhere: true, groupIds: ['orb'], projectIds: [] })
    expect(usedByEverywhere(on, false)).toEqual(chosen)
  })

  it('offers every group, then every project, marking those chosen', () => {
    const options = usedByOptions(usedByDraftOf({ projectIds: ['ios'] }), NAMES)
    expect(options.map((o) => [o.kind, o.id, o.label, o.on])).toEqual([
      ['group', 'orb', 'ORB', false],
      ['group', 'cotterly', 'Cotterly', false],
      ['group', 'mobile', 'Mobile apps', false],
      ['project', 'cornice', 'Cornice', false],
      ['project', 'android', 'Cotterly Android', false],
      ['project', 'ios', 'Cotterly iOS', true],
      ['project', 'loose', 'Loose', false],
    ])
  })

  it('marks nothing chosen while everywhere is on', () => {
    const options = usedByOptions(
      usedByEverywhere(usedByDraftOf({ groupIds: ['orb'] }), true),
      NAMES,
    )
    expect(options.some((o) => o.on)).toBe(false)
  })
})

describe('scopeForUsedIn', () => {
  it('scopes a new connection to the group or project it is added from', () => {
    expect(scopeForUsedIn({ groupId: 'cotterly' })).toEqual({ groupIds: ['cotterly'] })
    expect(scopeForUsedIn({ projectId: 'android' })).toEqual({ projectIds: ['android'] })
  })
})

describe('withConnectionScope', () => {
  it('sets one connection’s scope and leaves the rest', () => {
    const next = withConnectionScope([EVERYWHERE, AZURE], 'jira', { groupIds: ['orb'] })
    expect(next).toEqual([{ ...EVERYWHERE, scope: { groupIds: ['orb'] } }, AZURE])
  })

  it('takes the scope off for everywhere', () => {
    expect(withConnectionScope([AZURE], 'azure', null)).toEqual([
      { id: 'azure', name: 'Cotterly boards' },
    ])
  })

  it('answers the same list when the id is not held', () => {
    const list = [AZURE]
    expect(withConnectionScope(list, 'gone', null)).toBe(list)
  })
})

describe('connectionUsedInTitle', () => {
  it('names the group or project, or its id once gone', () => {
    expect(connectionUsedInTitle({ groupId: 'orb' }, NAMES)).toBe('ORB')
    expect(connectionUsedInTitle({ projectId: 'android' }, NAMES)).toBe('Cotterly Android')
    expect(connectionUsedInTitle({ projectId: 'gone' }, NAMES)).toBe('gone')
  })
})

describe('connectionNotUsedHere', () => {
  it('says nothing for a connection the group or project may use', () => {
    expect(connectionNotUsedHere(AZURE, { projectId: 'android' }, NAMES)).toBeUndefined()
  })

  it('says why, as the backend refuses it', () => {
    expect(connectionNotUsedHere(AZURE, { groupId: 'orb' }, NAMES)).toBe(
      "'Cotterly boards' isn't used by ORB; change its Used by in Settings → Connections",
    )
  })
})

describe('withSignInScope', () => {
  function oauthWith() {
    const start = vi.fn(async () => ({ signInId: 's', session: {} as never }))
    const oauth = { setup: {}, start } as unknown as ProviderOAuthActions
    return { oauth, start }
  }

  it('sends the scope with a new sign-in', async () => {
    const { oauth, start } = oauthWith()
    await withSignInScope(oauth, { groupIds: ['cotterly'] }).start('slack', { name: 'Slack' })
    expect(start).toHaveBeenCalledWith('slack', {
      name: 'Slack',
      scope: { groupIds: ['cotterly'] },
    })
  })

  it('leaves a reconnect’s body be: it keeps its own scope', async () => {
    const { oauth, start } = oauthWith()
    await withSignInScope(oauth, { groupIds: ['cotterly'] }).start('jira', {
      name: 'Jira',
      connectionId: 'c1',
    })
    expect(start).toHaveBeenCalledWith('jira', { name: 'Jira', connectionId: 'c1' })
  })

  it('is the same actions without a scope', () => {
    const { oauth } = oauthWith()
    expect(withSignInScope(oauth, undefined)).toBe(oauth)
  })
})

describe('usedByHint', () => {
  it('says what the Used by being edited means', () => {
    expect(usedByHint(usedByDraftOf(undefined))).toBe('Every group and project can use it.')
    expect(usedByHint(usedByDraftOf({ groupIds: ['orb'] }))).toBe(
      'Only the groups and projects chosen can use it. A project also gets its main group’s.',
    )
    expect(usedByHint(usedByDraftOf({}))).toBe(
      'Nothing chosen: only Settings → Connections lists it.',
    )
  })
})

describe('usedByChanged', () => {
  it('is false while the draft stores what is held', () => {
    expect(usedByChanged(undefined, usedByDraftOf(undefined))).toBe(false)
    expect(usedByChanged({ groupIds: ['orb'] }, usedByDraftOf({ groupIds: ['orb'] }))).toBe(false)
    expect(usedByChanged({ groupIds: [] }, usedByDraftOf({}))).toBe(false)
  })

  it('is true once it would store something else', () => {
    expect(usedByChanged(undefined, toggleUsedBy(usedByDraftOf(undefined), 'group', 'orb'))).toBe(
      true,
    )
    expect(usedByChanged({ groupIds: ['orb'] }, usedByEverywhere(usedByDraftOf({}), true))).toBe(
      true,
    )
  })

  it('ignores the order ids were chosen in', () => {
    expect(
      usedByChanged(
        { groupIds: ['orb', 'cotterly'] },
        usedByDraftOf({ groupIds: ['cotterly', 'orb'] }),
      ),
    ).toBe(false)
  })
})
