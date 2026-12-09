import type { ReactNode } from 'react'
import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ChatRecordingRef, VideoMarkedMoment } from 'thefactory-tools/types'
import type { ChatVideoAttachments } from '../../../headless'
import {
  ProjectsContext,
  type ProjectsContextValue,
} from '../../../headless/contexts/ProjectsContext'
import SentRecordings from './SentRecordings'

vi.mock('react-native', async () => (await import('./appNoteTestMocks')).appNoteReactNativeMock)
vi.mock('../../hooks/useNativeTheme', async () => {
  const tokens = await import('../../../tokens/native')
  return {
    useNativeTheme: () => ({ theme: tokens.nativeLightTheme, status: tokens.nativeLightStatus }),
  }
})
vi.mock('../../icons', () => ({ IconVideo: () => null }))
vi.mock('./ChatVideoAttachment', () => ({
  default: ({ path, sentMarks }: { path: string; sentMarks?: VideoMarkedMoment[] }) => (
    <div data-testid="clip">{`${path} · ${sentMarks?.length ?? 0} marks`}</div>
  ),
}))

afterEach(cleanup)

const CLIP = '.factory/attachments/c/clip.webm'
const REF: ChatRecordingRef = {
  clip: CLIP,
  bundle: `${CLIP}.recording`,
  streams: ['video', 'console', 'network'],
  ticked: ['video', 'network'],
  source: { kind: 'overseer', path: '/', title: 'Home', projectId: 'hidden' },
}
const MARKS: VideoMarkedMoment[] = [{ video: CLIP, timeSec: 18, note: 'Pressed Run sign-off' }]
const CHAT = {} as ChatVideoAttachments

const withProjects = (children: ReactNode) => (
  <ProjectsContext.Provider
    value={
      {
        projects: [],
        allProjects: [{ id: 'hidden', title: 'TheFactory UI' }],
      } as unknown as ProjectsContextValue
    }
  >
    {children}
  </ProjectsContext.Provider>
)

describe('native SentRecordings', () => {
  it('plays the clip with its marks, then names the project and what went where', () => {
    const view = render(
      withProjects(
        <SentRecordings recordings={[REF]} videoMarks={MARKS} videoAttachments={CHAT} />,
      ),
    )
    expect(view.getByTestId('clip').textContent).toBe(`${CLIP} · 1 marks`)
    expect(view.getByText('Recording · Overseer · TheFactory UI · Home')).toBeTruthy()
    expect(view.getByText('Kept in the recording: console · In the message: network')).toBeTruthy()
  })

  it('shows the heading alone for a recording with no clip, or nowhere to play it', () => {
    const view = render(
      <SentRecordings
        recordings={[{ ...REF, clip: null, streams: ['video'], ticked: ['video'] }, REF]}
      />,
    )
    expect(view.queryByTestId('clip')).toBeNull()
    expect(view.getAllByText('Recording · Overseer · hidden · Home')).toHaveLength(2)
    expect(view.getByLabelText('Recordings on this message')).toBeTruthy()
  })
})
