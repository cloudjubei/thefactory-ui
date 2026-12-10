/** The ticket update card's words. */
export const TICKET_UPDATE_COPY = {
  title: 'Ticket update',
  post: 'Post the ticket update',
  posting: 'Posting…',
  to: (where: string) => `To ${where}`,
  channel: (name: string) => `#${name}`,
  watchedChannel: 'the group’s channel',
  watchedThread: 'the group’s watched thread',
  nowhere: 'No channel to post to yet',
  openChannel: 'Open channel',
  openThread: 'Open thread',
  blocked: 'Before it can go:',
  confirmTitle: (where: string) => `Post to ${where}?`,
  confirmBody: 'It goes out as you, word for word, so colleagues can review the pull requests.',
  confirmBodyWith: (names: readonly string[]) =>
    `It goes out as you, word for word, with ${
      names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]
    } attached, so colleagues can review the pull requests.`,
  attached: 'Attached',
  attachHint:
    'To attach a screenshot or video filed on the sign-off, cite it in the words in backticks by its reference, like `&web/evidence/<id>`, or name its file, like `after.png`.',
  confirm: 'Post',
  cancel: 'Not yet',
  posted: (where: string) => `Posted to ${where}.`,
  openPost: 'Open in Slack',
  postedBadge: 'Posted',
  failed: 'The update could not be posted.',
  readFailed: 'The ticket update could not be read.',
  draftedFrom: 'Drafted from',
  writtenFrom: (label: string) => `Started from the written ${label}.`,
  editLabel: 'Words to post',
  moved: (detail: string) => `${detail}.`,
  movedTo: (ticketKey: string, status: string) => `${ticketKey} is in ${status}`,
  moving: (ticketKey: string, status: string) => `Moving ${ticketKey} to ${status}…`,
  retryMove: 'Try again',
  retryingMove: 'Trying again…',
  moveFailed: 'The ticket could not be moved.',
} as const
