import type { ProcessDefinition, ProcessStep } from 'thefactory-tools/types'
import { describe, expect, it } from 'vitest'

import {
  asToolsFileRef,
  chatRouteScope,
  groupProjectsKeepingTools,
  groupToolsRunListRequest,
  isSameOwner,
  isToolsProject,
  ownerRunListRequest,
  ownerToolsLabel,
  ownerToolsScope,
  ownerToolsTabPath,
  projectGitPath,
  projectRefView,
  processRunHome,
  processInputsPickToolsFiles,
  processRunOpenScope,
  processScriptInputChoices,
  processScriptSource,
  storedGroupProjectIndex,
  toolsFileLanguage,
  toolsFileRefOf,
  toolsOwnerOfProject,
  toolsOwnerOfScope,
  toolsOwnerPath,
  toolsRemoteSettingsPath,
  toolsStoryPath,
  toolsProjectOf,
  toolsRemoteInitial,
  toolsRemoteNext,
  toolsRemoteUrlOf,
  toolsRootOfRef,
  toolsTreeRoots,
  visibleGroups,
  visibleProjectIds,
  visibleProjects,
  withProcessScriptInput,
  withProcessScriptTools,
} from './ownerTools'
import type { ToolsRemoteView } from './ownerToolsTypes'

const web = { id: 'acme-web', title: 'Acme web' }
const api = { id: 'acme-api', title: 'Acme api' }
const webTools = {
  id: 'acme-web-tools',
  title: 'Acme web Tools',
  toolsOf: { projectId: 'acme-web' },
  repo_url: '',
}
const groupTools = {
  id: 'group-acme-tools',
  title: 'Acme group tools',
  toolsOf: { groupId: 'acme' },
  repo_url: 'git@github.com:acme/tools.git',
}
const all = [web, webTools, api, groupTools]

describe('isToolsProject', () => {
  it('tells a tools project by its owner', () => {
    expect(isToolsProject(webTools)).toBe(true)
    expect(isToolsProject(groupTools)).toBe(true)
    expect(isToolsProject(web)).toBe(false)
  })
})

describe('visibleProjects', () => {
  it('leaves every tools project out, keeping the order', () => {
    expect(visibleProjects(all)).toEqual([web, api])
  })

  it('keeps every project when none is a tools project', () => {
    expect(visibleProjects([api, web])).toEqual([api, web])
    expect(visibleProjects([])).toEqual([])
  })
})

describe('visibleProjectIds', () => {
  it('drops the ids of tools projects and keeps unknown ones', () => {
    expect(visibleProjectIds(['acme-web-tools', 'acme-web', 'gone'], all)).toEqual([
      'acme-web',
      'gone',
    ])
  })
})

describe('visibleGroups', () => {
  const acme = { id: 'acme', projects: ['acme-web', 'group-acme-tools', 'acme-api'] }
  const other = { id: 'other', projects: ['solo'] }

  it('hides tools projects from each group, the untouched group kept as is', () => {
    const [shown, same] = visibleGroups([acme, other], all)
    expect(shown?.projects).toEqual(['acme-web', 'acme-api'])
    expect(same).toBe(other)
  })

  it('hands every group back unchanged with no tools projects', () => {
    const groups = visibleGroups([acme], [web, api])
    expect(groups[0]).toBe(acme)
  })
})

describe('groupProjectsKeepingTools', () => {
  it('keeps the group’s tools projects after the edited visible ones', () => {
    expect(
      groupProjectsKeepingTools(['acme-api'], ['acme-web', 'group-acme-tools', 'acme-api'], all),
    ).toEqual(['acme-api', 'group-acme-tools'])
  })

  it('never doubles a tools project the edit already holds', () => {
    expect(groupProjectsKeepingTools(['group-acme-tools'], ['group-acme-tools'], all)).toEqual([
      'group-acme-tools',
    ])
  })
})

describe('storedGroupProjectIndex', () => {
  const stored = ['group-acme-tools', 'acme-web', 'acme-api']

  it('maps a visible position to the stored one', () => {
    expect(storedGroupProjectIndex(stored, all, 0)).toBe(1)
    expect(storedGroupProjectIndex(stored, all, 1)).toBe(2)
  })

  it('clamps a position past either end', () => {
    expect(storedGroupProjectIndex(stored, all, 9)).toBe(2)
    expect(storedGroupProjectIndex(stored, all, -1)).toBe(1)
  })

  it('keeps the position of an empty group', () => {
    expect(storedGroupProjectIndex([], all, 3)).toBe(3)
  })
})

