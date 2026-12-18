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
  IconEyeOff: () => null,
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
  it('offers Record and says why a recording stopped from the page it points at, wide and on a phone', () => {
    const onRecord = vi.fn()
    const website = { kind: 'website' as const, url: 'https://acme.dev/' }
    const recording = pointing({ source: website, name: 'Website', recording: { onRecord } })
    const wide = render(<AppPointingBar pointing={recording} />)
    fireEvent.click(wide.getByLabelText('Record this page'))
    expect(onRecord).toHaveBeenCalledOnce()
    wide.unmount()
    const phone = render(<AppPointingBar pointing={recording} compact onShowChat={vi.fn()} />)
    fireEvent.click(phone.getByLabelText('Record this page'))
    expect(onRecord).toHaveBeenCalledTimes(2)
    phone.unmount()
    const capped = pointing({
      source: website,
      name: 'Website',
      recording: { notice: 'Stopped at 10:00, the longest a recording runs.' },
    })
    const stopped = render(<AppPointingBar pointing={capped} />)
    expect(stopped.getByText('Stopped at 10:00, the longest a recording runs.')).toBeTruthy()
    expect(stopped.queryByLabelText('Record this page')).toBeNull()
  })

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

  it('while the agent drives: the agent’s bar, what it does, and a neutral Hide, wide and on a phone', () => {
    const bar = pointing({
      agentDrives: true,
      agentWorking: true,
      agentCaption: 'Picking “Start trial” link',
    })
    const wide = render(<AppPointingBar pointing={bar} />)
    expect(wide.queryByLabelText('Stop pointing and close the page')).toBeNull()
    expect(wide.getByText('The agent keeps working')).toBeTruthy()
    expect(wide.getByText('Agent is using this page')).toBeTruthy()
    expect(wide.queryByText('Pointing at Acme app')).toBeNull()
    expect(wide.getByText('Picking “Start trial” link')).toBeTruthy()
    expect(wide.queryByText('Pick: click anything to add a note')).toBeNull()
    const hide = wide.getByLabelText('Hide the page; the agent keeps working')
    expect(hide.textContent).toBe('Hide')
    fireEvent.click(hide)
    expect(bar.onClose).toHaveBeenCalledOnce()
    wide.unmount()
    const phone = render(<AppPointingBar pointing={bar} compact onShowChat={vi.fn()} />)
    expect(phone.queryByLabelText('Stop pointing and close the page')).toBeNull()
    expect(phone.getByText('The agent keeps working')).toBeTruthy()
    expect(phone.getByText('Agent is using this page')).toBeTruthy()
    expect(phone.getByText('Picking “Start trial” link')).toBeTruthy()
    fireEvent.click(phone.getByLabelText('Hide the page; the agent keeps working'))
    expect(bar.onClose).toHaveBeenCalledTimes(2)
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

  it('once the agent is done with the page it drives: the agent’s page, Hide, no hint and no caption', () => {
    const bar = pointing({ agentDrives: true, agentCaption: 'Picking “Start trial” link' })
    const wide = render(<AppPointingBar pointing={bar} />)
    expect(wide.getByText('The agent’s page')).toBeTruthy()
    expect(wide.queryByText('Agent is using this page')).toBeNull()
    expect(wide.queryByText('The agent keeps working')).toBeNull()
    expect(wide.queryByText('Picking “Start trial” link')).toBeNull()
    expect(wide.queryByLabelText('Stop pointing and close the page')).toBeNull()
    expect(wide.getByText('Pick: click anything to add a note')).toBeTruthy()
    const hide = wide.getByLabelText('Hide the agent’s page')
    expect(hide.textContent).toBe('Hide')
    fireEvent.click(hide)
    expect(bar.onClose).toHaveBeenCalledOnce()
    wide.unmount()
    const phone = render(<AppPointingBar pointing={bar} compact onShowChat={vi.fn()} />)
    expect(phone.getByText('The agent’s page')).toBeTruthy()
    expect(phone.queryByText('The agent keeps working')).toBeNull()
    expect(phone.queryByText('Picking “Start trial” link')).toBeNull()
    fireEvent.click(phone.getByLabelText('Hide the agent’s page'))
    expect(bar.onClose).toHaveBeenCalledTimes(2)
  })

  it('keeps no empty caption line while the agent works without a step to tell', () => {
    const view = render(
      <AppPointingBar pointing={pointing({ agentDrives: true, agentWorking: true })} />,
    )
    expect(view.getByText('Agent is using this page')).toBeTruthy()
    expect(view.queryByTestId('agent-caption')).toBeNull()
  })
})
