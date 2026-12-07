import { describe, expect, it } from 'vitest'

import type { Feature, GetStoryResponse } from '../api/generated'
import { chatToolsRef } from './chatToolsRef'
import { formatChatTitle } from './chatTitle'
import type { DependencyResolution } from './storyDependencyTypes'

const projects = [
  { id: 'acme-web', title: 'Acme web' },
  { id: 'acme-web-tools', title: 'Acme web Tools', toolsOf: { projectId: 'acme-web' } },
]
const feature = { id: 'f', title: 'Three shops', status: 'done' } as Feature
const story = {
  id: 's',
  title: 'Seed demo data',
  status: 'in_progress',
  features: [feature],
} as unknown as GetStoryResponse

function resolver(asked: string[]) {
  return (dependency: string): DependencyResolution => {
    asked.push(dependency)
    if (dependency === 'acme-web-tools/s')
      return { kind: 'story', id: dependency, storyId: 's', story, display: '5' }
    if (dependency === 'acme-web-tools/s.f')
      return {
        kind: 'feature',
        id: dependency,
        storyId: 's',
        featureId: 'f',
        story,
        feature,
        display: '5.1',
      }
    return { id: dependency, code: 'LOADING', message: 'Loading' } as DependencyResolution
  }
}

describe('chatToolsRef', () => {
  it('reads a tools story through the tools project, by its number there', () => {
    const asked: string[] = []
    const ref = chatToolsRef(
      { projectId: 'acme-web-tools', storyId: 's' },
      projects,
      resolver(asked),
    )
    expect(asked).toEqual(['acme-web-tools/s'])
    expect(ref).toEqual({ name: 'Acme web Tools', ref: '5', story })
  })

  it('reads a tools feature with its story', () => {
    const ref = chatToolsRef(
      { projectId: 'acme-web-tools', storyId: 's', featureId: 'f' },
      projects,
      resolver([]),
    )
    expect(ref).toEqual({ name: 'Acme web Tools', ref: '5.1', story, feature })
  })

  it('names one not read yet by the tools and ?', () => {
    expect(
      chatToolsRef({ projectId: 'acme-web-tools', storyId: 'later' }, projects, resolver([])),
    ).toEqual({ name: 'Acme web Tools', ref: '?' })
  })

  it('is nothing for another project, or a chat on no story', () => {
    const asked: string[] = []
    expect(chatToolsRef({ projectId: 'acme-web', storyId: 's' }, projects, resolver(asked))).toBe(
      undefined,
    )
    expect(chatToolsRef({ projectId: 'acme-web-tools' }, projects, resolver(asked))).toBe(undefined)
    expect(chatToolsRef({ storyId: 's' }, projects, resolver(asked))).toBe(undefined)
    expect(asked).toEqual([])
  })
})

describe('formatChatTitle for the tools', () => {
  const tools = { name: 'Acme web Tools', ref: '5' }

  it('names a tools story or feature chat by the tools and its number', () => {
    expect(
      formatChatTitle({ context: { type: 'STORY', projectId: 't', storyId: 's' }, tools }),
    ).toBe('Acme web Tools #5')
    expect(
      formatChatTitle({
        context: { type: 'FEATURE', projectId: 't', storyId: 's', featureId: 'f' },
        tools: { name: 'Acme web Tools', ref: '5.1' },
      }),
    ).toBe('Acme web Tools #5.1')
    expect(
      formatChatTitle({
        context: { type: 'AGENT_RUN_STORY', projectId: 't', storyId: 's', agentRunId: 'a' },
        tools,
      }),
    ).toBe('Agent Run · Acme web Tools #5')
  })

  it('keeps the plain titles without the tools', () => {
    expect(
      formatChatTitle({ context: { type: 'STORY', projectId: 'p', storyId: 'abcdefgh' } }),
    ).toBe('Story #abcdef')
  })
})
