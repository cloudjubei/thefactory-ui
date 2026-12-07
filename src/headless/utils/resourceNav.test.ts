import { describe, it, expect } from 'vitest'
import {
  processRunLink,
  processRunPath,
  processRunStartPath,
  resolveResourceNav,
} from './resourceNav'
import type { ResourceLink } from 'thefactory-tools/types'

describe('processRunPath', () => {
  it("puts a group's run under its group and a project's under its project", () => {
    expect(processRunPath({ kind: 'group', groupId: 'g 1' }, 'r/1')).toBe(
      '/groups/g%201/process-runs/r%2F1',
    )
    expect(processRunPath({ kind: 'project', projectId: 'p 1' }, 'r1')).toBe(
      '/projects/p%201/process-runs/r1',
    )
  })

  it("opens on a 'Needs you' item when one is named", () => {
    expect(processRunPath({ kind: 'group', groupId: 'g' }, 'r', 'ny 1')).toMatch(
      /^\/groups\/g\/process-runs\/r\?.+=ny%201$/,
    )
  })
})

describe('processRunStartPath', () => {
  it('pushes a launch under the group or the project it starts in', () => {
    expect(processRunStartPath({ kind: 'group', groupId: 'g 1' }, 'survey/x')).toBe(
      '/groups/g%201/process-runs/start/survey%2Fx',
    )
    expect(processRunStartPath({ kind: 'project', projectId: 'p' }, 'x')).toBe(
      '/projects/p/process-runs/start/x',
    )
  })

  it("pushes a variant's own screen below its launch", () => {
    expect(
      processRunStartPath({ kind: 'group', groupId: 'g' }, 'x', {
        inputName: 'variants',
        variantKey: 'v 2',
      }),
    ).toBe('/groups/g/process-runs/start/x/variant/variants/v%202')
  })
})

describe('processRunLink', () => {
  it("links a group's run and a project's, each to its page", () => {
    const group = processRunLink({ kind: 'group', groupId: 'g' }, 'r')
    expect(group).toEqual({ kind: 'groupProcessRun', groupId: 'g', runId: 'r' })
    expect(resolveResourceNav(group)).toEqual({ type: 'path', path: '/groups/g/process-runs/r' })
    expect(processRunLink({ kind: 'project', projectId: 'p' }, 'r')).toEqual({
      kind: 'run',
      projectId: 'p',
      runId: 'r',
    })
  })
})

describe('resolveResourceNav', () => {
  it('maps a design link to the project’s Design tab, on its screen and item', () => {
    expect(resolveResourceNav({ kind: 'design', projectId: 'p 1' })).toEqual({
      type: 'path',
      path: '/projects/p%201/design',
    })
    expect(resolveResourceNav({ kind: 'design', projectId: 'p1', screenId: 's1' })).toEqual({
      type: 'path',
      path: '/projects/p1/design?screen=s1',
    })
    expect(
      resolveResourceNav({ kind: 'design', projectId: 'p1', screenId: 's1', stateId: 'i/1' }),
    ).toEqual({ type: 'path', path: '/projects/p1/design?screen=s1&state=i%2F1' })
    expect(resolveResourceNav({ kind: 'design', projectId: 'p1', proposalId: 'p/1' })).toEqual({
      type: 'path',
      path: '/projects/p1/design?proposal=p%2F1',
    })
  })

  it('maps a run link to its project’s run page', () => {
    expect(resolveResourceNav({ kind: 'run', projectId: 'p 1', runId: 'r/1' })).toEqual({
      type: 'path',
      path: '/projects/p%201/process-runs/r%2F1',
    })
  })

  it('maps an evidence link to its evidence page, at its moment when it has one', () => {
    expect(resolveResourceNav({ kind: 'evidence', projectId: 'p 1', evidenceId: 'e/1' })).toEqual({
      type: 'path',
      path: '/projects/p%201/evidence/e%2F1',
    })
    expect(
      resolveResourceNav({ kind: 'evidence', projectId: 'p1', evidenceId: 'e1', at: 12.5 }),
    ).toEqual({ type: 'path', path: '/projects/p1/evidence/e1?at=12.5' })
  })

  it('opens a “Needs you” item link on its run’s page at the item', () => {
    expect(
      resolveResourceNav({
        kind: 'run',
        projectId: 'p1',
        runId: 'r1',
        needsYouItemId: 'ny-1a2b3c4d',
      }),
    ).toEqual({ type: 'path', path: '/projects/p1/process-runs/r1?needsYou=ny-1a2b3c4d' })
  })

  it('hands a process link to the client, whose process library lives at its own route', () => {
    expect(
      resolveResourceNav({ kind: 'process', projectId: 'p1', processId: 'story-default' }),
    ).toEqual({ type: 'process', projectId: 'p1', processId: 'story-default' })
  })

  it('maps a project link to the project route', () => {
    expect(resolveResourceNav({ kind: 'project', projectId: 'p1' })).toEqual({
      type: 'path',
      path: '/projects/p1',
    })
  })

  it('maps a story link to the story route', () => {
    expect(resolveResourceNav({ kind: 'story', projectId: 'p1', storyId: 's2' })).toEqual({
      type: 'path',
      path: '/projects/p1/stories/s2',
    })
  })

  it('maps a feature link to its story route, opened on the feature', () => {
    expect(
      resolveResourceNav({ kind: 'feature', projectId: 'p1', storyId: 's2', featureId: 'f3' }),
    ).toEqual({ type: 'path', path: '/projects/p1/stories/s2?feature=f3' })
  })

  it('encodes every segment of a feature link, another project’s included', () => {
    expect(
      resolveResourceNav({
        kind: 'feature',
        projectId: 'other p',
        storyId: 's/2',
        featureId: 'f&3',
      }),
    ).toEqual({ type: 'path', path: '/projects/other%20p/stories/s%2F2?feature=f%263' })
  })

  it('maps an app deep-link to the app tab with a view+params query', () => {
    expect(
      resolveResourceNav({ kind: 'app', projectId: 'p1', view: 'runs', params: { run: 'abc' } }),
    ).toEqual({ type: 'path', path: '/projects/p1/app?view=runs&run=abc' })
  })

  it('maps an app deep-link with no view/params to the bare app tab', () => {
    expect(resolveResourceNav({ kind: 'app', projectId: 'p1' })).toEqual({
      type: 'path',
      path: '/projects/p1/app',
    })
  })

  it('percent-encodes app query keys and values', () => {
    expect(
      resolveResourceNav({ kind: 'app', projectId: 'p1', view: 'x y', params: { 'a b': 'c&d' } }),
    ).toEqual({ type: 'path', path: '/projects/p1/app?view=x%20y&a%20b=c%26d' })
  })

  it('encodes reserved characters in id segments', () => {
    expect(resolveResourceNav({ kind: 'story', projectId: 'p/1', storyId: 's 2' })).toEqual({
      type: 'path',
      path: '/projects/p%2F1/stories/s%202',
    })
  })

  it('returns the chat context for a chat link (client encodes its own URL)', () => {
    const link: ResourceLink = {
      kind: 'chat',
      context: { type: 'STORY', projectId: 'p1', storyId: 's2' },
    }
    expect(resolveResourceNav(link)).toEqual({
      type: 'chat',
      context: { type: 'STORY', projectId: 'p1', storyId: 's2' },
    })
  })

  it('opens a note in its project’s notes, and a file in its project’s files', () => {
    expect(resolveResourceNav({ kind: 'note', projectId: 'p1', noteId: 'n1' })).toEqual({
      type: 'path',
      path: '/projects/p1/notes?note=n1',
    })
    expect(resolveResourceNav({ kind: 'file', projectId: 'p1', path: 'docs/a b.md' })).toEqual({
      type: 'path',
      path: '/projects/p1/files/docs/a%20b.md',
    })
  })

  it('opens a group’s note in that group’s notes', () => {
    expect(resolveResourceNav({ kind: 'groupNote', groupId: 'g 1', noteId: 'n1' })).toEqual({
      type: 'path',
      path: '/groups/g%201/notes?note=n1',
    })
  })
})

