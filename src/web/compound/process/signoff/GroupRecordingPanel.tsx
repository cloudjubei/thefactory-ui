import { useEffect, useRef, useState, type ReactNode } from 'react'

import { GROUP_SIGN_OFF_TEXT, type GroupSignOffRecordingView } from '../../../../headless'
import type { ChatAttachmentFile } from '../../../../headless/api'
import { IconChevronRight } from '../../../icons'
import Alert from '../../../primitives/Alert'
import { Button } from '../../../primitives/Button'
import { Input } from '../../../primitives/Input'
import ToneBadge from '../../chips/ToneBadge'

/** What the area can do. Absent, an editable recording still shows its fields. */
export type GroupRecordingControls = {
  saving: boolean
  uploading: boolean
  error?: string | null
  onSaveLink: (url: string) => Promise<boolean>
  onUpload: (file: ChatAttachmentFile) => Promise<boolean>
}

/**
 * The script starts open when there is no primary link, and collapses on its
 * own once a save puts one there. Opening it again stays open.
 */
function useScriptOpen(primary: string | undefined): [boolean, (open: boolean) => void] {
  const [open, setOpen] = useState(!primary)
  const hadPrimary = useRef(Boolean(primary))
  useEffect(() => {
    const hasPrimary = Boolean(primary)
    if (!hadPrimary.current && hasPrimary) setOpen(false)
    hadPrimary.current = hasPrimary
  }, [primary])
  return [open, setOpen]
}

function useRecordingLink(primary: string | undefined): [string, (url: string) => void] {
  const [url, setUrl] = useState(primary ?? '')
  useEffect(() => {
    if (primary) setUrl(primary)
  }, [primary])
  return [url, setUrl]
}

