import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { UseAttachedHtmlSettings } from '../../../headless/hooks/useAttachedHtmlSettings'
import AttachedHtmlSetting from './AttachedHtmlSetting'

vi.mock(
  'react-native',
  async () => (await import('../chat/appNoteTestMocks')).appNoteReactNativeMock,
)
vi.mock('../../hooks/useNativeTheme', async () => {
  const tokens = await import('../../../tokens/native')
  return {
    useNativeTheme: () => ({ theme: tokens.nativeLightTheme, status: tokens.nativeLightStatus }),
  }
})
vi.mock('../../primitives/Switch', () => ({
  Switch: ({
    checked,
    disabled,
    onCheckedChange,
    accessibilityLabel,
  }: {
    checked: boolean
    disabled?: boolean
    onCheckedChange: (next: boolean) => void
    accessibilityLabel?: string
  }) => (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={accessibilityLabel}
      disabled={disabled}
      onClick={() => onCheckedChange(!checked)}
    />
  ),
}))

vi.mock('../../primitives/Alert', () => ({
  default: ({ children }: { children: string }) => <div role="alert">{children}</div>,
}))

afterEach(cleanup)

const setting = (overrides: Partial<UseAttachedHtmlSettings> = {}): UseAttachedHtmlSettings => ({
  runScripts: true,
  readError: null,
  label: 'Run scripts in attached HTML files',
  saveError: null,
  setRunScripts: vi.fn(async () => {}),
  ...overrides,
})

describe('native AttachedHtmlSetting', () => {
  it('switches at once', () => {
    const value = setting()
    const view = render(<AttachedHtmlSetting setting={value} />)
    const toggle = view.getByRole('switch', { name: 'Run scripts in attached HTML files' })
    expect(toggle.getAttribute('aria-checked')).toBe('true')
    fireEvent.click(toggle)
    expect(value.setRunScripts).toHaveBeenCalledWith(false)
  })

  it('waits for the first answer, and says so when it could not be read instead of a default', () => {
    const view = render(
      <AttachedHtmlSetting
        setting={setting({ runScripts: null, readError: new Error('Settings could not be read') })}
      />,
    )
    expect((view.getByRole('switch') as HTMLButtonElement).disabled).toBe(true)
    expect(view.getByText('Couldn’t read that setting: Settings could not be read')).toBeTruthy()
  })

  it('says why a change could not be kept', () => {
    const view = render(
      <AttachedHtmlSetting setting={setting({ saveError: new Error('Not saved') })} />,
    )
    expect(view.getByText('Couldn’t save that setting: Not saved')).toBeTruthy()
  })

  it('says both when the read and a change both failed', () => {
    const view = render(
      <AttachedHtmlSetting
        setting={setting({ readError: new Error('Gone'), saveError: new Error('Not saved') })}
      />,
    )
    expect(view.getAllByRole('alert')).toHaveLength(2)
  })
})
