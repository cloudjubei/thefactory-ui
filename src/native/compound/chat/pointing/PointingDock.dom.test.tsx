import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { APP_POINTING_MODES } from '../../../../headless/utils/appNotesConstants'
import PointingDock, {
  PointingCloseButton,
  PointingLiveDot,
  PointingModeIcon,
} from './PointingDock'

vi.mock(
  'react-native',
  async () => (await import('../attachments/attachmentTestMocks')).attachmentReactNativeMock,
)
vi.mock('../../../hooks/useNativeTheme', async () => {
  const tokens = await import('../../../../tokens/native')
  return {
    useNativeTheme: () => ({ theme: tokens.nativeLightTheme, status: tokens.nativeLightStatus }),
  }
})
vi.mock('../../../icons', () => ({
  IconClose: () => null,
  IconListBullets: () => <i>list</i>,
  IconPointer: () => <i>pointer</i>,
  IconTarget: () => <i>target</i>,
}))

afterEach(cleanup)

describe('native PointingDock', () => {
  it('the modes as a dock, the one on pressed, and Chat with the notes counted', () => {
    const change = vi.fn()
    const chat = vi.fn()
    const view = render(
      <PointingDock
        head={<span>Pointing at Acme app</span>}
        end={<PointingCloseButton onPress={vi.fn()} compact />}
        modes={APP_POINTING_MODES}
        mode="mark"
        onModeChange={change}
        noteCount={1}
        onShowChat={chat}
      />,
    )
    expect(view.getByText('Pointing at Acme app')).toBeTruthy()
    expect(view.getByLabelText('Mark').getAttribute('aria-pressed')).toBe('true')
    expect(view.getByLabelText('Pick').getAttribute('aria-pressed')).toBe('false')
    fireEvent.click(view.getByLabelText('Pick'))
    expect(change).toHaveBeenCalledWith('pick')
    fireEvent.click(view.getByLabelText('Chat · 1 note'))
    expect(chat).toHaveBeenCalledTimes(1)
  })

  it('reads Chat alone with no notes, and has none without a way back', () => {
    const view = render(
      <PointingDock
        head={null}
        end={null}
        modes={APP_POINTING_MODES}
        mode="browse"
        onModeChange={vi.fn()}
        onShowChat={vi.fn()}
      />,
    )
    expect(view.getByLabelText('Chat')).toBeTruthy()
    cleanup()
    const bare = render(
      <PointingDock
        head={null}
        end={null}
        modes={APP_POINTING_MODES}
        mode="browse"
        onModeChange={vi.fn()}
      />,
    )
    expect(bare.queryByLabelText('Chat')).toBeNull()
  })

  it('the red Close stops pointing', () => {
    const close = vi.fn()
    const view = render(<PointingCloseButton onPress={close} />)
    fireEvent.click(view.getByLabelText('Stop pointing and close the page'))
    expect(close).toHaveBeenCalledTimes(1)
  })

  it('draws each mode’s icon, and the live dot', () => {
    const view = render(
      <>
        <PointingModeIcon mode="browse" color="#000" />
        <PointingModeIcon mode="pick" color="#000" />
        <PointingModeIcon mode="mark" color="#000" />
        <PointingModeIcon mode="capture" color="#000" />
        <PointingLiveDot agent />
      </>,
    )
    expect(view.getByText('pointer')).toBeTruthy()
    expect(view.getByText('target')).toBeTruthy()
  })
})
