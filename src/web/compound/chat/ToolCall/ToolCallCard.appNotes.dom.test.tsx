import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ToolCallCard from './ToolCallCard'

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const FILE = '.factory/attachments/d/0a1b2d-pricing-spec.pdf'
const call = {
  id: 't1',
  name: 'appNoteMark',
  arguments: {
    comment: '$144 here: twelve months, not ten',
    area: { page: 3, x: 1, y: 2, width: 3, height: 4 },
    options: { file: FILE },
  },
}

describe('ToolCallCard on a pointing tool', () => {
  it('reads what was done and the note it made, never the comment', () => {
    render(
      <ToolCallCard
        toolCall={call as never}
        resultType="success"
        result={{
          note: {
            id: 'a',
            projectId: '',
            comment: '$144 here: twelve months, not ten',
            targets: [],
            source: {
              kind: 'attachment',
              file: FILE,
              media: 'document',
              title: 'pricing-spec.pdf',
            },
          },
          listed: { number: 1 },
        }}
      />,
    )
    expect(screen.getByText('Mark an area')).toBeTruthy()
    expect(screen.getByText('note 1 · pricing-spec.pdf')).toBeTruthy()
    expect(screen.queryByText(/twelve months/)).toBeNull()
  })

  it('names the page the agent has open while it waits on a call with no file', () => {
    render(
      <ToolCallCard
        toolCall={{ id: 't2', name: 'appNoteMark', arguments: { area: { ref: 'e8' } } } as never}
        resultType="running"
        appNotePlace="localhost:5173/projects/k/app"
      />,
    )
    expect(screen.getByText('Mark an area')).toBeTruthy()
    expect(screen.getByText('localhost:5173/projects/k/app')).toBeTruthy()
  })
})
