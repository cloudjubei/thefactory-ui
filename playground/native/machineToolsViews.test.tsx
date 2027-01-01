// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('react-native', () => vi.importActual('react-native-web'))
vi.mock('react-native-markdown-display', () => vi.importActual('./stubs/markdown.tsx'))
vi.mock('react-native-gesture-handler', () => vi.importActual('./stubs/gestureHandler.tsx'))
vi.mock('react-native-reanimated', () => vi.importActual('./stubs/reanimated.tsx'))
vi.mock('react-native-webview', () => vi.importActual('./stubs/webview.tsx'))
vi.mock('nativewind', () => ({ useColorScheme: () => ({ colorScheme: 'light' }) }))
vi.mock('react-native-svg', () => ({
  default: 'svg',
  Circle: 'circle',
  Line: 'line',
  Path: 'path',
  Polygon: 'polygon',
  Polyline: 'polyline',
  Rect: 'rect',
}))

import { machineToolFlowView } from 'thefactory-ui/headless'
import {
  MACHINE_TOOL_UPDATE_STATES,
  MACHINE_TOOLS_TAB_STATES,
} from '../scenes/machineToolsFixtures'
import { MACHINE_TOOLS_VIEWS } from './machineToolsViews'

afterEach(cleanup)

const show = (view: string, state: string) => {
  const found = MACHINE_TOOLS_VIEWS.find((v) => v.id === view)!
  render(<>{found.render(new URLSearchParams({ state }))}</>)
  return document.body.textContent ?? ''
}

describe('machine tools native views', () => {
  it.each(MACHINE_TOOLS_TAB_STATES.filter(({ rows }) => rows && rows.length > 0))(
    'shows every row of the Tools tab $id',
    ({ id, rows }) => {
      const text = show('machine-tools-settings', id)
      for (const row of rows!) expect(text).toContain(row.why)
    },
  )

  it.each(MACHINE_TOOL_UPDATE_STATES)('shows the update step $id with its title', (state) => {
    expect(show('machine-tool-update', state.id)).toContain(
      machineToolFlowView(state.row, state.update).title,
    )
  })

  it('shows each state of its own, not the first', () => {
    expect(show('machine-tools-settings', 'group')).toContain('Used by cotterly-ios')
    cleanup()
    expect(show('machine-tools-settings', 'empty')).toContain('None of the checks')
    cleanup()
    expect(show('machine-tool-update', 'done')).toContain('Unit tests')
  })

  it('shows the download against the free disk, and holds Install when the disk is too small', () => {
    expect(show('machine-tool-update', 'confirm-command')).toContain(
      'Download 62.8 MB · 120 GB free on this Mac',
    )
    cleanup()
    const short = show('machine-tool-update', 'confirm-disk-short')
    expect(short).toContain('Download 62.8 MB · 80 MB free on this Mac')
    expect(short).toContain('Free 108.5 MB more on this Mac to install it.')
    const install = [...document.querySelectorAll('[role="button"], button')].find(
      (el) => el.textContent === 'Install',
    )
    expect(install?.getAttribute('aria-disabled')).toBe('true')
    cleanup()
    expect(show('machine-tool-update', 'confirm-app-store')).not.toContain('free on this Mac')
  })
})
