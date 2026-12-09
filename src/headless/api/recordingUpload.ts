import type { ChatRecordingRef } from 'thefactory-tools/types'
import { redactRecording } from 'thefactory-tools/utils'
import { errorStatus, extractErrorMessage } from './errorMessage'
import { client } from './generated/client.gen'
import type { ChatContext } from './generated'
import { recordingTaps, type RecordingTaps } from './RecordingTaps'
import {
  CHAT_RECORDINGS_PATH,
  RECORDER_CLIP_NAME,
  RECORDING_UPLOAD_FAILED,
} from '../utils/recorderConstants'
import type {
  ChatRecordingBody,
  KeptChatRecording,
  RecordingUploadInput,
} from '../utils/recorderTypes'
import { chatRecordingsUrlOf, recordingManifestOf } from '../utils/recorderUtils'

/** A recording the server refused or never got. `status` is absent when it never answered. */
export class RecordingUploadError extends Error {
  readonly status: number | undefined

  constructor(message: string, status?: number) {
    super(message)
    this.name = 'RecordingUploadError'
    this.status = status
  }
}

/** Keep a recording's bundle in a chat, beside its uploaded clip: `POST /chat-recordings`. */
export async function postChatRecording(
  context: ChatContext,
  body: ChatRecordingBody,
): Promise<KeptChatRecording> {
  try {
    const { data } = await client.instance.post<KeptChatRecording>(
      chatRecordingsUrlOf(context),
      body,
      { baseURL: client.getConfig().baseURL ?? '', timeout: 0 },
    )
    return data
  } catch (err) {
    throw new RecordingUploadError(
      extractErrorMessage(err, RECORDING_UPLOAD_FAILED),
      errorStatus(err),
    )
  }
}

/**
 * Send a finished recording into a chat: the clip through the chat's attachment
 * upload (unless an earlier try kept it already), then its bundle beside it.
 * Neither send is itself recorded by a recorder still running. Resolves to the
 * ref a message carries.
 */
export async function uploadRecording(
  {
    context,
    recording,
    description,
    uploadClip,
    postBundle,
    clipPath: keptClip,
    onClipKept,
  }: RecordingUploadInput,
  taps: RecordingTaps = recordingTaps,
): Promise<ChatRecordingRef> {
  const releases = [taps.mute(CHAT_RECORDINGS_PATH)]
  try {
    let clipPath: string | null = keptClip ?? null
    if (recording.clip && !clipPath) {
      const name = RECORDER_CLIP_NAME(recording.startedAt)
      releases.push(taps.mute(`chat-attachments?name=${encodeURIComponent(name)}`))
      clipPath = await uploadClip(context, {
        name,
        size: recording.clip.blob.size,
        blob: recording.clip.blob,
      })
      onClipKept?.(clipPath)
    }
    const kept = await postBundle(context, {
      clip: clipPath,
      manifest: recordingManifestOf(recording, description, clipPath),
      streams: redactRecording(recording.streams),
    })
    return kept.ref
  } finally {
    releases.forEach((release) => release())
  }
}