function Script({ recording }: { recording: GroupSignOffRecordingView }) {
  const [open, setOpen] = useScriptOpen(recording.primary)
  if (recording.script.length === 0) return null
  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex w-fit items-center gap-1.5 text-[12.5px] font-medium text-(--text-primary) hover:underline"
      >
        <IconChevronRight
          className={`size-3 shrink-0 text-(--text-muted) transition-transform ${open ? 'rotate-90' : ''}`}
        />
        {GROUP_SIGN_OFF_TEXT.recordingScript}
      </button>
      {open ? (
        <div className="flex flex-col gap-3 pl-4">
          {recording.script.map((leg) => (
            <div key={leg.projectId} className="flex flex-col gap-1.5">
              <span className="text-[11.5px] font-semibold uppercase tracking-wider text-(--text-muted)">
                {leg.name}
              </span>
              <ol className="m-0 flex list-decimal flex-col gap-2 pl-4">
                {leg.items.map((item) => (
                  <li key={item.id} className="text-[12.5px] text-(--text-primary)">
                    <span className="font-medium">{item.title}</span>
                    {item.open ? (
                      <span className="mt-0.5 block text-(--text-secondary)">{item.open}</span>
                    ) : null}
                    {item.steps.length > 0 ? (
                      <ol className="m-0 mt-1 list-decimal pl-4 text-(--text-secondary)">
                        {item.steps.map((step) => (
                          <li key={step}>{step}</li>
                        ))}
                      </ol>
                    ) : null}
                    {item.mustShow.length > 0 ? (
                      <span className="mt-0.5 block text-(--text-muted)">
                        {item.mustShow.join(' · ')}
                      </span>
                    ) : null}
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  )
}

function Videos({ recording }: { recording: GroupSignOffRecordingView }) {
  if (recording.videos.length === 0) return null
  return (
    <ul className="m-0 flex list-none flex-col gap-1 p-0">
      {recording.videos.map((video) => (
        <li key={video.id} className="text-[12.5px] text-(--text-secondary)">
          {video.name} · {GROUP_SIGN_OFF_TEXT.reportAttachment}
        </li>
      ))}
    </ul>
  )
}

function Extras({ recording }: { recording: GroupSignOffRecordingView }) {
  if (recording.extras.length === 0) return null
  return (
    <ul className="m-0 flex list-none flex-col gap-1 p-0">
      {recording.extras.map((extra) => (
        <li key={extra.id}>
          <a
            href={extra.url}
            target="_blank"
            rel="noreferrer noopener"
            className="text-[12.5px] font-medium text-(--accent-primary) hover:underline"
          >
            {extra.label ?? extra.url}
          </a>
        </li>
      ))}
    </ul>
  )
}

function Fields({
  recording,
  controls,
}: {
  recording: GroupSignOffRecordingView
  controls?: GroupRecordingControls
}) {
  const [url, setUrl] = useRecordingLink(recording.primary)
  const fileInput = useRef<HTMLInputElement>(null)
  const busy = controls?.saving === true || controls?.uploading === true
  const save = () => {
    if (!controls || url.trim() === '') return
    void controls.onSaveLink(url)
  }
  return (
    <div className="flex flex-col gap-2">
      <label className="flex flex-col gap-1">
        <span className="text-[11.5px] font-medium text-(--text-secondary)">
          {GROUP_SIGN_OFF_TEXT.recordingLinkLabel}
        </span>
        <Input
          size="sm"
          value={url}
          disabled={busy}
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          inputMode="url"
          aria-label={GROUP_SIGN_OFF_TEXT.recordingLinkLabel}
          onChange={(event) => setUrl(event.target.value)}
        />
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          variant="primary"
          loading={controls?.saving === true}
          disabled={busy || !controls || url.trim() === ''}
          onClick={save}
        >
          {GROUP_SIGN_OFF_TEXT.saveLink}
        </Button>
        <Button
          size="sm"
          variant="secondary"
          loading={controls?.uploading === true}
          disabled={busy || !controls}
          onClick={() => fileInput.current?.click()}
        >
          {GROUP_SIGN_OFF_TEXT.uploadVideo}
        </Button>
        <input
          ref={fileInput}
          type="file"
          accept="video/*"
          hidden
          aria-hidden
          tabIndex={-1}
          onChange={(event) => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (file && controls) {
              void controls.onUpload({ name: file.name, size: file.size, blob: file })
            }
          }}
        />
      </div>
    </div>
  )
}

function ReadOnlyLink({ url }: { url: string }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer noopener"
      className="w-fit text-[13px] font-medium text-(--accent-primary) hover:underline"
    >
      {url}
    </a>
  )
}

/**
 * The ticket's one recording. The script is its own disclosure; the link and
 * the upload stay visible when it collapses. An upload is a report attachment.
 */
export default function GroupRecordingPanel({
  recording,
  controls,
}: {
  recording: GroupSignOffRecordingView
  controls?: GroupRecordingControls
}): ReactNode {
  const pill = recording.needsLoomForSlack
    ? GROUP_SIGN_OFF_TEXT.recordingNeeded
    : recording.primary
      ? GROUP_SIGN_OFF_TEXT.recordingSaved
      : undefined
  return (
    <section
      aria-label={GROUP_SIGN_OFF_TEXT.recording}
      className="flex min-w-0 flex-col gap-2.5 rounded-xl border border-(--border-subtle) bg-(--surface-raised) px-4 py-3.5 sm:px-5"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[10.5px] font-semibold uppercase tracking-wider text-(--text-muted)">
          {GROUP_SIGN_OFF_TEXT.wholeTicket}
        </span>
        <span className="text-[15px] font-semibold text-(--text-primary)">
          {GROUP_SIGN_OFF_TEXT.recording}
        </span>
        {pill ? (
          <ToneBadge tone={recording.needsLoomForSlack ? 'review' : 'done'}>{pill}</ToneBadge>
        ) : null}
      </div>
      {recording.reportOnly ? (
        <span className="text-[12.5px] text-(--text-secondary)">
          {GROUP_SIGN_OFF_TEXT.recordingReportOnly}
        </span>
      ) : (
        <span className="text-[12.5px] text-(--text-secondary)">
          {GROUP_SIGN_OFF_TEXT.recordingHint}
        </span>
      )}
      {recording.needsLoomForSlack ? (
        <span className="text-[12.5px] font-medium text-(--text-primary)">
          {GROUP_SIGN_OFF_TEXT.addLoomForSlack}
        </span>
      ) : null}
      <Script recording={recording} />
      {recording.editable ? (
        <Fields recording={recording} {...(controls ? { controls } : {})} />
      ) : recording.primary ? (
        <ReadOnlyLink url={recording.primary} />
      ) : null}
      <Extras recording={recording} />
      <Videos recording={recording} />
      {controls?.error ? <Alert variant="error">{controls.error}</Alert> : null}
    </section>
  )
}
