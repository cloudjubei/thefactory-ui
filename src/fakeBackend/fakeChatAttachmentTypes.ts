import type { ChatRecordingPageChange } from '../headless/api/generated'

/** A file the fake keeps for a chat: whose it is, how big, and for a recording the pages it went through. */
export type FakeKeptChatFile = {
  chatKey: string
  size: number
  pagesVisited?: ChatRecordingPageChange[]
}
