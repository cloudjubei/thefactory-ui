import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { ChatMessageLike } from '../../../headless/utils/chatTypes'
import MessageRow from './MessageRow'

vi.stubGlobal(
  'ResizeObserver',
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
)
vi.mock('./SentRecordings', () => ({
  default: ({ recordings }: { recordings: unknown[] }) => (
    <div data-testid="recordings">{JSON.stringify({ recordings })}</div>
  ),
}))
vi.mock('./MessageFiles', () => ({
  default: ({ paths }: { paths: string[] }) => (
    <div data-testid="files">{JSON.stringify({ paths })}</div>
  ),
}))

afterEach(cleanup)

const CLIP = '.factory/attachments/c/clip.webm'
const OTHER = '.factory/attachments/c/other.webm'
const RECORDING = {
  clip: CLIP,
  bundle: `${CLIP}.recording`,
  streams: ['video' as const],
  ticked: ['video' as const],
}

const at = (msg: ChatMessageLike) =>
  render(
    <MessageRow
      msg={msg}
      globalIndex={0}
      totalMessages={1}
      isThinking={false}
      isLast
      prevUserMessagesLen={0}
      enhancedTotalLength={1}
    />,
  )

describe('recordings on a message', () => {
  it('shows a recording’s clip once, on the recording', () => {
    at({
      role: 'user',
      content: 'It broke',
      files: [CLIP, OTHER, 'plan.pdf'],
      recordings: [RECORDING],
    })
    expect(JSON.parse(screen.getByTestId('recordings').textContent ?? '')).toEqual({
      recordings: [RECORDING],
    })
    expect(JSON.parse(screen.getByTestId('files').textContent ?? '')).toEqual({
      paths: [OTHER, 'plan.pdf'],
    })
  })

  it('shows no file list when the clip was all the message held', () => {
    at({ role: 'user', content: '', files: [CLIP], recordings: [RECORDING] })
    expect(screen.getByTestId('recordings')).toBeTruthy()
    expect(screen.queryByTestId('files')).toBeNull()
  })

  it('shows recordings only under a person’s message', () => {
    at({ role: 'assistant', content: 'Seen', recordings: [RECORDING] })
    expect(screen.queryByTestId('recordings')).toBeNull()
  })
})