describe('owners', () => {
  it('compares owners by kind and id', () => {
    expect(isSameOwner({ projectId: 'a' }, { projectId: 'a' })).toBe(true)
    expect(isSameOwner({ projectId: 'a' }, { groupId: 'a' })).toBe(false)
    expect(isSameOwner({ groupId: 'g' }, { groupId: 'g' })).toBe(true)
    expect(isSameOwner({ groupId: 'g' }, { projectId: 'g' })).toBe(false)
  })

  it('finds an owner’s tools project', () => {
    expect(toolsProjectOf(all, { projectId: 'acme-web' })).toBe(webTools)
    expect(toolsProjectOf(all, { groupId: 'acme' })).toBe(groupTools)
    expect(toolsProjectOf(all, { projectId: 'acme-api' })).toBeUndefined()
    expect(toolsProjectOf(undefined, { groupId: 'acme' })).toBeUndefined()
  })

  it('names the scope of an owner', () => {
    expect(ownerToolsScope({ projectId: 'a' })).toBe('project')
    expect(ownerToolsScope({ groupId: 'g' })).toBe('group')
  })

  it('names the tools by their project, else by their owner', () => {
    expect(ownerToolsLabel({ projectId: 'acme-web' }, 'Acme web', webTools)).toBe('Acme web Tools')
    expect(ownerToolsLabel({ projectId: 'x' }, 'Acme web')).toBe('Acme web Tools')
    expect(ownerToolsLabel({ groupId: 'acme' }, 'Acme', { title: ' ' })).toBe('Acme group tools')
  })

  it('reads the remote once one is connected', () => {
    expect(toolsRemoteUrlOf(groupTools)).toBe('git@github.com:acme/tools.git')
    expect(toolsRemoteUrlOf(webTools)).toBeUndefined()
    expect(toolsRemoteUrlOf(undefined)).toBeUndefined()
  })
})

describe('processRunHome', () => {
  it('names a run from the owner’s tools with the wrench', () => {
    expect(processRunHome({ projectId: 'acme-web-tools' }, 'acme-web', all)).toEqual({
      label: 'Acme web Tools',
      tools: true,
    })
  })

  it('names a run from another project without it', () => {
    expect(processRunHome({ projectId: 'acme-api' }, 'acme-web', all)).toEqual({
      label: 'Acme api',
      tools: false,
    })
  })

  it('falls back on the id of a project it does not know', () => {
    expect(processRunHome({ projectId: 'gone' }, 'acme-web', all)).toEqual({
      label: 'gone',
      tools: false,
    })
    expect(processRunHome({ projectId: 'gone' }, 'acme-web', undefined)).toEqual({
      label: 'gone',
      tools: false,
    })
  })

  it('says nothing for a run of the listed project or of none', () => {
    expect(processRunHome({ projectId: 'acme-web' }, 'acme-web', all)).toBeUndefined()
    expect(processRunHome({}, 'acme-web', all)).toBeUndefined()
  })
})

describe('processRunOpenScope', () => {
  const listed = { kind: 'project' as const, projectId: 'acme-web' }

  it('opens a tools run in the list’s own scope', () => {
    const run = {
      projectId: 'acme-web-tools',
      scope: { kind: 'project' as const, projectId: 'acme-web-tools' },
    }
    expect(processRunOpenScope(run, listed, all)).toBe(listed)
  })

  it('opens any other run in its own scope', () => {
    const scope = { kind: 'project' as const, projectId: 'acme-api' }
    expect(processRunOpenScope({ projectId: 'acme-api', scope }, listed, all)).toBe(scope)
    expect(processRunOpenScope({ projectId: 'acme-api', scope }, listed, undefined)).toBe(scope)
  })
})

describe('run list requests', () => {
  it('reads a project with tools together with its tools', () => {
    expect(ownerRunListRequest('acme-web', all)).toEqual({
      scope: { kind: 'group', groupId: '', projectIds: ['acme-web', 'acme-web-tools'] },
      filter: {},
    })
  })

  it('reads a project with no tools alone', () => {
    expect(ownerRunListRequest('acme-api', all)).toEqual({
      scope: { kind: 'project', projectId: 'acme-api' },
      filter: {},
    })
  })

  it('reads a group’s tools runs, or nothing before it has tools', () => {
    expect(groupToolsRunListRequest('group-acme-tools')).toEqual({
      scope: { kind: 'project', projectId: 'group-acme-tools' },
      filter: {},
    })
    expect(groupToolsRunListRequest(undefined)).toEqual({
      scope: { kind: 'group', groupId: '', projectIds: [] },
      filter: {},
    })
  })
})

