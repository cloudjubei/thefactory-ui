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
    { id: 'osc', title: 'OSC', type: 'MAIN' },
    { id: 'covision', title: 'Covision', type: 'MAIN' },
    { id: 'mobile', title: 'Mobile apps', type: 'SCOPE' },
  ],
  projects: [
    { id: 'compass', title: 'Compass', mainGroupId: 'osc' },
    { id: 'android', title: 'Covision Android', mainGroupId: 'covision' },
    { id: 'ios', title: 'Covision iOS', mainGroupId: 'mobile' },
    { id: 'loose', title: 'Loose' },
  ],
}

const EVERYWHERE = { id: 'jira', name: 'Acme Jira' }
const OSC_ONLY = { id: 'osc-jira', name: 'OSC Jira', scope: { groupIds: ['osc'] } }
const AZURE = { id: 'azure', name: 'Covision boards', scope: { groupIds: ['covision'] } }
const ANDROID = { id: 'gh', name: 'Android GitHub', scope: { projectIds: ['android'] } }
const MOBILE = { id: 'slack', name: 'Mobile Slack', scope: { groupIds: ['mobile'] } }
const NOWHERE = { id: 'old', name: 'Old Jira', scope: {} }

describe('connectionScopeOf', () => {
  it('reads no scope as everywhere', () => {
    expect(connectionScopeOf({ id: 'a' })).toBeUndefined()
    expect(connectionScopeOf({ id: 'a', scope: null })).toBeUndefined()
    expect(connectionScopeOf({ id: 'a', scope: 'osc' })).toBeUndefined()
    expect(connectionScopeOf({ id: 'a', scope: ['osc'] })).toBeUndefined()
  })

  it('keeps only lists of string ids', () => {
    expect(
      connectionScopeOf({ id: 'a', scope: { groupIds: ['osc', 3], projectIds: 'android' } }),
    ).toEqual({ groupIds: ['osc'] })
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
      mainGroupId: 'covision',
    })
    expect(connectionUseContext({ projectId: 'ios' }, NAMES)).toEqual({ projectId: 'ios' })
    expect(connectionUseContext({ projectId: 'loose' }, NAMES)).toEqual({ projectId: 'loose' })
    expect(connectionUseContext({ projectId: 'gone' }, NAMES)).toEqual({ projectId: 'gone' })
  })
})

describe('connectionsUsableIn', () => {
  const all = [EVERYWHERE, OSC_ONLY, AZURE, ANDROID, MOBILE, NOWHERE]

  it('lists every connection where nothing is named', () => {
    expect(connectionsUsableIn(all, undefined, NAMES)).toEqual(all)
  })

  it('lists a group its own and everywhere ones', () => {
    expect(connectionsUsableIn(all, { groupId: 'covision' }, NAMES)).toEqual([EVERYWHERE, AZURE])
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
    const odd = { id: 'odd', name: 'Odd', scope: 'osc' }
    expect(connectionsUsableIn([odd], { groupId: 'covision' }, NAMES)).toEqual([odd])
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
    expect(connectionScopeLabel({ groupIds: ['osc'] }, NAMES)).toBe('OSC')
    expect(connectionScopeLabel({ projectIds: ['android'], groupIds: ['osc'] }, NAMES)).toBe(
      'OSC · Covision Android',
    )
    expect(connectionScopeLabel({ groupIds: ['covision', 'osc'] }, NAMES)).toBe('OSC · Covision')
  })

  it('counts the names past two', () => {
    expect(
      connectionScopeLabel(
        { groupIds: ['osc', 'covision'], projectIds: ['android', 'ios'] },
        NAMES,
      ),
    ).toBe('OSC · Covision +2')
  })
})

