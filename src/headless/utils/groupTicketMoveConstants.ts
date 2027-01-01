/** Every word of the Ticket section under a finished group run's pull requests. */
export const GROUP_TICKET_MOVE_COPY = {
  heading: 'Ticket',
  moved: 'Moved',
  notMoved: 'Not moved',
  retry: 'Retry',
  moving: 'Moving…',
  movedTo: (ticket: string, status: string): string => `${ticket} to ${status}`,
  stillIn: (ticket: string, status: string): string => `${ticket} is still ${status}`,
  notMovedTo: (ticket: string, status: string): string => `${ticket} was not moved to ${status}`,
  retryFailed: 'Retry failed.',
} as const
