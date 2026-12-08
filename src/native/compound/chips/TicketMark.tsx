import type { TicketProvider } from '../../../headless'
import { IconAzureDevOps, IconJira } from '../../icons'

export type TicketMarkProps = {
  provider: TicketProvider
  size?: number
  color?: string
}

/** Native peer of web's `TicketMark`: the mark of the ticket system a ticket is in. */
export default function TicketMark({ provider, size, color }: TicketMarkProps) {
  const props = { ...(size !== undefined ? { size } : {}), ...(color ? { color } : {}) }
  return provider === 'azure-devops' ? <IconAzureDevOps {...props} /> : <IconJira {...props} />
}
