import { FAKE_RECORDING_STREAM_NAMES } from './fakeBackendConstants'

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

/** One key per chat, whatever the order its context's fields came in. Pure. */
export function fakeChatKeyOf(context: object): string {
  return JSON.stringify(Object.entries(context).sort(([a], [b]) => a.localeCompare(b)))
}

/** A file's name as a kept path may hold it: no separators, spaces, query marks or leading dots. Pure. */
export function fakeKeptName(name: string): string {
  return name
    .trim()
    .replace(/[/\\\s:?#%\u0000-\u001f]+/g, '-')
    .replace(/^[-.]+/, '')
}

/** What is wrong with a recording's manifest, as far as the fake checks it; none for one the recorder makes. Pure. */
export function fakeRecordingManifestErrors(manifest: unknown): string[] {
  if (!isRecord(manifest)) return ['RecordingManifest must be an object']
  const errors: string[] = []
  if (manifest.v !== 1) errors.push('RecordingManifest.v must be 1')
  if (!isRecord(manifest.source)) errors.push('RecordingManifest.source must be an object')
  if (!isRecord(manifest.client)) errors.push('RecordingManifest.client must be an object')
  if (!isRecord(manifest.streams)) errors.push('RecordingManifest.streams must be an object')
  else {
    for (const name of Object.keys(manifest.streams)) {
      if (!FAKE_RECORDING_STREAM_NAMES.includes(name))
        errors.push(`RecordingManifest.streams.${name} is no stream`)
    }
  }
  const ticked = manifest.ticked
  if (
    !Array.isArray(ticked) ||
    !ticked.every((name) => FAKE_RECORDING_STREAM_NAMES.includes(name as string))
  )
    errors.push('RecordingManifest.ticked must be a list of streams')
  return errors
}

/** The streams a manifest holds, in the recorder's order. Pure. */
export function fakeRecordingStreamsOf(streams: object): string[] {
  return FAKE_RECORDING_STREAM_NAMES.filter((name) => name in streams)
}
