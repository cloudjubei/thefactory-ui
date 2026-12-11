import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import AppNoteGroupHead from './AppNoteGroupHead'

vi.mock('react-native', async () => (await import('./appNoteTestMocks')).appNoteReactNativeMock)
vi.mock('../../hooks/useNativeTheme', async () => {
  const tokens = await import('../../../tokens/native')
  return {
    useNativeTheme: () => ({ theme: tokens.nativeLightTheme, status: tokens.nativeLightStatus }),
  }
})
vi.mock('../../icons', () => ({
  IconGlobe: () => <i>globe</i>,
  IconMonitor: () => <i>monitor</i>,
}))
vi.mock('../files/FileTypeIcon', () => ({
  default: ({ path }: { path: string }) => <i>{`file ${path}`}</i>,
}))

afterEach(cleanup)

describe('native AppNoteGroupHead', () => {
  it('a file’s group: its type’s icon, its name and its count', () => {
    const view = render(
      <AppNoteGroupHead
        group={{
          key: 'file:a/signup-run.mp4',
          name: 'signup-run.mp4',
          icon: 'video',
          file: 'a/signup-run.mp4',
          count: '3 notes',
          rows: [],
        }}
      />,
    )
    expect(view.getByRole('header')).toBeTruthy()
    expect(view.getByText('file a/signup-run.mp4')).toBeTruthy()
    expect(view.getByText('signup-run.mp4')).toBeTruthy()
    expect(view.getByText('· 3 notes')).toBeTruthy()
  })

  it('a website’s globe, and the app’s or Overseer’s screen', () => {
    const group = { key: 'k', name: 'acme.dev', count: '1 note', rows: [] }
    const site = render(<AppNoteGroupHead group={{ ...group, icon: 'website' }} />)
    expect(site.getByText('globe')).toBeTruthy()
    cleanup()
    const app = render(<AppNoteGroupHead group={{ ...group, icon: 'overseer' }} />)
    expect(app.getByText('monitor')).toBeTruthy()
  })
})
