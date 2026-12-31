import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('react-native', () => vi.importActual('react-native-web'))
vi.mock('react-native-svg', async () => (await import('./goalLoop/goalLoopTestMocks')).svgMock)
const scheme = vi.hoisted(() => ({ colorScheme: 'light' }))
vi.mock('nativewind', () => ({ useColorScheme: () => scheme }))

import { OverlayProvider } from '../primitives/Overlay'
import { ModelChip, type ModelChipProps } from './ModelChip'

afterEach(() => {
  cleanup()
  scheme.colorScheme = 'light'
})

const LOGINS = [
  { id: 'login-1', label: 'Main login' },
  { id: 'login-2', label: 'Second login' },
]

function show(over: Partial<ModelChipProps> = {}) {
  const onPickCliLogin = vi.fn()
  render(
    <OverlayProvider>
      <ModelChip
        editable
        useCli
        model="gpt-5"
        activeCli="codex"
        enabledClis={['codex']}
        cliModels={[{ id: 'gpt-5', label: 'GPT-5' }] as ModelChipProps['cliModels']}
        activeConfig={null}
        recents={[]}
        configs={[{ id: 'config-1' }]}
        onPick={vi.fn()}
        onOpenSettings={vi.fn()}
        getPrice={async () => undefined}
        onToggleUseCli={vi.fn()}
        {...{ cliLogins: LOGINS, activeCliLogin: 'login-1', onPickCliLogin }}
        {...over}
      />
    </OverlayProvider>,
  )
  return onPickCliLogin
}

/** How bright a colour of the page is, 0 to 255, over a dark page where it lets that through. */
function brightness(colour: string): number {
  const [r = 0, g = 0, b = 0, alpha = 1] = (colour.match(/[\d.]+/g) ?? []).map(Number)
  return ((r + g + b) / 3) * alpha
}

describe('ModelChip (native)', () => {
  it.each(['chat', 'activity'] as const)(
    'has light words on a dark ground in the dark theme: %s',
    (mode) => {
      scheme.colorScheme = 'dark'
      show({ mode })
      const ground = screen.getByRole('button').firstElementChild!
      expect(brightness(getComputedStyle(ground).backgroundColor)).toBeLessThan(100)
      expect(brightness(getComputedStyle(screen.getByText('GPT-5')).color)).toBeGreaterThan(200)
    },
  )

  it('stands closed, and open at first where that is asked', () => {
    show()
    expect(screen.queryByText('Select model')).toBeNull()
    cleanup()
    show({ defaultOpen: true })
    expect(screen.getByText('Select model')).toBeTruthy()
    fireEvent.click(screen.getByLabelText('Dismiss sheet'))
  })

  it('offers each stored login of the CLI, and marks the one picked', () => {
    const onPickCliLogin = show({ defaultOpen: true })
    expect(screen.getByText('Login')).toBeTruthy()
    const row = (name: string) => screen.getByText(name).closest('[role="menuitem"]')!
    expect(row('Main login').textContent).toContain('✓')
    expect(row('Second login').textContent).not.toContain('✓')
    fireEvent.click(row('Second login'))
    expect(onPickCliLogin).toHaveBeenCalledExactlyOnceWith('login-2')
  })

  it.each<[string, Partial<ModelChipProps>]>([
    ['there is only one', { cliLogins: LOGINS.slice(0, 1) }],
    ['nobody asks for it', { onPickCliLogin: undefined }],
    ['the API is picked', { useCli: false }],
  ])('has no word of logins where %s', (_case, over) => {
    show({ defaultOpen: true, ...over })
    expect(screen.getByText('Select model')).toBeTruthy()
    expect(screen.queryByText('Login')).toBeNull()
  })
})
