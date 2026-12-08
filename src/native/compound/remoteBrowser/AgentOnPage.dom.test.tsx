import { cleanup, render } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { RemoteBrowserAgentMark } from '../../../headless/utils/remoteBrowserTypes'
import AgentOnPage from './AgentOnPage'

const moves = vi.hoisted(() => [] as { toValue: unknown; duration: number }[])

vi.mock('react-native', async () => {
  const { appNoteReactNativeMock } = await import('../chat/appNoteTestMocks')
  class Value {
    value: number
    constructor(value: number) {
      this.value = value
    }
    setValue(value: number) {
      this.value = value
    }
    interpolate() {
      return 0
    }
  }
  class ValueXY {
    x = new Value(0)
    y = new Value(0)
    constructor(start: { x: number; y: number }) {
      this.setValue(start)
    }
    setValue({ x, y }: { x: number; y: number }) {
      this.x.setValue(x)
      this.y.setValue(y)
    }
  }
  return {
    ...appNoteReactNativeMock,
    Animated: {
      Value,
      ValueXY,
      View: ({ children, testID }: { children?: ReactNode; testID?: string }) => (
        <div data-testid={testID}>{children}</div>
      ),
      timing: (_value: unknown, config: { toValue: unknown; duration: number }) => ({
        start: () => moves.push(config),
      }),
    },
  }
})
vi.mock('../../hooks/useNativeTheme', async () => {
  const tokens = await import('../../../tokens/native')
  return {
    useNativeTheme: () => ({ theme: tokens.nativeLightTheme, status: tokens.nativeLightStatus }),
  }
})

afterEach(() => {
  cleanup()
  moves.length = 0
})

const PICKING: RemoteBrowserAgentMark = {
  action: 'picking',
  box: { x: 40, y: 60, width: 100, height: 30 },
  pointer: { x: 90, y: 75 },
}

describe('native AgentOnPage', () => {
  it('draws nothing before the agent does anything', () => {
    const view = render(<AgentOnPage mark={null} />)
    expect(view.queryByTestId('agent-pointer')).toBeNull()
    expect(view.queryByTestId('agent-outline')).toBeNull()
  })

  it('shows its labelled pointer and outlines what the agent picks', () => {
    const view = render(<AgentOnPage mark={PICKING} />)
    expect(view.getByTestId('agent-pointer').textContent).toBe('Agent')
    expect(view.getByTestId('agent-outline')).toBeTruthy()
    expect(moves).toContainEqual(expect.objectContaining({ toValue: 1 }))
  })

  it('moves the pointer to the next thing the agent acts on', () => {
    const view = render(<AgentOnPage mark={PICKING} />)
    view.rerender(<AgentOnPage mark={{ ...PICKING, pointer: { x: 200, y: 300 } }} />)
    expect(moves).toContainEqual({
      toValue: { x: 200, y: 300 },
      duration: 450,
      useNativeDriver: false,
    })
  })

  it('draws a marked area as it goes', () => {
    const view = render(<AgentOnPage mark={{ ...PICKING, action: 'marking' }} />)
    expect(view.getByTestId('agent-mark')).toBeTruthy()
    expect(view.queryByTestId('agent-outline')).toBeNull()
    expect(moves).toContainEqual(expect.objectContaining({ toValue: 1, duration: 450 }))
  })

  it('keeps its pointer for a step on the whole page and fades it once done', () => {
    const view = render(<AgentOnPage mark={PICKING} />)
    view.rerender(<AgentOnPage mark={{ action: 'scrolling', box: null, pointer: null }} />)
    expect(view.getByTestId('agent-pointer')).toBeTruthy()
    expect(view.queryByTestId('agent-outline')).toBeNull()
    view.rerender(<AgentOnPage mark={null} />)
    expect(view.getByTestId('agent-pointer')).toBeTruthy()
    expect(moves.at(-1)).toMatchObject({ toValue: 0 })
  })
})
