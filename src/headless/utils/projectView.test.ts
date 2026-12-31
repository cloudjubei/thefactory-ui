import { describe, expect, it } from 'vitest'

import {
  isTemplateFixedTab,
  projectIsTemplate,
  projectViewChoice,
  projectViewOf,
  readProjectView,
  withTemplateTab,
} from './projectView'

const made = { templateProvenance: { templateId: 'recipe-box', commit: 'abc' } }

describe('projectViewOf', () => {
  it('starts a template in Dev and a project made from one in Template', () => {
    expect(projectViewOf({ isTemplate: true })).toBe('dev')
    expect(projectViewOf(made)).toBe('template')
  })

  it('is the person’s pick where the project has two views', () => {
    expect(projectViewOf({ isTemplate: true }, 'template')).toBe('template')
    expect(projectViewOf(made, 'dev')).toBe('dev')
  })

  it('is Dev for any other project, whatever was picked', () => {
    for (const metadata of [undefined, null, {}, { isTemplate: 'yes' }, { isTemplate: false }]) {
      expect(projectViewOf(metadata, 'template')).toBe('dev')
    }
  })
})

describe('projectViewChoice', () => {
  it('is the sidebar’s switch for a template, also one made from another', () => {
    expect(projectViewChoice({ isTemplate: true })).toBe('switch')
    expect(projectViewChoice({ ...made, isTemplate: true })).toBe('switch')
    expect(projectIsTemplate(made)).toBe(false)
  })

  it('is in Settings for a project made from a template, and nowhere else', () => {
    expect(projectViewChoice(made)).toBe('setting')
    expect(projectViewChoice({})).toBeUndefined()
    expect(projectViewChoice({ templateProvenance: 'recipe-box' })).toBeUndefined()
  })
})

describe('readProjectView', () => {
  it('reads the two views and nothing else', () => {
    expect(readProjectView('dev')).toBe('dev')
    expect(readProjectView('template')).toBe('template')
    expect(readProjectView('full')).toBeUndefined()
    expect(readProjectView(null)).toBeUndefined()
  })
})

describe('withTemplateTab', () => {
  it('states every tab once one is ticked, starting from the default three', () => {
    expect(withTemplateTab({ icon: 'box' }, 'files', true)).toEqual({
      icon: 'box',
      templateTabs: ['app', 'files', 'chat', 'settings'],
    })
  })

  it('takes a tick off, but never App or Settings', () => {
    const metadata = { templateTabs: ['app', 'chat', 'notes', 'settings'] }
    expect(withTemplateTab(metadata, 'chat', false).templateTabs).toEqual([
      'app',
      'notes',
      'settings',
    ])
    expect(withTemplateTab(metadata, 'app', false).templateTabs).toContain('app')
    expect(isTemplateFixedTab('settings')).toBe(true)
    expect(isTemplateFixedTab('chat')).toBe(false)
  })
})
