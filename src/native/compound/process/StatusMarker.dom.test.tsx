import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('react-native', () => vi.importActual('react-native-web'))
vi.mock('nativewind', () => ({ useColorScheme: () => ({ colorScheme: 'light' }) }))

import { nativeLightStatus } from '../../../tokens/native'
import StatusMarker from './StatusMarker'

afterEach(cleanup)

const glyph = (color: string) => <span>{color}</span>

describe('StatusMarker (native)', () => {
  it('draws its glyph in the colour that reads on its shape', () => {
    render(<StatusMarker shape="solid" tone="done" renderGlyph={glyph} />)
    render(<StatusMarker shape="ring" tone="running" renderGlyph={glyph} />)
    expect(screen.getByText(nativeLightStatus.done.fg)).toBeTruthy()
    expect(screen.getByText(nativeLightStatus.running.bg)).toBeTruthy()
  })

  it('leaves a dashed one empty, and says what it stands for', () => {
    render(<StatusMarker shape="dashed" tone="stuck" label="Void" renderGlyph={glyph} />)
    expect(screen.getByLabelText('Void').textContent).toBe('')
  })
})
