import { PROJECT_TAB_KEYS } from 'thefactory-tools/constants'
import { describe, expect, it } from 'vitest'
import {
  ASSISTANT_NAV_DEF,
  GROUP_TAB_DEFS,
  SHELL_TAB_DEFS,
  groupShowsTab,
  groupTabForGroup,
  groupTabToProjectTab,
  isGroupTabKey,
  isShellTabKey,
  projectHasShellTab,
  projectShowsShellTab,
  projectTabBase,
  projectTabToGroupTab,
  shellTabForProject,
  splitGroupsAndProjects,
} from './shellNav'

describe('ASSISTANT_NAV_DEF', () => {
  it('is the Assistant, drawn with the chat icon, in no project’s or group’s tabs', () => {
    expect(ASSISTANT_NAV_DEF).toEqual({ key: 'assistant', label: 'Assistant', icon: 'chat' })
    expect(SHELL_TAB_DEFS.map((t) => t.key)).not.toContain('assistant')
    expect(GROUP_TAB_DEFS.map((t) => t.key)).not.toContain('assistant')
  })
})

describe('SHELL_TAB_DEFS', () => {
  it('lists the per-project surfaces in display order', () => {
    expect(SHELL_TAB_DEFS.map((t) => t.key)).toEqual([
      'app',
      'stories',
      'loop',
      'deployment',
      'search',
      'files',
      'design',
      'notes',
      'knowledge',
      'chat',
      'git',
      'tests',
      'live-data',
      'timeline',
      'tools',
      'processes',
      'settings',
    ])
  })

  it('labels the landing surface "Home" while keeping the "stories" key', () => {
    const landing = SHELL_TAB_DEFS.find((t) => t.key === 'stories')
    expect(landing?.label).toBe('Home')
    expect(landing?.icon).toBe('home')
  })

  it('puts Design right after Files, with its own icon', () => {
    expect(SHELL_TAB_DEFS.find((t) => t.key === 'design')).toEqual({
      key: 'design',
      label: 'Design',
      icon: 'design',
    })
    expect(isShellTabKey('design')).toBe(true)
  })

  it('puts Loop directly after Home, with its own icon, on every project and in no group', () => {
    const at = SHELL_TAB_DEFS.findIndex((t) => t.key === 'stories')
    expect(SHELL_TAB_DEFS[at + 1]).toEqual({ key: 'loop', label: 'Loop', icon: 'loop' })
    expect(isShellTabKey('loop')).toBe(true)
    expect(projectShowsShellTab('loop', { isUiApp: false, hasApp: false }, 'dev')).toBe(true)
    expect(isGroupTabKey('loop')).toBe(false)
    expect(projectTabToGroupTab('loop')).toBe('home')
  })

  it('puts Search among the project’s tabs, with its own icon, on every project', () => {
    expect(SHELL_TAB_DEFS.find((t) => t.key === 'search')).toEqual({
      key: 'search',
      label: 'Search',
      icon: 'search',
    })
    expect(isShellTabKey('search')).toBe(true)
    expect(projectShowsShellTab('search', { isUiApp: false, hasApp: false }, 'dev')).toBe(true)
  })

  it('puts Knowledge right after Notes, with its own icon, on every project', () => {
    expect(SHELL_TAB_DEFS.find((t) => t.key === 'knowledge')).toEqual({
      key: 'knowledge',
      label: 'Knowledge',
      icon: 'knowledge',
    })
    expect(isShellTabKey('knowledge')).toBe(true)
    expect(projectShowsShellTab('knowledge', { isUiApp: false, hasApp: false }, 'dev')).toBe(true)
  })

  it('gives each tab an icon key', () => {
    for (const t of SHELL_TAB_DEFS) expect(typeof t.icon).toBe('string')
  })
})

describe('GROUP_TAB_DEFS', () => {
  it('lists only the group-scope surfaces', () => {
    expect(GROUP_TAB_DEFS.map((t) => t.key)).toEqual([
      'home',
      'stories',
      'deployment',
      'tickets',
      'search',
      'notes',
      'chat',
      'tools',
      'processes',
      'settings',
    ])
  })

  it('gives a group the Search a project has, labelled and drawn the same', () => {
    const project = SHELL_TAB_DEFS.find((t) => t.key === 'search')
    expect(GROUP_TAB_DEFS.find((t) => t.key === 'search')).toEqual(project)
    expect(isGroupTabKey('search')).toBe(true)
    expect(groupShowsTab('search', undefined)).toBe(true)
  })

  it('has no Files, Git or Knowledge tab: those stay each project’s own', () => {
    for (const key of ['files', 'git', 'knowledge']) {
      expect(GROUP_TAB_DEFS.map((t) => t.key)).not.toContain(key)
      expect(isGroupTabKey(key)).toBe(false)
    }
  })

  it('routes the group’s settings without listing them among its tabs — the footer row reaches them', () => {
    expect(GROUP_TAB_DEFS.find((t) => t.key === 'settings')?.hiddenInSidebar).toBe(true)
  })
})