describe('tools trees', () => {
  const listing = {
    owners: [
      {
        scope: 'project' as const,
        owner: { projectId: 'acme-web' },
        toolsProjectId: 'acme-web-tools',
        files: ['README.md', 'scripts/seed.ts'],
      },
      {
        scope: 'group' as const,
        owner: { groupId: 'acme' },
        toolsProjectId: 'unknown-tools',
        files: [],
      },
    ],
  }

  it('makes one root per owner, the project’s first, named by its tools project', () => {
    expect(toolsTreeRoots(listing, all)).toEqual([
      {
        scope: 'project',
        toolsProjectId: 'acme-web-tools',
        label: 'Acme web Tools',
        files: [{ relativePath: 'README.md' }, { relativePath: 'scripts/seed.ts' }],
      },
      { scope: 'group', toolsProjectId: 'unknown-tools', label: 'unknown-tools', files: [] },
    ])
  })

  it('makes none with no listing', () => {
    expect(toolsTreeRoots(undefined, all)).toEqual([])
  })

  it('finds the root a reference points into, and makes one from a pick', () => {
    const roots = toolsTreeRoots(listing, all)
    expect(toolsRootOfRef({ tools: 'group', path: 'a' }, roots)?.toolsProjectId).toBe(
      'unknown-tools',
    )
    expect(toolsRootOfRef(undefined, roots)).toBeUndefined()
    expect(toolsFileRefOf(roots[0]!, 'scripts/seed.ts')).toEqual({
      tools: 'project',
      path: 'scripts/seed.ts',
    })
  })

  it('reads a reference only when it is one', () => {
    expect(asToolsFileRef({ tools: 'project', path: 'a.ts' })).toEqual({
      tools: 'project',
      path: 'a.ts',
    })
    expect(asToolsFileRef({ tools: 'elsewhere', path: 'a.ts' })).toBeUndefined()
    expect(asToolsFileRef('a.ts')).toBeUndefined()
  })
})

describe('toolsRemoteNext', () => {
  const entry: ToolsRemoteView = { kind: 'entry' }
  const form: ToolsRemoteView = { kind: 'form', url: ' git@host:t.git ' }

  it('opens on what the tools have', () => {
    expect(toolsRemoteInitial(undefined)).toEqual(entry)
    expect(toolsRemoteInitial('u')).toEqual({ kind: 'connected', url: 'u', pending: false })
  })

  it('opens the form from the entry and back', () => {
    expect(toolsRemoteNext(entry, { type: 'open' })).toEqual({ kind: 'form', url: '' })
    expect(toolsRemoteNext(form, { type: 'cancel' })).toEqual(entry)
    expect(toolsRemoteNext(form, { type: 'open' })).toBe(form)
    expect(toolsRemoteNext(entry, { type: 'cancel' })).toBe(entry)
  })

  it('edits the URL, clearing a refusal', () => {
    const refused: ToolsRemoteView = { kind: 'form', url: 'x', error: 'no' }
    expect(toolsRemoteNext(refused, { type: 'edit', url: 'xy' })).toEqual({
      kind: 'form',
      url: 'xy',
    })
    expect(toolsRemoteNext(entry, { type: 'edit', url: 'xy' })).toBe(entry)
  })

  it('shows it connected at once on submit, and settles on the answer', () => {
    const pending = toolsRemoteNext(form, { type: 'submit' })
    expect(pending).toEqual({ kind: 'connected', url: 'git@host:t.git', pending: true })
    expect(toolsRemoteNext(pending, { type: 'connected', url: 'git@host:t.git' })).toEqual({
      kind: 'connected',
      url: 'git@host:t.git',
      pending: false,
    })
  })

  it('submits nothing blank, and nothing outside the form', () => {
    const blank: ToolsRemoteView = { kind: 'form', url: '  ' }
    expect(toolsRemoteNext(blank, { type: 'submit' })).toBe(blank)
    expect(toolsRemoteNext(entry, { type: 'submit' })).toBe(entry)
  })

  it('takes a refusal back to the form with the URL and why', () => {
    const pending: ToolsRemoteView = { kind: 'connected', url: 'bad', pending: true }
    expect(
      toolsRemoteNext(pending, { type: 'refused', url: 'bad', error: 'Not a git remote' }),
    ).toEqual({ kind: 'form', url: 'bad', error: 'Not a git remote' })
  })

  it('follows what was loaded, never under a connect still going', () => {
    const pending: ToolsRemoteView = { kind: 'connected', url: 'u', pending: true }
    expect(toolsRemoteNext(pending, { type: 'loaded', url: undefined })).toBe(pending)
    expect(toolsRemoteNext(entry, { type: 'loaded', url: 'u' })).toEqual({
      kind: 'connected',
      url: 'u',
      pending: false,
    })
    expect(toolsRemoteNext(form, { type: 'loaded', url: undefined })).toBe(form)
    expect(
      toolsRemoteNext(
        { kind: 'connected', url: 'u', pending: false },
        { type: 'loaded', url: undefined },
      ),
    ).toEqual(entry)
  })
})

