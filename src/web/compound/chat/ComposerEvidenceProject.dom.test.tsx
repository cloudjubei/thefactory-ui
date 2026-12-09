import type { ReactNode } from 'react'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ChatRecordingRef } from 'thefactory-tools/types'
import {
  ProjectsContext,
  type ProjectsContextValue,
} from '../../../headless/contexts/ProjectsContext'
import type { AppNote } from '../../../headless/utils/appNotesTypes'
import ComposerEvidenceProject from './ComposerEvidenceProject'

afterEach(cleanup)

const REF: ChatRecordingRef = {
  clip: null,
  bundle: '.factory/attachments/c/recording-1.recording',
  streams: ['console', 'network'],
  ticked: [],
  source: { kind: 'overseer', path: '/', title: 'Home', projectId: 'ui' },
}

const NOTE = {
  id: 'n',
  projectId: 'ui',
  comment: '',
  targets: [{ kind: 'element', selector: '#a', outerHtml: '<a>Run</a>' }],
  source: { kind: 'overseer', path: '/', title: 'Home' },
} as AppNote

const projects = [{ id: 'ui', title: 'TheFactory UI' }]

const withProjects = (children: ReactNode) => (
  <ProjectsContext.Provider
    value={
      {
        projects,
        allProjects: [...projects, { id: 'tools', title: 'UI tools' }],
      } as unknown as ProjectsContextValue
    }
  >
    {children}
  </ProjectsContext.Provider>
)

const select = (view: ReturnType<typeof render>) =>
  view.getByLabelText('Project the notes and recordings are about') as HTMLSelectElement

describe('ComposerEvidenceProject', () => {
  it('shows nothing while nothing of Overseer itself waits', () => {
    const view = render(<ComposerEvidenceProject notes={[]} recordings={[]} projects={projects} />)
    expect(view.container.innerHTML).toBe('')
  })

  it('stamps the project chosen on the notes and the recordings', () => {
    const onChangeNotes = vi.fn()
    const onChangeRecordings = vi.fn()
    const view = render(
      <ComposerEvidenceProject
        notes={[NOTE]}
        recordings={[REF]}
        projects={projects}
        onChangeNotes={onChangeNotes}
        onChangeRecordings={onChangeRecordings}
      />,
    )
    expect(select(view).value).toBe('ui')
    fireEvent.change(select(view), { target: { value: '' } })
    expect(onChangeNotes).toHaveBeenCalledWith([{ ...NOTE, projectId: '' }])
    expect(onChangeRecordings).toHaveBeenCalledWith([
      { ...REF, source: { kind: 'overseer', path: '/', title: 'Home' } },
    ])
  })

  it('offers the app’s projects, and names a hidden chosen one by its title', () => {
    const hidden = {
      ...REF,
      source: { kind: 'overseer' as const, path: '/', title: 'Home', projectId: 'tools' },
    }
    const view = render(withProjects(<ComposerEvidenceProject notes={[]} recordings={[hidden]} />))
    expect([...select(view).options].map((option) => option.text)).toEqual([
      'None (Overseer itself)',
      'TheFactory UI',
      'UI tools',
    ])
    expect(select(view).disabled).toBe(true)
  })
})