describe('connectionScopeSections', () => {
  it('heads Everywhere, each group, each project, then Not used anywhere, skipping empty ones', () => {
    const both = { id: 'both', name: 'Both', scope: { groupIds: ['osc'], projectIds: ['android'] } }
    const sections = connectionScopeSections([NOWHERE, ANDROID, both, EVERYWHERE, AZURE], NAMES)
    expect(sections.map((s) => [s.kind, s.title, s.connections.map((c) => c.id)])).toEqual([
      ['everywhere', 'Everywhere', ['jira']],
      ['group', 'OSC', ['both']],
      ['group', 'Covision', ['azure']],
      ['project', 'Covision Android', ['gh', 'both']],
      ['nowhere', 'Not used anywhere', ['old']],
    ])
  })

  it('keys each section apart', () => {
    const sections = connectionScopeSections([OSC_ONLY, ANDROID, EVERYWHERE, NOWHERE], NAMES)
    expect(sections.map((s) => s.key)).toEqual([
      'everywhere',
      'group:osc',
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
    expect(usedByDraftOf({ groupIds: ['osc'] })).toEqual({
      everywhere: false,
      groupIds: ['osc'],
      projectIds: [],
    })
  })

  it('stores everywhere as null, so the scope is cleared', () => {
    expect(usedByScopeOf({ everywhere: true, groupIds: ['osc'], projectIds: [] })).toBeNull()
  })

  it('stores only the lists that hold ids', () => {
    expect(usedByScopeOf({ everywhere: false, groupIds: ['osc'], projectIds: [] })).toEqual({
      groupIds: ['osc'],
    })
    expect(usedByScopeOf({ everywhere: false, groupIds: [], projectIds: [] })).toEqual({})
  })

  it('toggles a group or project in and out, and leaves everywhere once one is chosen', () => {
    const start = usedByDraftOf(undefined)
    const withOsc = toggleUsedBy(start, 'group', 'osc')
    expect(withOsc).toEqual({ everywhere: false, groupIds: ['osc'], projectIds: [] })
    const withAndroid = toggleUsedBy(withOsc, 'project', 'android')
    expect(withAndroid.projectIds).toEqual(['android'])
    expect(toggleUsedBy(withAndroid, 'group', 'osc').groupIds).toEqual([])
  })

  it('keeps what was chosen across the Everywhere switch', () => {
    const chosen = usedByDraftOf({ groupIds: ['osc'] })
    const on = usedByEverywhere(chosen, true)
    expect(on).toEqual({ everywhere: true, groupIds: ['osc'], projectIds: [] })
    expect(usedByEverywhere(on, false)).toEqual(chosen)
  })

  it('offers every group, then every project, marking those chosen', () => {
    const options = usedByOptions(usedByDraftOf({ projectIds: ['ios'] }), NAMES)
    expect(options.map((o) => [o.kind, o.id, o.label, o.on])).toEqual([
      ['group', 'osc', 'OSC', false],
      ['group', 'covision', 'Covision', false],
      ['group', 'mobile', 'Mobile apps', false],
      ['project', 'compass', 'Compass', false],
      ['project', 'android', 'Covision Android', false],
      ['project', 'ios', 'Covision iOS', true],
      ['project', 'loose', 'Loose', false],
    ])
  })

  it('marks nothing chosen while everywhere is on', () => {
    const options = usedByOptions(
      usedByEverywhere(usedByDraftOf({ groupIds: ['osc'] }), true),
      NAMES,
    )
    expect(options.some((o) => o.on)).toBe(false)
  })
})

describe('scopeForUsedIn', () => {
  it('scopes a new connection to the group or project it is added from', () => {
    expect(scopeForUsedIn({ groupId: 'covision' })).toEqual({ groupIds: ['covision'] })
    expect(scopeForUsedIn({ projectId: 'android' })).toEqual({ projectIds: ['android'] })
  })
})

describe('withConnectionScope', () => {
  it('sets one connection’s scope and leaves the rest', () => {
    const next = withConnectionScope([EVERYWHERE, AZURE], 'jira', { groupIds: ['osc'] })
    expect(next).toEqual([{ ...EVERYWHERE, scope: { groupIds: ['osc'] } }, AZURE])
  })

  it('takes the scope off for everywhere', () => {
    expect(withConnectionScope([AZURE], 'azure', null)).toEqual([
      { id: 'azure', name: 'Covision boards' },
    ])
  })

  it('answers the same list when the id is not held', () => {
    const list = [AZURE]
    expect(withConnectionScope(list, 'gone', null)).toBe(list)
  })
})

describe('connectionUsedInTitle', () => {
  it('names the group or project, or its id once gone', () => {
    expect(connectionUsedInTitle({ groupId: 'osc' }, NAMES)).toBe('OSC')
    expect(connectionUsedInTitle({ projectId: 'android' }, NAMES)).toBe('Covision Android')
    expect(connectionUsedInTitle({ projectId: 'gone' }, NAMES)).toBe('gone')
  })
})

describe('connectionNotUsedHere', () => {
  it('says nothing for a connection the group or project may use', () => {
    expect(connectionNotUsedHere(AZURE, { projectId: 'android' }, NAMES)).toBeUndefined()
  })

  it('says why, as the backend refuses it', () => {
    expect(connectionNotUsedHere(AZURE, { groupId: 'osc' }, NAMES)).toBe(
      "'Covision boards' isn't used by OSC; change its Used by in Settings → Connections",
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
    await withSignInScope(oauth, { groupIds: ['covision'] }).start('slack', { name: 'Slack' })
    expect(start).toHaveBeenCalledWith('slack', {
      name: 'Slack',
      scope: { groupIds: ['covision'] },
    })
  })

  it('leaves a reconnect’s body be: it keeps its own scope', async () => {
    const { oauth, start } = oauthWith()
    await withSignInScope(oauth, { groupIds: ['covision'] }).start('jira', {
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
    expect(usedByHint(usedByDraftOf({ groupIds: ['osc'] }))).toBe(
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
    expect(usedByChanged({ groupIds: ['osc'] }, usedByDraftOf({ groupIds: ['osc'] }))).toBe(false)
    expect(usedByChanged({ groupIds: [] }, usedByDraftOf({}))).toBe(false)
  })

  it('is true once it would store something else', () => {
    expect(usedByChanged(undefined, toggleUsedBy(usedByDraftOf(undefined), 'group', 'osc'))).toBe(
      true,
    )
    expect(usedByChanged({ groupIds: ['osc'] }, usedByEverywhere(usedByDraftOf({}), true))).toBe(
      true,
    )
  })

  it('ignores the order ids were chosen in', () => {
    expect(
      usedByChanged(
        { groupIds: ['osc', 'covision'] },
        usedByDraftOf({ groupIds: ['covision', 'osc'] }),
      ),
    ).toBe(false)
  })
})