describe('script steps', () => {
  const step: ProcessStep = {
    id: 'journey',
    name: 'Journey',
    kind: 'script',
    script: { note: 'script', inputs: { PERSON: 'person' } },
  } as ProcessStep

  it('tells where a script comes from', () => {
    expect(processScriptSource(step)).toBe('input')
    expect(processScriptSource({ script: { tools: { tools: 'project', path: 'a.ts' } } })).toBe(
      'tools',
    )
    expect(processScriptSource({})).toBe('tools')
  })

  it('offers only note and tools file inputs', () => {
    const definition = {
      inputs: [
        { name: 'script', label: 'Script', kind: 'note-reference' },
        { name: 'file', label: 'File', kind: 'tools-file' },
        { name: 'person', label: 'Person', kind: 'text' },
      ],
    } as Pick<ProcessDefinition, 'inputs'>
    expect(processScriptInputChoices(definition)).toEqual([
      { value: 'script', label: 'Script' },
      { value: 'file', label: 'File' },
    ])
    expect(processScriptInputChoices({})).toEqual([])
  })

  it('swaps the source, keeping the rest of the script’s settings', () => {
    const fixed = withProcessScriptTools(step, { tools: 'group', path: 'reset.sh' })
    expect(fixed.script).toEqual({
      inputs: { PERSON: 'person' },
      tools: { tools: 'group', path: 'reset.sh' },
    })
    expect(withProcessScriptTools(step, undefined).script).toEqual({ inputs: { PERSON: 'person' } })
    expect(withProcessScriptInput(fixed, 'file').script).toEqual({
      inputs: { PERSON: 'person' },
      note: 'file',
    })
    expect(
      withProcessScriptInput({ ...step, script: undefined } as ProcessStep, 'a').script,
    ).toEqual({ note: 'a' })
  })
})

describe('launching with tools files', () => {
  it('picks from the scope’s own tools', () => {
    expect(toolsOwnerOfScope({ kind: 'project', projectId: 'p' })).toEqual({ projectId: 'p' })
    expect(toolsOwnerOfScope({ kind: 'group', groupId: 'g' })).toEqual({ groupId: 'g' })
    expect(toolsOwnerOfScope(undefined)).toBeUndefined()
  })

  it('tells a form that picks a tools file, in a variant too', () => {
    expect(processInputsPickToolsFiles([{ kind: 'tools-file' }])).toBe(true)
    expect(
      processInputsPickToolsFiles([
        { kind: 'variants', fields: [{ name: 'f', label: 'F', kind: 'tools-file' }] },
      ]),
    ).toBe(true)
    expect(processInputsPickToolsFiles([{ kind: 'text' }, { kind: 'variants' }])).toBe(false)
    expect(processInputsPickToolsFiles([{ kind: 'refs' }])).toBe(true)
    expect(
      processInputsPickToolsFiles([
        { kind: 'variants', fields: [{ name: 'refs', label: 'Refs', kind: 'refs' }] },
      ]),
    ).toBe(true)
    expect(processInputsPickToolsFiles(undefined)).toBe(false)
  })
})

describe('toolsFileLanguage', () => {
  it('reads a file by its extension, anything else as text', () => {
    expect(toolsFileLanguage('scripts/seed.ts')).toBe('typescript')
    expect(toolsFileLanguage('scripts/reset.SH')).toBe('bash')
    expect(toolsFileLanguage('patches/skip.patch')).toBe('diff')
    expect(toolsFileLanguage('README.md')).toBe('text')
    expect(toolsFileLanguage('Makefile')).toBe('text')
  })
})

