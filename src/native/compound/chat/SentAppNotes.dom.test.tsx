import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AppNote } from '../../../headless/utils/appNotesTypes'
import SentAppNotes from './SentAppNotes'

vi.mock('react-native', async () => (await import('./appNoteTestMocks')).appNoteReactNativeMock)
vi.mock('../../hooks/useNativeTheme', async () => {
  const tokens = await import('../../../tokens/native')
  return {
    useNativeTheme: () => ({ theme: tokens.nativeLightTheme, status: tokens.nativeLightStatus }),
  }
})

afterEach(cleanup)

const NOTE: AppNote = {
  id: 'a',
  projectId: 'p',
  comment: 'Bigger',
  targets: [{ kind: 'element', selector: '#u', outerHtml: '<button>Upgrade</button>' }],
  screenshotFile: '.factory/attachments/u.png',
}

describe('native SentAppNotes', () => {
  it('lists the notes with their pictures, as the host reads them', () => {
    const view = render(
      <SentAppNotes notes={[NOTE]} pictureSourceOf={(path) => ({ uri: `file:///${path}` })} />,
    )
    expect(view.getByText('“Upgrade” button')).toBeTruthy()
    expect(view.getByText('— Bigger')).toBeTruthy()
    expect(view.container.querySelector('img')?.getAttribute('src')).toBe(
      'file:///.factory/attachments/u.png',
    )
  })

  it('marks an agent’s note', () => {
    const view = render(<SentAppNotes notes={[{ ...NOTE, author: 'agent' }]} align="start" />)
    expect(view.getByLabelText('Agent note 1')).toBeTruthy()
    expect(view.container.querySelector('img')).toBeNull()
  })
})
