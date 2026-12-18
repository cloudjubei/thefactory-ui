import { REMOTE_BROWSER_TEXT, type RemoteBrowserLocalAddress } from '../../../headless'
import { Button } from '../../primitives/Button'

export type RemoteBrowserLocalAddressBarProps = {
  asked: RemoteBrowserLocalAddress
  /** Left out where nothing can be allowed: only Cancel. */
  onAllow?: () => void
  onCancel: () => void
  /** A phone: the buttons go under the line. */
  compact?: boolean
}

/**
 * Under the address, before a local address opens: one line in the info colour saying it is local
 * and opens freely once allowed, "Allow this local address" and Cancel. The chat stays usable.
 */
export default function RemoteBrowserLocalAddressBar({
  asked,
  onAllow,
  onCancel,
  compact = false,
}: RemoteBrowserLocalAddressBarProps) {
  return (
    <div
      role="alert"
      className={`flex shrink-0 gap-2 border-b border-(--border-subtle) bg-(--accent-soft-bg) px-3 py-2 ${
        compact ? 'flex-col items-start' : 'items-center'
      }`}
    >
      <span className="min-w-0 flex-1 text-[13px] text-(--accent-soft-fg)">
        {REMOTE_BROWSER_TEXT.localAddress(asked.host)}
      </span>
      <span className="flex shrink-0 gap-2">
        {onAllow ? (
          <Button size="sm" variant="secondary" onClick={onAllow}>
            {REMOTE_BROWSER_TEXT.allowLocalAddress}
          </Button>
        ) : null}
        <Button size="sm" variant="secondary" onClick={onCancel}>
          {REMOTE_BROWSER_TEXT.cancel}
        </Button>
      </span>
    </div>
  )
}
