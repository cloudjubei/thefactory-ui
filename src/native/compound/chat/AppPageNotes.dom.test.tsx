import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AppPageMark } from '../../../headless/utils/appNotesTypes'
import AppPageNotes from './AppPageNotes'

vi.mock('react-native', async () => (await import('./appNoteTestMocks')).appNoteReactNativeMock)
vi.mock('../../hooks/useNativeTheme', async () => {
  const tokens = await import('../../../tokens/native')
  return {
    useNativeTheme: () => ({ theme: tokens.nativeLightTheme, status: tokens.nativeLightStatus }),
  }
})

afterEach(cleanup)

const MARKS: AppPageMark[] = [
  { id: 'a', badge: '1', agent: false, kind: 'element', box: { x: 1, y: 2, width: 3, height: 4 } },
  { id: 'b', badge: 'A1', agent: true, kind: 'area', box: { x: 1, y: 2, width: 3, height: 4 } },
]

describe('native AppPageNotes', () => {
  it('draws each badge, the agent’s as its own, and links a pressed badge', () => {
    const link = vi.fn()
    const view = render(<AppPageNotes marks={MARKS} numbers linkedNoteId="b" onLinkNote={link} />)
    fireEvent.click(view.getByLabelText('1'))
    expect(link).toHaveBeenLastCalledWith('a')
    fireEvent.click(view.getByLabelText('Agent note 1'))
    expect(link).toHaveBeenLastCalledWith(null)
  })

  it('with numbers off, shows only the note flashing', () => {
    const view = render(<AppPageNotes marks={MARKS} numbers={false} flashNoteId="a" />)
    expect(view.queryByTestId('note-mark-a')).not.toBeNull()
    expect(view.queryByTestId('note-mark-b')).toBeNull()
  })
})
