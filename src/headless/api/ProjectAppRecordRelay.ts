import { PROJECT_APP_RECORD_STREAMS } from 'thefactory-tools/constants'
import type { ProjectAppRecordStream, RecordingLineStreamName } from 'thefactory-tools/types'
import {
  buildProjectAppRecordStartMessage,
  buildProjectAppRecordStopMessage,
  projectAppRecordEntriesOf,
} from 'thefactory-tools/utils'
import type { RecorderSink, RecorderSource } from '../utils/recorderTypes'

/** A project's App page shown in Overseer, as the relay tells it the clip runs. */
export interface ProjectAppRecordFrame {
  post(message: unknown): void
}

function tell(frame: ProjectAppRecordFrame, message: unknown): void {
  try {
    frame.post(message)
  } catch {
    return
  }
}

/**
 * Brings what a project's App pages see into a recording of Overseer: while a clip runs, every
 * App page shown is told when it began (`overseer:record.start`), and each batch it sends back
 * (`overseer:record.entries`) is checked, redacted again and kept in the recording's console,
 * network and errors streams on the clip's clock. A page shown during the clip is told at once;
 * every page is told when it stops.
 */
export class ProjectAppRecordRelay {
  private readonly _frames = new Set<ProjectAppRecordFrame>()
  private readonly _sinks = new Map<ProjectAppRecordStream, RecorderSink>()
  private _origin: number | null = null

  /** An App page now shown; the function it returns forgets it. */
  attach(frame: ProjectAppRecordFrame): () => void {
    this._frames.add(frame)
    if (this._origin !== null) tell(frame, buildProjectAppRecordStartMessage(this._origin))
    return () => {
      this._frames.delete(frame)
    }
  }

  /** A page's `record.entries` payload; false when no clip runs or it is not a batch of entries. */
  receive(payload: unknown): boolean {
    if (this._origin === null) return false
    let batch
    try {
      batch = projectAppRecordEntriesOf(payload)
    } catch {
      return false
    }
    const sink = this._sinks.get(batch.stream)
    if (!sink || batch.entries.length === 0) return false
    const origin = this._origin
    for (const { t, ...entry } of batch.entries) sink.push(batch.stream, origin + t, entry as never)
    return true
  }

  /** The recorder's sources for the streams App pages forward. */
  sources(): RecorderSource[] {
    return PROJECT_APP_RECORD_STREAMS.map((stream) => ({
      stream: stream as RecordingLineStreamName,
      start: (sink: RecorderSink) => this._start(stream, sink),
    }))
  }

  private _start(stream: ProjectAppRecordStream, sink: RecorderSink): () => void {
    this._sinks.set(stream, sink)
    if (this._origin === null) {
      this._origin = sink.now()
      const start = buildProjectAppRecordStartMessage(this._origin)
      for (const frame of [...this._frames]) tell(frame, start)
    }
    return () => {
      if (this._sinks.get(stream) !== sink) return
      this._sinks.delete(stream)
      if (this._sinks.size > 0) return
      this._origin = null
      const stop = buildProjectAppRecordStopMessage()
      for (const frame of [...this._frames]) tell(frame, stop)
    }
  }
}

/** The app's one relay: what project App pages shown in Overseer add to a recording of it. */
export const projectAppRecordRelay = new ProjectAppRecordRelay()
