import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AppNote } from '../../../../headless/utils/appNotesTypes'
import AttachmentMarks from './AttachmentMarks'

vi.mock(
  'react-native',
  async () => (await import('./attachmentTestMocks')).attachmentReactNativeMock,
)
vi.mock('../../../hooks/useNativeTheme', async () => {
  const tokens = await import('../../../../tokens/native')
  return {
    useNativeTheme: () => ({ theme: tokens.nativeLightTheme, status: tokens.nativeLightStatus }),
  }
})

afterEach(cleanup)

const NOTE: AppNote = {
  id: 'n',
  projectId: '',
  comment: '',
  targets: [{ kind: 'area', rect: { x: 10, y: 10, width: 50, height: 20, space: 'media-px' } }],
}

describe('native AttachmentMarks', () => {
  it('draws each note at its box with its badge, the agent’s named as the agent’s', () => {
    const view = render(
      <AttachmentMarks
        drawn={[
          { note: NOTE, badge: '1', agent: false },
          { note: { ...NOTE, id: 'a' }, badge: '1', agent: true },
        ]}
        boxOf={(target) => (target.kind === 'area' ? target.rect : undefined)}
        drawing={false}
        onBox={vi.fn()}
      />,
    )
    expect(view.getByLabelText('1')).toBeTruthy()
    expect(view.getByLabelText('Agent note 1')).toBeTruthy()
    expect(view.queryByLabelText('Drag across an area')).toBeNull()
  })

  it('a drag in Mark or Capture gives its box; a press with no drag, the whole', () => {
    const box = vi.fn()
    const press = vi.fn()
    const view = render(
      <AttachmentMarks drawn={[]} boxOf={() => undefined} drawing onBox={box} onPress={press} />,
    )
    const surface = view.getByLabelText('Drag across an area')
    fireEvent.mouseDown(surface, { clientX: 20, clientY: 30 })
    fireEvent.mouseMove(surface, { clientX: 120, clientY: 90 })
    fireEvent.mouseUp(surface, { clientX: 120, clientY: 90 })
    expect(box).toHaveBeenCalledWith({ x: 20, y: 30, width: 100, height: 60 })
    fireEvent.mouseDown(surface, { clientX: 20, clientY: 30 })
    fireEvent.mouseUp(surface, { clientX: 21, clientY: 31 })
    expect(press).toHaveBeenCalledTimes(1)
    expect(box).toHaveBeenCalledTimes(1)
  })
})