describe('resolveResourceNav with every project', () => {
  const projects = [
    { id: 'acme-web' },
    { id: 'acme-web-tools', toolsOf: { projectId: 'acme-web' } },
    { id: 'group-acme-tools', toolsOf: { groupId: 'acme' } },
  ]

  it('opens a project tools run in the project', () => {
    expect(
      resolveResourceNav({ kind: 'run', projectId: 'acme-web-tools', runId: 'r1' }, projects),
    ).toEqual({ type: 'path', path: '/projects/acme-web/process-runs/r1' })
  })

  it("opens anything else of an owner's tools in the owner's Tools tab", () => {
    expect(
      resolveResourceNav({ kind: 'note', projectId: 'acme-web-tools', noteId: 'n' }, projects),
    ).toEqual({ type: 'path', path: '/projects/acme-web/tools' })
    expect(
      resolveResourceNav({ kind: 'run', projectId: 'group-acme-tools', runId: 'r' }, projects),
    ).toEqual({ type: 'path', path: '/groups/acme/tools' })
  })

  it("opens a tools story or feature on the owner's tools story page", () => {
    expect(
      resolveResourceNav({ kind: 'story', projectId: 'acme-web-tools', storyId: 's' }, projects),
    ).toEqual({ type: 'path', path: '/projects/acme-web/tools/stories/s' })
    expect(
      resolveResourceNav(
        { kind: 'feature', projectId: 'group-acme-tools', storyId: 's', featureId: 'f' },
        projects,
      ),
    ).toEqual({ type: 'path', path: '/groups/acme/tools/stories/s?feature=f' })
  })

  it("opens a tools process in the owner's library, a group's in its Tools tab", () => {
    expect(
      resolveResourceNav(
        { kind: 'process', projectId: 'acme-web-tools', processId: 'p' },
        projects,
      ),
    ).toEqual({ type: 'process', projectId: 'acme-web', processId: 'p' })
    expect(
      resolveResourceNav(
        { kind: 'process', projectId: 'group-acme-tools', processId: 'p' },
        projects,
      ),
    ).toEqual({ type: 'path', path: '/groups/acme/tools' })
  })

  it('leaves links of other projects, and every link without the projects, as they are', () => {
    const story: ResourceLink = { kind: 'story', projectId: 'acme-web', storyId: 's' }
    expect(resolveResourceNav(story, projects)).toEqual(resolveResourceNav(story))
    const process: ResourceLink = { kind: 'process', projectId: 'acme-web', processId: 'p' }
    expect(resolveResourceNav(process, projects)).toEqual(resolveResourceNav(process))
    const tools: ResourceLink = { kind: 'story', projectId: 'acme-web-tools', storyId: 's' }
    expect(resolveResourceNav(tools)).toEqual({
      type: 'path',
      path: '/projects/acme-web-tools/stories/s',
    })
  })
})
