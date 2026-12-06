import { cleanup, fireEvent, render } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { APP_POINTING_DEFAULT_OPTIONS } from '../../../headless/utils/appNotesConstants'
import type { AppPointing } from '../../../headless/utils/appNotesTypes'
import { pageCaptureOf } from '../../../headless/utils/testUtils/screenshotAnnotationFakes'
import AppPointingBar from './AppPointingBar'

vi.mock('react-native', async () => (await import('./appNoteTestMocks')).appNoteReactNativeMock)
vi.mock('../../hooks/useNativeTheme', async () => {
  const tokens = await import('../../../tokens/native')
  return {
    useNativeTheme: () => ({ theme: tokens.nativeLightTheme, status: tokens.nativeLightStatus }),
  }
})
vi.mock('../../icons', () => ({
  IconClose: () => null,
  IconListBullets: () => null,
  IconPointer: () => null,
  IconSettings: () => null,
  IconTarget: () => null,
}))
vi.mock('../../primitives/SegmentedControl', () => ({
  default: ({
    options,
    onChange,
  }: {
    options: { value: string; label: string }[]
    onChange: (value: string) => void
  }): ReactNode => (
    <div>
      {options.map((option) => (
        <button key={option.value} role="radio" onClick={() => onChange(option.value)}>
          {option.label}
        </button>
      ))}
    </div>
  ),
}))

afterEach(cleanup)

function pointing(overrides: Partial<AppPointing> = {}): AppPointing {
  return {
    source: { kind: 'app', url: '/settings/billing', title: 'Billing' },
    name: 'Acme app',
    mode: 'pick',
    onModeChange: vi.fn(),
    options: APP_POINTING_DEFAULT_OPTIONS,
    onOptionsChange: vi.fn(),
    onClose: vi.fn(),
    ...overrides,
  }
}

describe('native AppPointingBar', () => {
  it('on a phone: dock modes, the chat with its notes, and the red Close', () => {
    const bar = pointing()
    const chat = vi.fn()
    const view = render(<AppPointingBar pointing={bar} compact noteCount={1} onShowChat={chat} />)
    expect(view.getByText('Pointing at Acme app')).toBeTruthy()
    expect(view.getByLabelText('Pick').getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(view.getByLabelText('Mark'))
    expect(bar.onModeChange).toHaveBeenCalledExactlyOnceWith('mark')
    fireEvent.click(view.getByLabelText('Chat · 1 note'))
    expect(chat).toHaveBeenCalledOnce()
    fireEvent.click(view.getByLabelText('Stop pointing and close the page'))
    expect(bar.onClose).toHaveBeenCalledOnce()
  })

  it('names the chat plainly without notes', () => {
    const view = render(<AppPointingBar pointing={pointing()} compact onShowChat={vi.fn()} />)
    expect(view.getByLabelText('Chat')).toBeTruthy()
  })

  it('wide: address, modes with a hint, and options', () => {
    const bar = pointing()
    const view = render(<AppPointingBar pointing={bar} />)
    expect(view.getByText('/settings/billing')).toBeTruthy()
    expect(view.getByText('Pick: click anything to add a note')).toBeTruthy()
    fireEvent.click(view.getByRole('radio', { name: 'Browse' }))
    expect(bar.onModeChange).toHaveBeenCalledExactlyOnceWith('browse')
    fireEvent.click(view.getByLabelText('Options'))
    fireEvent.click(view.getByRole('switch', { name: 'Picture with each note' }))
    expect(bar.onOptionsChange).toHaveBeenCalledExactlyOnceWith({
      ...APP_POINTING_DEFAULT_OPTIONS,
      pictures: false,
    })
  })

  it('shows what the agent shares, wide and on a phone', () => {
    const share = <p>Agent driving acme.dev</p>
    const wide = render(<AppPointingBar pointing={pointing()} share={share} />)
    expect(wide.getByText('Agent driving acme.dev')).toBeTruthy()
    wide.unmount()
    const phone = render(
      <AppPointingBar pointing={pointing()} compact onShowChat={vi.fn()} share={share} />,
    )
    expect(phone.getByText('Agent driving acme.dev')).toBeTruthy()
  })

  it('offers Capture beside Mark only when the page can be captured, wide and on a phone', () => {
    const plain = render(<AppPointingBar pointing={pointing()} compact onShowChat={vi.fn()} />)
    expect(plain.queryByLabelText('Capture')).toBeNull()
    plain.unmount()
    const bar = pointing({ capture: pageCaptureOf() })
    const phone = render(<AppPointingBar pointing={bar} compact onShowChat={vi.fn()} />)
    fireEvent.click(phone.getByLabelText('Capture'))
    expect(bar.onModeChange).toHaveBeenCalledExactlyOnceWith('capture')
    phone.unmount()
    const wide = render(
      <AppPointingBar
        pointing={pointing({ mode: 'capture', capture: pageCaptureOf({ phase: 'preview' }) })}
      />,
    )
    expect(wide.getAllByRole('radio').map((radio) => radio.textContent)).toEqual([
      'Browse',
      'Pick',
      'Mark',
      'Capture',
    ])
    expect(wide.getByText('Drag across the picture to crop it')).toBeTruthy()
  })
})