describe('isShellTabKey', () => {
  it('accepts known shell tab keys', () => {
    expect(isShellTabKey('stories')).toBe(true)
    expect(isShellTabKey('chat')).toBe(true)
  })

  it('rejects unknown values and undefined', () => {
    expect(isShellTabKey('nope')).toBe(false)
    expect(isShellTabKey(undefined)).toBe(false)
  })
})

describe('isGroupTabKey', () => {
  it('accepts known group tab keys', () => {
    expect(isGroupTabKey('home')).toBe(true)
    expect(isGroupTabKey('chat')).toBe(true)
    expect(isGroupTabKey('settings')).toBe(true)
    expect(isGroupTabKey('tickets')).toBe(true)
  })

  it('rejects unknown values and undefined', () => {
    expect(isGroupTabKey('tests')).toBe(false)
    expect(isGroupTabKey(undefined)).toBe(false)
  })
})

describe('projectTabToGroupTab', () => {
  it('carries shared surfaces across scopes', () => {
    expect(projectTabToGroupTab('chat')).toBe('chat')
    expect(projectTabToGroupTab('tools')).toBe('tools')
    expect(projectTabToGroupTab('processes')).toBe('processes')
  })

  it('keeps the person on Deployment across a switch: a project and a group both deploy', () => {
    expect(projectTabToGroupTab('deployment')).toBe('deployment')
    expect(groupTabToProjectTab('deployment')).toBe('deployment')
  })

  it('keeps the user in Notes when they switch to a group — a group keeps notes too', () => {
    expect(projectTabToGroupTab('notes')).toBe('notes')
    expect(groupTabToProjectTab('notes')).toBe('notes')
  })

  it('keeps the user in Settings when they switch to a group', () => {
    expect(projectTabToGroupTab('settings')).toBe('settings')
  })

  it('keeps the user in Search — a group has it too', () => {
    expect(projectTabToGroupTab('search')).toBe('search')
    expect(groupTabToProjectTab('search')).toBe('search')
  })

  it('lands on the group’s Home from Files, Git or Knowledge — a group has none of them', () => {
    for (const key of ['files', 'git', 'knowledge'] as const) {
      expect(projectTabToGroupTab(key)).toBe('home')
    }
  })

  it('falls back to "home" for project-only surfaces', () => {
    expect(projectTabToGroupTab('stories')).toBe('home')
    expect(projectTabToGroupTab('tests')).toBe('home')
    expect(projectTabToGroupTab('design')).toBe('home')
    expect(projectTabToGroupTab(undefined)).toBe('home')
  })
})

describe('groupTabToProjectTab', () => {
  it('takes the group’s stories to the project’s stories', () => {
    expect(groupTabToProjectTab('stories')).toBe('stories')
  })

  it('carries shared surfaces across scopes', () => {
    expect(groupTabToProjectTab('chat')).toBe('chat')
    expect(groupTabToProjectTab('tools')).toBe('tools')
    expect(groupTabToProjectTab('processes')).toBe('processes')
  })

  it('keeps the user in Settings when they switch to a project', () => {
    expect(groupTabToProjectTab('settings')).toBe('settings')
  })

  it('maps the group landing page to the project landing page', () => {
    expect(groupTabToProjectTab('home')).toBe('stories')
    expect(groupTabToProjectTab(undefined)).toBe('stories')
  })
})

describe('splitGroupsAndProjects', () => {
  const projects = [{ id: 'p1' }, { id: 'p2' }, { id: 'p3' }, { id: 'p4' }, { id: 'p5' }]

  it('keeps only active groups and treats SCOPE groups as not owning projects', () => {
    const groups = [
      { id: 'main', type: 'MAIN', projects: ['p1', 'p2'], active: true },
      { id: 'scope', type: 'SCOPE', projects: ['p3'], active: true },
      { id: 'archived', type: 'MAIN', projects: ['p4'], active: false },
    ]
    const { mainGroups, allGroups, ungroupedProjects } = splitGroupsAndProjects(groups, projects)

    expect(allGroups.map((g) => g.id)).toEqual(['main', 'scope'])
    expect(mainGroups.map((g) => g.id)).toEqual(['main'])
    expect(ungroupedProjects.map((p) => p.id)).toEqual(['p3', 'p4', 'p5'])
  })

  it('treats a group with no explicit active flag as active', () => {
    const groups = [{ id: 'main', type: 'MAIN', projects: ['p1'] }]
    const { allGroups, ungroupedProjects } = splitGroupsAndProjects(groups, projects)

    expect(allGroups.map((g) => g.id)).toEqual(['main'])
    expect(ungroupedProjects.map((p) => p.id)).toEqual(['p2', 'p3', 'p4', 'p5'])
  })

  it('returns every project as ungrouped when there are no MAIN groups', () => {
    const { ungroupedProjects } = splitGroupsAndProjects([], projects)
    expect(ungroupedProjects).toEqual(projects)
  })
})

