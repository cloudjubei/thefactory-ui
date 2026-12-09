import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { ChatMessageLike } from '../../../headless/utils/chatTypes'
import MessageRow from './MessageRow'

vi.mock('react-native', async () => (await import('../supervisor/nativeTestMocks')).reactNativeMock)
vi.mock('../../hooks/useNativeTheme', async () => {
  const tokens = await import('../../../tokens/native')
  return {
    useNativeTheme: () => ({ theme: tokens.nativeLightTheme, status: tokens.nativeLightStatus }),
  }
})
vi.mock('../../icons', () => ({
  IconToolbox: () => null,
  IconDelete: () => null,
  IconRefreshChat: () => null,
}))
vi.mock('../Markdown', () => ({ default: () => null }))
vi.mock('../files/RichText', () => ({ default: () => null }))
vi.mock('./ToolCall/ToolCallCard', () => ({ default: () => null }))
vi.mock('./ToolCall/SubagentSteps', () => ({ default: () => null }))
vi.mock('./BackgroundResultsRow', () => ({ default: () => null }))
vi.mock('./ManagerCards', () => ({ ManagerCardView: () => null }))
vi.mock('./ParkClosureLine', () => ({ RunParkClosure: () => null }))
vi.mock('./AnsweredQuestionBubble', () => ({ default: () => null }))
vi.mock('./OpenQuestionsCard', () => ({ default: () => null }))
vi.mock('./ChatStopCard', () => ({ default: () => null }))

vi.mock('./SentRecordings', () => ({
  default: ({ recordings, videoMarks }: { recordings: unknown[]; videoMarks?: unknown[] }) => (
    <div data-testid="recordings">
      {JSON.stringify({ recordings, marks: videoMarks?.length ?? 0 })}
    </div>
  ),
}))
vi.mock('./MessageFiles', () => ({
  default: ({ paths, videoMarks }: { paths: string[]; videoMarks?: { video: string }[] }) => (
    <div data-testid="files">
      {JSON.stringify({ paths, marks: (videoMarks ?? []).map((mark) => mark.video) })}
    </div>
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
const marks = [
  { video: CLIP, timeSec: 18, note: 'Pressed Run sign-off' },
  { video: OTHER, timeSec: 2 },
]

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

describe('recordings on a message (native)', () => {
  it('shows a recording’s clip and its marks once, on the recording', () => {
    at({
      role: 'user',
      content: 'It broke',
      files: [CLIP, OTHER, 'plan.pdf'],
      videoMarks: marks,
      recordings: [RECORDING],
    })
    expect(JSON.parse(screen.getByTestId('recordings').textContent ?? '')).toEqual({
      recordings: [RECORDING],
      marks: 2,
    })
    expect(JSON.parse(screen.getByTestId('files').textContent ?? '')).toEqual({
      paths: [OTHER, 'plan.pdf'],
      marks: [OTHER],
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
