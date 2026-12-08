import {
  DEFAULT_TICKET_PROVIDER,
  openTicketLabel,
  ticketProviderOfUrl,
  useTicketPreview,
  type TicketCardLayout,
  type TicketLink,
} from '../../../headless'
import Tooltip from '../../primitives/Tooltip'
import { TicketPreviewPanel } from './TicketCard'
import TicketMark from './TicketMark'

export type TicketLinkChipProps = {
  link: TicketLink
  /** How the preview card is laid out. */
  layout?: TicketCardLayout
}

function TicketLinkPreview({ link, layout }: TicketLinkChipProps) {
  const state = useTicketPreview(link.key, true)
  return (
    <TicketPreviewPanel
      ticketKey={link.key}
      url={link.url}
      provider={ticketProviderOfUrl(link.url) ?? DEFAULT_TICKET_PROVIDER}
      state={state}
      {...(layout ? { layout } : {})}
    />
  )
}

/**
 * A link to a ticket on the chat's ticket site, as a chip: its system's mark
 * and the key, opening the ticket in a new tab. Resting on it shows the ticket's
 * preview, read the first time it opens and kept for the session; a ticket
 * that could not be read says so and the chip still opens it.
 */
export default function TicketLinkChip({ link, layout }: TicketLinkChipProps) {
  const provider = ticketProviderOfUrl(link.url) ?? DEFAULT_TICKET_PROVIDER
  return (
    <Tooltip
      placement="top"
      allowedPlacements={['top', 'bottom']}
      zIndex={2000}
      disableClickToggle
      content={<TicketLinkPreview link={link} {...(layout ? { layout } : {})} />}
    >
      <a
        href={link.url}
        target="_blank"
        rel="noreferrer noopener"
        aria-label={`${link.key}. ${openTicketLabel(provider)}`}
        onClick={(e) => e.stopPropagation()}
        className="chip chip--ok min-w-0 max-w-full align-baseline no-underline"
      >
        <TicketMark provider={provider} className="h-3 w-3 shrink-0 text-(--color-blue-500)" />
        <span className="min-w-0 truncate">{link.key}</span>
      </a>
    </Tooltip>
  )
}
