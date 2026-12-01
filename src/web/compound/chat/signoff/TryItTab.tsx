import { useState } from 'react'

import {
  TRY_IT_FRAME_HEIGHT,
  TRY_IT_TEXT,
  useTryItUrl,
  type TryItPageView,
  type TryItView,
} from '../../../../headless'
import { Button } from '../../../primitives/Button'
import { FullScreenOverlay } from '../../../primitives/FullScreenOverlay'
import { IconMaximize } from '../../../icons'
import { TONE_TEXT } from './tones'

export type TryItTabProps = {
  projectId: string
  view: TryItView
}

/** Scripts only: no same-origin, forms, popups or top navigation, as the server's CSP says too. */
const SANDBOX = 'allow-scripts'

function PageFrame({ url, label, full }: { url: string; label: string; full?: boolean }) {
  return (
    <iframe
      src={url}
      title={TRY_IT_TEXT.frameTitle(label)}
      sandbox={SANDBOX}
      referrerPolicy="no-referrer"
      className={`w-full border-0 bg-white ${full ? 'h-full' : 'rounded-md border border-(--border-default)'}`}
      {...(full ? {} : { style: { height: TRY_IT_FRAME_HEIGHT } })}
    />
  )
}

function Unavailable({ loading, onRetry }: { loading: boolean; onRetry: () => void }) {
  return (
    <div
      className="flex flex-col items-center justify-center gap-2 rounded-md border border-(--border-default) bg-(--surface-muted) text-xs text-(--text-secondary)"
      style={{ height: TRY_IT_FRAME_HEIGHT }}
    >
      {loading ? (
        TRY_IT_TEXT.opening
      ) : (
        <>
          <span>{TRY_IT_TEXT.openFailed}</span>
          <Button variant="secondary" size="sm" onClick={onRetry}>
            {TRY_IT_TEXT.retry}
          </Button>
        </>
      )}
    </div>
  )
}

export type TryItFullScreenProps = {
  /** The page's link; the overlay is closed while there is none. */
  url: string | undefined
  label: string
  onClose: () => void
}

/** One page edge to edge, in the same scripts-only frame as inline. */
export function TryItFullScreen({ url, label, onClose }: TryItFullScreenProps) {
  return (
    <FullScreenOverlay isOpen={url !== undefined} onClose={onClose} title={label}>
      {url ? (
        <div className="h-full min-h-0 w-full">
          <PageFrame url={url} label={label} full />
        </div>
      ) : null}
    </FullScreenOverlay>
  )
}

/** One page: what it is, how the host's load went, and the page itself to use. */
function TryItPage({ projectId, page }: { projectId: string; page: TryItPageView }) {
  const { url, loading, retry } = useTryItUrl(projectId, page.id)
  const [full, setFull] = useState(false)
  return (
    <section
      aria-label={page.label}
      className="flex flex-col gap-2 rounded-md border border-(--border-subtle) bg-(--surface-raised) p-2.5"
    >
      <div className="flex items-start gap-2">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="min-w-0 truncate text-[12.5px] font-semibold text-(--text-primary)">
            {page.label}
          </span>
          {page.subject ? (
            <span className="text-[11.5px] text-(--text-secondary)">{page.subject}</span>
          ) : null}
          <span className={`text-[11.5px] ${TONE_TEXT[page.tone]}`}>{page.checkLine}</span>
        </div>
        <Button
          variant="secondary"
          size="icon"
          aria-label={TRY_IT_TEXT.fullScreen}
          title={TRY_IT_TEXT.fullScreen}
          disabled={!url}
          onClick={() => setFull(true)}
        >
          <IconMaximize className="w-4 h-4" />
        </Button>
      </div>
      {url ? (
        <PageFrame url={url} label={page.label} />
      ) : (
        <Unavailable loading={loading} onRetry={retry} />
      )}
      <TryItFullScreen
        url={full ? url : undefined}
        label={page.label}
        onClose={() => setFull(false)}
      />
    </section>
  )
}

/**
 * The pages a run built from the project's real pieces, for the person to try
 * at sign-off: one at a time, picked from a list when there are several, each
 * in a frame that may only run scripts.
 */
export default function TryItTab({ projectId, view }: TryItTabProps) {
  const [picked, setPicked] = useState<string | undefined>()
  const page = view.pages.find((one) => one.id === picked) ?? view.pages[0]
  if (!page) return null
  return (
    <div className="flex flex-col gap-2">
      <span className="text-[11.5px] text-(--text-secondary)">{TRY_IT_TEXT.hint}</span>
      {view.pages.length > 1 ? (
        <div role="list" aria-label={TRY_IT_TEXT.pages} className="flex flex-wrap gap-1.5">
          {view.pages.map((one) => (
            <button
              key={one.id}
              type="button"
              role="listitem"
              aria-current={one.id === page.id ? 'true' : undefined}
              onClick={() => setPicked(one.id)}
              className={`flex max-w-full items-center gap-1.5 rounded-md border px-2 py-1 text-[12px] ${
                one.id === page.id
                  ? 'border-(--accent-primary) bg-(--surface-raised) text-(--text-primary)'
                  : 'border-(--border-subtle) text-(--text-secondary) hover:bg-(--surface-hover)'
              }`}
            >
              <span className="min-w-0 truncate">{one.label}</span>
              <span aria-hidden className={TONE_TEXT[one.tone]}>
                ●
              </span>
            </button>
          ))}
        </div>
      ) : null}
      <TryItPage key={page.id} projectId={projectId} page={page} />
    </div>
  )
}
