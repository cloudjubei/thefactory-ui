import {
  allowChatRemoteBrowserHost,
  allowRemoteBrowserHost,
  closeChatRemoteBrowserSession,
  closeRemoteBrowserSession,
  listChatRemoteBrowserSessions,
  listRemoteBrowserSessions,
  markChatRemoteBrowserArea,
  markRemoteBrowserArea,
  openChatRemoteBrowserSession,
  openRemoteBrowserSession,
  pickChatRemoteBrowserElement,
  pickRemoteBrowserElement,
  resizeChatRemoteBrowser,
  resizeRemoteBrowser,
  sendChatRemoteBrowserInput,
  sendRemoteBrowserInput,
  startChatRemoteBrowserRecording,
  startRemoteBrowserRecording,
  stopChatRemoteBrowserRecording,
  stopRemoteBrowserRecording,
  type ChatContext,
} from './generated'
import type { RemoteBrowserApi, RemoteBrowserRecordingStopped } from '../utils/remoteBrowserTypes'

const chat = (context: ChatContext) => ({ context: JSON.stringify(context) })

/**
 * The browser beside a chat, through the backend's `remote-browser` routes: a project's, or, with
 * no project (`''`), the chat's own (its group's or the Overseer chat's), never a project of it.
 */
export const REMOTE_BROWSER_ROUTES: RemoteBrowserApi = {
  list: async (projectId, context) =>
    (projectId
      ? await listRemoteBrowserSessions({
          path: { projectId },
          query: chat(context),
          throwOnError: true,
        })
      : await listChatRemoteBrowserSessions({ query: chat(context), throwOnError: true })
    ).data,
  open: async (projectId, context, body) =>
    (projectId
      ? await openRemoteBrowserSession({
          path: { projectId },
          query: chat(context),
          body,
          throwOnError: true,
        })
      : await openChatRemoteBrowserSession({ query: chat(context), body, throwOnError: true })
    ).data,
  close: async (projectId, context, sessionId) => {
    if (projectId)
      await closeRemoteBrowserSession({
        path: { projectId, sessionId },
        query: chat(context),
        throwOnError: true,
      })
    else
      await closeChatRemoteBrowserSession({
        path: { sessionId },
        query: chat(context),
        throwOnError: true,
      })
  },
  input: async (projectId, context, sessionId, input) =>
    (projectId
      ? await sendRemoteBrowserInput({
          path: { projectId, sessionId },
          query: chat(context),
          body: input,
          throwOnError: true,
        })
      : await sendChatRemoteBrowserInput({
          path: { sessionId },
          query: chat(context),
          body: input,
          throwOnError: true,
        })
    ).data,
  resize: async (projectId, context, sessionId, viewport) =>
    (projectId
      ? await resizeRemoteBrowser({
          path: { projectId, sessionId },
          query: chat(context),
          body: viewport,
          throwOnError: true,
        })
      : await resizeChatRemoteBrowser({
          path: { sessionId },
          query: chat(context),
          body: viewport,
          throwOnError: true,
        })
    ).data,
  pick: async (projectId, context, sessionId, point) =>
    (projectId
      ? await pickRemoteBrowserElement({
          path: { projectId, sessionId },
          query: chat(context),
          body: point,
          throwOnError: true,
        })
      : await pickChatRemoteBrowserElement({
          path: { sessionId },
          query: chat(context),
          body: point,
          throwOnError: true,
        })
    ).data,
  mark: async (projectId, context, sessionId, box) =>
    (projectId
      ? await markRemoteBrowserArea({
          path: { projectId, sessionId },
          query: chat(context),
          body: box,
          throwOnError: true,
        })
      : await markChatRemoteBrowserArea({
          path: { sessionId },
          query: chat(context),
          body: box,
          throwOnError: true,
        })
    ).data,
  allowHost: async (projectId, context, body) =>
    (projectId
      ? await allowRemoteBrowserHost({
          path: { projectId },
          query: chat(context),
          body,
          throwOnError: true,
        })
      : await allowChatRemoteBrowserHost({ query: chat(context), body, throwOnError: true })
    ).data.hosts,
  startRecording: async (projectId, context, sessionId, body) =>
    (projectId
      ? await startRemoteBrowserRecording({
          path: { projectId, sessionId },
          query: chat(context),
          body,
          throwOnError: true,
        })
      : await startChatRemoteBrowserRecording({
          path: { sessionId },
          query: chat(context),
          body,
          throwOnError: true,
        })
    ).data,
  stopRecording: async (projectId, context, sessionId) =>
    (projectId
      ? await stopRemoteBrowserRecording({
          path: { projectId, sessionId },
          query: chat(context),
          throwOnError: true,
        })
      : await stopChatRemoteBrowserRecording({
          path: { sessionId },
          query: chat(context),
          throwOnError: true,
        })
    ).data as RemoteBrowserRecordingStopped,
}
