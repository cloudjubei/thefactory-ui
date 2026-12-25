import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { nativeDarkStatus } from '../../../tokens/native'

vi.mock('react-native', () => vi.importActual('react-native-web'))
vi.mock('../../hooks/useNativeTheme', async () => {
  const tokens = await import('../../../tokens/native')
  return {
    useNativeTheme: () => ({ theme: tokens.nativeDarkTheme, status: tokens.nativeDarkStatus }),
  }
})
vi.mock('../../primitives/Button', () => ({ Button: () => null }))

import RunManagerBar from './RunManagerBar'

const rgb = (colour: string) => {
  const probe = document.createElement('i')
  probe.style.color = colour
  return probe.style.color
}

afterEach(cleanup)

describe('RunManagerBar', () => {
  it.each([
    ['waiting', 'on_hold'],
    ['looking', 'working'],
  ] as const)('draws its dot while %s in the colour made for its own background', (state, tone) => {
    render(<RunManagerBar status={{ state, text: 'Manager has this.' }} />)
    const dots = [...document.querySelectorAll<HTMLElement>('div')].filter(
      (el) => el.style.width === '10px',
    )
    expect(dots.map((dot) => dot.style.backgroundColor)).toEqual([
      rgb(nativeDarkStatus[tone].softFg),
    ])
  })
})
