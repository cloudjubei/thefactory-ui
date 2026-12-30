import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('react-native', () => vi.importActual('react-native-web'))
vi.mock('nativewind', () => ({ useColorScheme: () => ({ colorScheme: 'light' }) }))

import { nativeLightStatus, nativeLightTheme } from '../../../tokens/native'
import { colourOnPage } from '../goalLoop/goalLoopTestMocks'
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

  it('outlines a step that was taken off in its own tone, and one still to come in none', () => {
    render(<StatusMarker shape="dashed" tone="stuck" tinted label="Void" />)
    render(<StatusMarker shape="dashed" tone="stuck" label="Not started" />)
    const outline = (label: string) => getComputedStyle(screen.getByLabelText(label))
    expect(outline('Void').borderTopColor).toBe(colourOnPage(nativeLightStatus.stuck.bg))
    expect(outline('Not started').borderTopColor).toBe(colourOnPage(nativeLightTheme.border.strong))
  })

  it('has a size of its own in a column of steps', () => {
    render(<StatusMarker shape="ring" tone="running" size="step" label="Running" />)
    expect(getComputedStyle(screen.getByLabelText('Running')).width).toBe('20px')
  })
})
