import type { TicketProvider } from '../../../headless'
import { IconAzureDevOps, IconJira } from '../../icons'

export type TicketMarkProps = {
  provider: TicketProvider
  className?: string
}

/** The mark of the ticket system a ticket is in: Jira's or Azure DevOps's. */
export default function TicketMark({ provider, className }: TicketMarkProps) {
  return provider === 'azure-devops' ? (
    <IconAzureDevOps {...(className ? { className } : {})} />
  ) : (
    <IconJira {...(className ? { className } : {})} />
  )
}
