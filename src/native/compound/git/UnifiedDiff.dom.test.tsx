import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('react-native', () => vi.importActual('react-native-web'))
vi.mock('nativewind', () => ({ useColorScheme: () => ({ colorScheme: 'light' }) }))
vi.mock('./BinaryDiffView', () => ({ default: () => null }))

import { nativeLightTheme, nativePalette } from '../../../tokens/native'
import UnifiedDiff from './UnifiedDiff'

afterEach(cleanup)

const PATCH = '--- a/a.ts\n+++ b/a.ts\n@@ -1,2 +1,2 @@\n same\n-before\n+after\n'

const rgb = (hex: string) =>
  `rgb(${[1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)).join(', ')})`
const styleOf = (text: string) => {
  const line = screen.getByText(text).parentElement!
  const { color, fontSize } = getComputedStyle(line)
  return { color, fontSize }
}

describe('UnifiedDiff (native)', () => {
  it('colours the lines themselves where they are glanced at', () => {
    render(<UnifiedDiff inline patch={PATCH} />)
    expect(styleOf('after')).toEqual({ color: rgb(nativePalette.green[700]), fontSize: '11px' })
    expect(styleOf('before').color).toBe(rgb(nativePalette.red[700]))
  })

  it('writes legible code in the text’s own colour, larger', () => {
    render(<UnifiedDiff inline legible patch={PATCH} />)
    const read = { color: rgb(nativeLightTheme.text.primary), fontSize: '12px' }
    expect(['same', 'before', 'after'].map(styleOf)).toEqual([read, read, read])
  })
})