describe('owner places for the tools', () => {
  it('names a project by its title, its tools with the wrench, an unknown one by id', () => {
    expect(projectRefView('acme-web-tools', all)).toEqual({ label: 'Acme web Tools', tools: true })
    expect(projectRefView('acme-api', all)).toEqual({ label: 'Acme api', tools: false })
    expect(projectRefView('gone', undefined)).toEqual({ label: 'gone', tools: false })
  })

  it('finds the owner of a tools project only', () => {
    expect(toolsOwnerOfProject('group-acme-tools', all)).toEqual({ groupId: 'acme' })
    expect(toolsOwnerOfProject('acme-web', all)).toBeUndefined()
    expect(toolsOwnerOfProject(undefined, all)).toBeUndefined()
  })

  it("points at the owner's Tools tab", () => {
    expect(ownerToolsTabPath({ projectId: 'a b' })).toBe('/projects/a%20b/tools')
    expect(ownerToolsTabPath({ groupId: 'acme' })).toBe('/groups/acme/tools')
  })

  it('moves a tools path to its owner', () => {
    expect(toolsOwnerPath('/projects/acme-web-tools/process-runs/r1?x=1', all)).toBe(
      '/projects/acme-web/process-runs/r1?x=1',
    )
    expect(toolsOwnerPath('/projects/acme-web-tools/git', all)).toBe('/projects/acme-web/tools')
    expect(toolsOwnerPath('/projects/group-acme-tools/process-runs/r', all)).toBe(
      '/groups/acme/tools',
    )
    expect(toolsOwnerPath('/projects/acme-web/git', all)).toBe('/projects/acme-web/git')
    expect(toolsOwnerPath('/groups/acme/notes', all)).toBe('/groups/acme/notes')
  })

  it("opens git of the tools in the owner's Tools tab", () => {
    expect(projectGitPath('acme-web-tools', all)).toBe('/projects/acme-web/tools')
    expect(projectGitPath('group-acme-tools', all)).toBe('/groups/acme/tools')
    expect(projectGitPath('acme-api', all)).toBe('/projects/acme-api/git')
  })
})

describe('chats of the tools', () => {
  it('keeps a tools chat under its owner', () => {
    expect(toolsOwnerPath('/projects/acme-web-tools/chat/k%3A1', all)).toBe(
      '/projects/acme-web/chat/k%3A1',
    )
    expect(toolsOwnerPath('/projects/group-acme-tools/chat/k', all)).toBe('/groups/acme/chat/k')
  })

  it('places a chat under its owner, its group or its project', () => {
    expect(chatRouteScope({ projectId: 'acme-web-tools' }, all)).toEqual({
      kind: 'project',
      projectId: 'acme-web',
    })
    expect(chatRouteScope({ projectId: 'group-acme-tools' }, all)).toEqual({
      kind: 'group',
      groupId: 'acme',
    })
    expect(chatRouteScope({ projectId: 'acme-api', groupId: 'acme' }, all)).toEqual({
      kind: 'group',
      groupId: 'acme',
    })
    expect(chatRouteScope({ projectId: 'acme-api' }, all)).toEqual({
      kind: 'project',
      projectId: 'acme-api',
    })
    expect(chatRouteScope({}, all)).toBeUndefined()
  })
})

describe('toolsRemoteSettingsPath', () => {
  it("opens the owner's Settings on the tools' remote", () => {
    expect(toolsRemoteSettingsPath({ projectId: 'acme-web' })).toBe(
      '/projects/acme-web/settings#tools-remote',
    )
    expect(toolsRemoteSettingsPath({ groupId: 'acme' })).toBe('/groups/acme/settings#tools-remote')
  })
})

describe('toolsStoryPath', () => {
  it("opens a tools story, or a feature of it, in the owner's Tools tab", () => {
    expect(toolsStoryPath({ projectId: 'acme-web' }, 's 1')).toBe(
      '/projects/acme-web/tools/stories/s%201',
    )
    expect(toolsStoryPath({ groupId: 'acme' }, 's', 'f')).toBe(
      '/groups/acme/tools/stories/s?feature=f',
    )
  })

  it('moves a tools story path, its feature param kept', () => {
    expect(toolsOwnerPath('/projects/acme-web-tools/stories/s?feature=f', all)).toBe(
      '/projects/acme-web/tools/stories/s?feature=f',
    )
    expect(toolsOwnerPath('/projects/group-acme-tools/stories/s', all)).toBe(
      '/groups/acme/tools/stories/s',
    )
  })
})