describe('projectHasShellTab', () => {
  it('shows the App tab only for a project that declares an app', () => {
    expect(projectHasShellTab('app', { hasApp: true })).toBe(true)
    expect(projectHasShellTab('app', { hasApp: false })).toBe(false)
    expect(projectHasShellTab('app', {})).toBe(false)
    expect(projectHasShellTab('app', undefined)).toBe(false)
  })

  it('shows the Design tab unless the project says it is not a UI app', () => {
    expect(projectHasShellTab('design', undefined)).toBe(true)
    expect(projectHasShellTab('design', {})).toBe(true)
    expect(projectHasShellTab('design', { isUiApp: true })).toBe(true)
    expect(projectHasShellTab('design', { isUiApp: false })).toBe(false)
  })

  it('shows every other tab whatever the metadata says', () => {
    expect(projectHasShellTab('files', { hasApp: false, isUiApp: false })).toBe(true)
  })
})

describe('projectShowsShellTab', () => {
  const recipeBox = { hasApp: true, isTemplate: true, templateTabs: ['files', 'design'] }

  it('shows in Dev every tab the project has', () => {
    for (const { key } of SHELL_TAB_DEFS) {
      expect(projectShowsShellTab(key, recipeBox, 'dev')).toBe(true)
      expect(projectShowsShellTab(key, { isUiApp: false }, 'dev')).toBe(
        key !== 'app' && key !== 'design',
      )
    }
  })

  it('shows in Template the picked tabs, with App and Settings', () => {
    const shown = SHELL_TAB_DEFS.map(({ key }) => key).filter((key) =>
      projectShowsShellTab(key, recipeBox, 'template'),
    )
    expect(shown).toEqual(['app', 'files', 'design', 'settings'])
  })

  it('shows App, Chat and Settings in Template while none was picked', () => {
    const shown = SHELL_TAB_DEFS.map(({ key }) => key).filter((key) =>
      projectShowsShellTab(key, { hasApp: true }, 'template'),
    )
    expect(shown).toEqual(['app', 'chat', 'settings'])
  })

  it('never shows a picked tab the project does not have', () => {
    const noScreens = { ...recipeBox, isUiApp: false }
    expect(projectShowsShellTab('design', noScreens, 'template')).toBe(false)
  })

  it('knows the same tabs a template’s developer picks from', () => {
    expect(SHELL_TAB_DEFS.map(({ key }) => key)).toEqual(PROJECT_TAB_KEYS)
  })
})

describe('groupShowsTab', () => {
  const jira = { ticketConnection: { connectionId: 'c1', access: 'read' } }

  it('shows Tickets only for a group with a ticket connection', () => {
    expect(groupShowsTab('tickets', jira)).toBe(true)
    expect(groupShowsTab('tickets', {})).toBe(false)
    expect(groupShowsTab('tickets', { ticketConnection: undefined })).toBe(false)
    expect(groupShowsTab('tickets', undefined)).toBe(false)
  })

  it('shows every other tab whatever the group holds', () => {
    for (const tab of ['home', 'stories', 'chat', 'notes', 'tools', 'processes'] as const) {
      expect(groupShowsTab(tab, {})).toBe(true)
    }
  })
})

describe('groupTabForGroup', () => {
  it('keeps a tab the group shows and lands on Home for one it does not', () => {
    const jira = { ticketConnection: { connectionId: 'c1', access: 'read' } }
    expect(groupTabForGroup('tickets', jira)).toBe('tickets')
    expect(groupTabForGroup('tickets', {})).toBe('home')
    expect(groupTabForGroup('chat', {})).toBe('chat')
  })
})

describe('shellTabForProject', () => {
  it('keeps a tab the project shows and opens Home for one it does not', () => {
    expect(shellTabForProject('design', { isUiApp: true }, 'dev')).toBe('design')
    expect(shellTabForProject('design', { isUiApp: false }, 'dev')).toBe('stories')
    expect(shellTabForProject('app', {}, 'dev')).toBe('stories')
    expect(shellTabForProject('git', { isUiApp: false }, 'dev')).toBe('git')
  })

  it('opens App for a tab the Template view does not show', () => {
    expect(shellTabForProject('git', { hasApp: true }, 'template')).toBe('app')
    expect(shellTabForProject('chat', { hasApp: true }, 'template')).toBe('chat')
    expect(shellTabForProject('git', { hasApp: false }, 'template')).toBe('chat')
  })
})

describe('projectTabBase', () => {
  it('is the project’s own tab route, its id encoded', () => {
    expect(projectTabBase('git', 'p1')).toBe('/projects/p1/git')
    expect(projectTabBase('files', 'p 1/x')).toBe('/projects/p%201%2Fx/files')
  })
})
