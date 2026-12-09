import type { ChatRecordingRef } from 'thefactory-tools/types'
import type {
  ChatContext,
  GetChatAttachmentDigestResponse,
  GetChatVideoTimelineResponse,
  UploadAnyChatAttachmentResponse,
} from '../headless/api/generated'
import type { ChatRecordingBody, KeptChatRecording } from '../headless/utils/recorderTypes'
import {
  FAKE_CHAT_ATTACHMENT_DIR_PREFIX,
  FAKE_CHAT_ATTACHMENT_REFUSED,
  FAKE_CHAT_ATTACHMENTS_DIR,
  FAKE_CHAT_RECORDING_NAME_PREFIX,
  FAKE_RECORDING_BUNDLE_SUFFIX,
} from './fakeBackendConstants'
import type { FakeRouteRequest } from './fakeBackendTypes'
import {
  fakeChatKeyOf,
  fakeKeptName,
  fakeRecordingManifestErrors,
  fakeRecordingStreamsOf,
} from './fakeChatAttachmentUtils'

type Refuse = FakeRouteRequest['refuse']

type KeptFile = { chatKey: string; size: number }

/**
 * The files and recordings the fake's chats keep: an upload is kept under its
 * chat's own folder, a recording beside the clip that chat kept, and each kept
 * video reads as digested with an empty timeline. One per route table, so each
 * fake server starts with none.
 */
export class FakeChatAttachments {
  private readonly _dirs = new Map<string, string>()
  private readonly _files = new Map<string, KeptFile>()
  private readonly _recorded = new Set<string>()
  private _count = 0

  /** Keep an uploaded file in the chat's folder: its path, as `POST /chat-attachments` answers. */
  keepFile(
    context: ChatContext,
    name: string,
    bytes: Uint8Array | undefined,
    refuse: Refuse,
  ): UploadAnyChatAttachmentResponse {
    const safe = fakeKeptName(name)
    if (!safe) return refuse(400, FAKE_CHAT_ATTACHMENT_REFUSED.noName)
    if (!bytes?.length) return refuse(400, FAKE_CHAT_ATTACHMENT_REFUSED.noFile)
    const chatKey = fakeChatKeyOf(context)
    const path = `${this._dirOf(chatKey)}/${this._next()}-${safe}`
    this._files.set(path, { chatKey, size: bytes.length })
    return { path }
  }

  /** Keep a recording's bundle beside its clip, or in the chat's folder with none: `POST /chat-recordings`. */
  keepRecording(context: ChatContext, body: ChatRecordingBody, refuse: Refuse): KeptChatRecording {
    const chatKey = fakeChatKeyOf(context)
    const clip = body?.clip ?? null
    if (clip !== null && this._files.get(clip)?.chatKey !== chatKey) {
      return refuse(400, FAKE_CHAT_ATTACHMENT_REFUSED.clip(clip))
    }
    const errors = fakeRecordingManifestErrors(body?.manifest)
    if (errors.length) return refuse(400, errors.join('; '))
    if (clip !== null && this._recorded.has(clip)) {
      return refuse(409, FAKE_CHAT_ATTACHMENT_REFUSED.kept(clip))
    }
    if (clip !== null) this._recorded.add(clip)
    const bundle =
      clip === null
        ? `${this._dirOf(chatKey)}/${FAKE_CHAT_RECORDING_NAME_PREFIX}${this._next()}${FAKE_RECORDING_BUNDLE_SUFFIX}`
        : `${clip}${FAKE_RECORDING_BUNDLE_SUFFIX}`
    const { streams, ticked, source } = body.manifest
    const ref = {
      clip,
      bundle,
      streams: fakeRecordingStreamsOf(streams),
      ticked,
      source,
    } as ChatRecordingRef
    return { bundle, ref }
  }

  /** How a kept video stands: digested, with its size. */
  digest(context: ChatContext, path: string, refuse: Refuse): GetChatAttachmentDigestResponse {
    const file = this._keptIn(context, path, refuse)
    return { stage: 'ready', sizeBytes: file.size }
  }

  /** A kept video's timeline: done, with nothing in it. */
  timeline(context: ChatContext, path: string, refuse: Refuse): GetChatVideoTimelineResponse {
    this._keptIn(context, path, refuse)
    return { state: 'done', onEveryScreen: [], entries: [] }
  }

  private _keptIn(context: ChatContext, path: string, refuse: Refuse): KeptFile {
    const file = this._files.get(path)
    return file && file.chatKey === fakeChatKeyOf(context)
      ? file
      : refuse(404, FAKE_CHAT_ATTACHMENT_REFUSED.notAChatVideo)
  }

  private _dirOf(chatKey: string): string {
    const known = this._dirs.get(chatKey)
    if (known) return known
    const dir = `${FAKE_CHAT_ATTACHMENTS_DIR}/${FAKE_CHAT_ATTACHMENT_DIR_PREFIX}${this._dirs.size + 1}`
    this._dirs.set(chatKey, dir)
    return dir
  }

  private _next(): number {
    this._count += 1
    return this._count
  }
}
