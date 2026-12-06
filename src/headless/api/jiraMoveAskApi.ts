import { client } from './generated/client.gen'
import type { TicketMoveStatus } from '../utils/ticketStatusMoveTypes'

/**
 * Where a Jira status move's ask leads, as the host read it beside the ask;
 * `undefined` when the read said nothing. Written by hand until the SDK is
 * generated from this route.
 */
export async function readJiraMoveAsk(actionId: string): Promise<TicketMoveStatus | undefined> {
  const { data } = await client.get({
    url: `/api/v1/cli-runs/actions/${encodeURIComponent(actionId)}/jira-move`,
    throwOnError: true,
  })
  const to = (data as { to?: Partial<TicketMoveStatus> } | undefined)?.to
  if (typeof to?.status !== 'string') return undefined
  return {
    status: to.status,
    ...(typeof to.statusCategory === 'string' ? { statusCategory: to.statusCategory } : {}),
  }
}
