import { describe, expect, it } from 'vitest'
import {
  isTicketMoveKeyReadable,
  isTicketStatusMoveTool,
  readsTicketMoveAsk,
  ticketMoveArgsOf,
  ticketMoveCallArgs,
  ticketMoveTargetName,
  ticketStatusMoveProvider,
  ticketStatusMoveView,
} from './ticketStatusMove'
import { TICKET_STATUS_MOVE_OUTCOME, TICKET_STATUS_MOVE_TEXT } from './ticketStatusMoveConstants'

const URL = 'https://acme.atlassian.net/browse/ZNR-780'
const ARGS = { issueKey: 'ZNR-780', transition: 'Done' }
const RESULT = {
  key: 'ZNR-780',
  id: '10042',
  summary: 'Sign-in loops on expired sessions',
  url: URL,
  from: { status: 'In Review', statusCategory: 'indeterminate' },
  to: { status: 'Done', statusCategory: 'done' },
  transition: 'Finish',
}

describe('isTicketStatusMoveTool', () => {
  it.each([
    ['transitionJiraIssue', true],
    ['mcp__thefactory__transitionJiraIssue', true],
    ['TransitionJiraIssue', false],
    ['listJiraTransitions', false],
    ['transitionJiraIssueLater', false],
    ['transitionAzureWorkItem', true],
    ['mcp__thefactory__transitionAzureWorkItem', true],
    ['toString', false],
    [undefined, false],
  ])('%s → %s', (name, expected) => {
    expect(isTicketStatusMoveTool(name)).toBe(expected)
  })
})

describe('ticketStatusMoveProvider', () => {
  it.each([
    ['transitionJiraIssue', 'jira'],
    ['mcp__thefactory__transitionAzureWorkItem', 'azure-devops'],
    ['transitionAzureWorkItem', 'azure-devops'],
    ['getAzureWorkItem', undefined],
    [undefined, undefined],
  ])('%s → %s', (name, expected) => {
    expect(ticketStatusMoveProvider(name)).toBe(expected)
  })
})

describe('isTicketMoveKeyReadable', () => {
  const SITES = {
    jira: { baseUrl: 'https://acme.atlassian.net', projectKeys: [] },
    'azure-devops': {
      baseUrl: 'https://dev.azure.com/acme',
      projectKeys: [],
      provider: 'azure-devops' as const,
    },
  }

  it('reads nothing with no site, or one of another system', () => {
    expect(isTicketMoveKeyReadable('jira', 'ZNR-780', undefined)).toBe(false)
    expect(isTicketMoveKeyReadable('jira', 'ZNR-780', SITES['azure-devops'])).toBe(false)
    expect(isTicketMoveKeyReadable('azure-devops', '4241', SITES.jira)).toBe(false)
  })

  it.each([
    ['jira', 'ZNR-780', true],
    ['jira', '4241', false],
    ['jira', 'Unknown ticket', false],
    ['azure-devops', '4241', true],
    ['azure-devops', '0', false],
    ['azure-devops', 'ZNR-780', false],
    ['azure-devops', 'Unknown ticket', false],
  ] as const)('%s %s → %s', (provider, key, expected) => {
    expect(isTicketMoveKeyReadable(provider, key, SITES[provider])).toBe(expected)
  })
})

describe('readsTicketMoveAsk', () => {
  it('reads where only a Jira move leads, which may name a transition id', () => {
    expect(readsTicketMoveAsk('jira')).toBe(true)
    expect(readsTicketMoveAsk('azure-devops')).toBe(false)
  })
})

describe('a move’s arguments in one shape', () => {
  it('reads Jira’s issue key, transition and comment', () => {
    expect(
      ticketMoveArgsOf('jira', { issueKey: ' ZNR-1 ', transition: 'Done', comment: 'ok' }),
    ).toEqual({ key: 'ZNR-1', target: 'Done', comment: 'ok' })
  })

  it('reads Azure DevOps’s id, as a number or its text, and state', () => {
    expect(ticketMoveArgsOf('azure-devops', { id: 4241, state: 'Resolved' })).toEqual({
      key: '4241',
      target: 'Resolved',
    })
    expect(ticketMoveArgsOf('azure-devops', { id: '4241', state: ' Active ' })).toEqual({
      key: '4241',
      target: 'Active',
    })
  })

  it('reads none of the other system’s arguments', () => {
    expect(ticketMoveArgsOf('azure-devops', { issueKey: 'ZNR-1', transition: 'Done' })).toEqual({})
    expect(ticketMoveArgsOf(undefined, { id: 4241, state: 'Done' })).toEqual({})
    expect(ticketMoveArgsOf('azure-devops', { id: Number.NaN })).toEqual({})
    expect(ticketMoveArgsOf('jira', 'not args')).toEqual({})
  })

  it('writes them back as each tool takes them', () => {
    const move = { key: '4241', target: 'Resolved', comment: 'ok' }
    expect(ticketMoveCallArgs('azure-devops', move)).toEqual({
      id: '4241',
      state: 'Resolved',
      comment: 'ok',
    })
    expect(ticketMoveCallArgs('jira', move)).toEqual({
      issueKey: '4241',
      transition: 'Resolved',
      comment: 'ok',
    })
    expect(ticketMoveCallArgs('jira', {})).toEqual({})
    expect(ticketMoveArgsOf('azure-devops', ticketMoveCallArgs('azure-devops', move))).toEqual(move)
  })
})

describe('ticketStatusMoveView', () => {
  it('shows a finished move as the ticket and the statuses it moved between', () => {
    expect(ticketStatusMoveView({ args: ARGS, result: RESULT, resultType: 'success' })).toEqual({
      key: 'ZNR-780',
      provider: 'jira',
      url: URL,
      title: 'Sign-in loops on expired sessions',
      from: { label: 'In Review', tone: 'progress' },
      to: { label: 'Done', tone: 'done' },
      outcome: 'moved',
      note: TICKET_STATUS_MOVE_OUTCOME.moved,
      line: 'In Review → Done',
    })
  })

  it('names the ticket by the key Jira answered, over the one the agent wrote', () => {
    const view = ticketStatusMoveView({
      args: { issueKey: 'znr-780', transition: 'done' },
      result: RESULT,
      resultType: 'success',
    })
    expect(view.key).toBe('ZNR-780')
    expect(view.to).toEqual({ label: 'Done', tone: 'done' })
  })

  it('shows the comment that went with the move', () => {
    const view = ticketStatusMoveView({
      args: { ...ARGS, comment: '  Shipped in 4.2  ' },
      result: RESULT,
      resultType: 'success',
    })
    expect(view.comment).toBe('Shipped in 4.2')
  })

  it('shows where it went alone when Jira could not say where it was', () => {
    const { from: _from, summary: _summary, ...partial } = RESULT
    const view = ticketStatusMoveView({ args: ARGS, result: partial, resultType: 'success' })
    expect(view.from).toBeUndefined()
    expect(view.title).toBeUndefined()
    expect(view.to).toEqual({ label: 'Done', tone: 'done' })
    expect(view.line).toBe(`→ Done`)
  })

  it.each([
    ['the old answer', { ok: true }],
    ['no answer at all', undefined],
    ['an answer that is text', 'ok'],
    ['an answer that is a list', [RESULT]],
  ])('keeps an older row with %s: the key and the target the agent asked for', (_name, result) => {
    expect(ticketStatusMoveView({ args: ARGS, result, resultType: 'success' })).toEqual({
      key: 'ZNR-780',
      provider: 'jira',
      to: { label: 'Done', tone: 'unknown' },
      outcome: 'moved',
      note: TICKET_STATUS_MOVE_OUTCOME.moved,
      line: '→ Done',
    })
  })

  it.each([['success'], ['require_confirmation'], ['running']])(
    'never shows a transition id as the target (%s): it says so neutrally',
    (resultType) => {
      const view = ticketStatusMoveView({
        args: { issueKey: 'ZNR-780', transition: ' 31 ' },
        resultType,
      })
      expect(view.to).toEqual({ label: TICKET_STATUS_MOVE_TEXT.newStatus, tone: 'unknown' })
      expect(view.line).not.toMatch(/31/)
    },
  )

  it('shows the status an id-asked move leads to, as the host read it beside the ask', () => {
    const view = ticketStatusMoveView({
      args: { issueKey: 'ZNR-780', transition: '31' },
      resultType: 'require_confirmation',
      preview: { key: 'ZNR-780', summary: 'S', url: URL, status: 'To Do', statusCategory: 'new' },
      askedTo: { status: 'In Progress', statusCategory: 'indeterminate' },
    })
    expect(view).toMatchObject({
      from: { label: 'To Do', tone: 'todo' },
      to: { label: 'In Progress', tone: 'progress' },
      line: 'To Do → In Progress',
    })
  })

  it('shows the status a move by transition name leads to, over the name the agent gave', () => {
    const view = ticketStatusMoveView({
      args: { issueKey: 'ZNR-780', transition: 'Start Progress' },
      resultType: 'running',
      askedTo: { status: 'In Progress' },
    })
    expect(view.to).toEqual({ label: 'In Progress', tone: 'unknown' })
  })

  it('shows where a finished move went by Jira’s answer, whatever was read for its ask', () => {
    const view = ticketStatusMoveView({
      args: ARGS,
      result: RESULT,
      resultType: 'success',
      askedTo: { status: 'In Progress', statusCategory: 'indeterminate' },
    })
    expect(view.to).toEqual({ label: 'Done', tone: 'done' })
  })

  it('shows no statuses for a failed move, whatever was read for its ask', () => {
    const view = ticketStatusMoveView({
      args: ARGS,
      result: { error: 'Nope' },
      resultType: 'errored',
      askedTo: { status: 'In Progress' },
    })
    expect(view.to).toBeUndefined()
  })

  it('shows an ask as the key and the target, nothing having moved', () => {
    expect(ticketStatusMoveView({ args: ARGS, resultType: 'require_confirmation' })).toEqual({
      key: 'ZNR-780',
      provider: 'jira',
      to: { label: 'Done', tone: 'unknown' },
      outcome: 'asking',
      note: TICKET_STATUS_MOVE_OUTCOME.asking,
      line: '→ Done',
    })
  })

  it.each([[undefined], ['pending']])(
    'reads a call with result type %s as asking',
    (resultType) => {
      expect(
        ticketStatusMoveView({ args: ARGS, ...(resultType ? { resultType } : {}) }).outcome,
      ).toBe('asking')
    },
  )

  it('fills an ask in from the ticket’s preview once it is read: title, link and where it stands', () => {
    const view = ticketStatusMoveView({
      args: ARGS,
      resultType: 'require_confirmation',
      preview: {
        key: 'ZNR-780',
        summary: 'Sign-in loops on expired sessions',
        url: URL,
        status: 'In Review',
        statusCategory: 'indeterminate',
      },
    })
    expect(view).toMatchObject({
      url: URL,
      title: 'Sign-in loops on expired sessions',
      from: { label: 'In Review', tone: 'progress' },
      to: { label: 'Done', tone: 'unknown' },
      line: 'In Review → Done',
    })
  })

  it('links an ask to the ticket on the chat’s Jira site before any preview is read', () => {
    const view = ticketStatusMoveView({
      args: ARGS,
      resultType: 'require_confirmation',
      site: { baseUrl: 'https://acme.atlassian.net', projectKeys: [] },
    })
    expect(view.url).toBe(URL)
  })

  it('links nothing for a key that is not a key', () => {
    const view = ticketStatusMoveView({
      args: { issueKey: '../admin', transition: 'Done' },
      resultType: 'require_confirmation',
      site: { baseUrl: 'https://acme.atlassian.net', projectKeys: [] },
    })
    expect(view.url).toBeUndefined()
    expect(view.key).toBe('../admin')
  })

  it('shows a running move as moving', () => {
    const view = ticketStatusMoveView({ args: ARGS, resultType: 'running' })
    expect(view.outcome).toBe('moving')
    expect(view.note).toBe(TICKET_STATUS_MOVE_OUTCOME.moving)
    expect(view.to).toEqual({ label: 'Done', tone: 'unknown' })
  })

  it.each([
    ['an errored call', 'errored', 'Jira said no'],
    ['an errored call with a message', 'errored', { message: 'Jira said no' }],
    ['a refusal answered as a result', 'success', { error: 'Jira said no' }],
    ['a refusal while still shown as waiting', 'require_confirmation', { error: 'Jira said no' }],
  ])('shows %s as the error alone, no statuses', (_name, resultType, result) => {
    expect(
      ticketStatusMoveView({
        args: { ...ARGS, comment: 'Shipped' },
        result,
        resultType,
        preview: { key: 'ZNR-780', summary: 'Title', url: URL, status: 'In Review' },
      }),
    ).toEqual({
      key: 'ZNR-780',
      provider: 'jira',
      url: URL,
      title: 'Title',
      outcome: 'failed',
      note: TICKET_STATUS_MOVE_OUTCOME.failed,
      error: 'Jira said no',
    })
  })

  it('shows a failure with no words as not moved', () => {
    expect(ticketStatusMoveView({ args: ARGS, resultType: 'errored' })).toEqual({
      key: 'ZNR-780',
      provider: 'jira',
      outcome: 'failed',
      note: TICKET_STATUS_MOVE_OUTCOME.failed,
    })
  })

  it('never shows statuses from an answer that also carries an error', () => {
    const view = ticketStatusMoveView({
      args: ARGS,
      result: { ...RESULT, error: 'Transition refused' },
      resultType: 'success',
    })
    expect(view.from).toBeUndefined()
    expect(view.to).toBeUndefined()
    expect(view.line).toBeUndefined()
    expect(view.error).toBe('Transition refused')
  })

  it('shows a declined move with the reason given', () => {
    expect(
      ticketStatusMoveView({ args: ARGS, resultType: 'not_allowed', result: 'Not yet' }),
    ).toEqual({
      key: 'ZNR-780',
      provider: 'jira',
      outcome: 'declined',
      note: TICKET_STATUS_MOVE_OUTCOME.declined,
      error: 'Not yet',
    })
  })

  it('shows a cancelled move', () => {
    expect(ticketStatusMoveView({ args: ARGS, resultType: 'aborted' })).toEqual({
      key: 'ZNR-780',
      provider: 'jira',
      outcome: 'cancelled',
      note: TICKET_STATUS_MOVE_OUTCOME.cancelled,
    })
  })

  it.each([
    ['no arguments', undefined],
    ['arguments that are text', 'ZNR-780'],
    ['an empty key', { issueKey: ' ', transition: 'Done' }],
  ])('says the ticket is unknown for %s', (_name, args) => {
    expect(ticketStatusMoveView({ args, resultType: 'require_confirmation' }).key).toBe(
      TICKET_STATUS_MOVE_TEXT.unknownTicket,
    )
  })

  it('shows no target when the agent named none', () => {
    const view = ticketStatusMoveView({ args: { issueKey: 'ZNR-780' }, resultType: 'pending' })
    expect(view.to).toBeUndefined()
    expect(view.line).toBeUndefined()
  })

  it('drops a link Jira answered that is not a web page', () => {
    const view = ticketStatusMoveView({
      args: ARGS,
      result: { ...RESULT, url: 'javascript:alert(1)' },
      resultType: 'success',
    })
    expect(view.url).toBeUndefined()
  })
})

describe('ticketMoveTargetName', () => {
  it.each<[string | undefined, string | undefined]>([
    ['In Progress', 'In Progress'],
    ['  Start Progress ', 'Start Progress'],
    ['31', undefined],
    [' 7 ', undefined],
    ['', undefined],
    [undefined, undefined],
  ])('names %j as %j: a status or move by name, never an id', (transition, expected) => {
    expect(ticketMoveTargetName(transition)).toBe(expected)
  })
})

describe('ticketStatusMoveView of an Azure DevOps work item', () => {
  const ITEM = 'https://dev.azure.com/acme/Web/_workitems/edit/4241'
  const AZURE = { provider: 'azure-devops' as const }
  const SITE = {
    baseUrl: 'https://dev.azure.com/acme/Web',
    projectKeys: [],
    provider: AZURE.provider,
  }

  it('shows an ask as the work item and the state asked for, linked on the chat’s site', () => {
    expect(
      ticketStatusMoveView({
        ...AZURE,
        args: { id: 4241, state: 'Resolved' },
        resultType: 'require_confirmation',
        site: SITE,
      }),
    ).toEqual({
      key: '4241',
      provider: 'azure-devops',
      url: ITEM,
      to: { label: 'Resolved', tone: 'unknown' },
      line: '→ Resolved',
      outcome: 'asking',
      note: TICKET_STATUS_MOVE_OUTCOME.asking,
    })
  })

  it('names a state of digits as it is: Azure DevOps has no transition ids', () => {
    const view = ticketStatusMoveView({
      ...AZURE,
      args: { id: '4241', state: '2' },
      resultType: 'require_confirmation',
    })
    expect(view.to?.label).toBe('2')
  })

  it('fills an ask in from the work item’s preview: title and where it stands', () => {
    const view = ticketStatusMoveView({
      ...AZURE,
      args: { id: '4241', state: 'Resolved' },
      resultType: 'require_confirmation',
      preview: {
        key: '4241',
        summary: 'Fix rounding',
        url: ITEM,
        status: 'Active',
        statusCategory: 'indeterminate',
      },
    })
    expect(view).toMatchObject({
      title: 'Fix rounding',
      url: ITEM,
      from: { label: 'Active', tone: 'progress' },
      line: 'Active → Resolved',
    })
  })

  it('reads a finished move’s answer, its statuses as objects or names', () => {
    const view = ticketStatusMoveView({
      ...AZURE,
      args: { id: 4241, state: 'Resolved' },
      result: { id: 4241, title: 'Fix rounding', url: ITEM, from: 'Active', to: 'Resolved' },
      resultType: 'success',
    })
    expect(view).toMatchObject({
      key: '4241',
      title: 'Fix rounding',
      url: ITEM,
      from: { label: 'Active', tone: 'unknown' },
      to: { label: 'Resolved', tone: 'unknown' },
      outcome: 'moved',
    })
  })

  it('links nothing on a site of another ticket system', () => {
    const view = ticketStatusMoveView({
      ...AZURE,
      args: { id: 4241, state: 'Resolved' },
      resultType: 'require_confirmation',
      site: { baseUrl: 'https://acme.atlassian.net', projectKeys: [] },
    })
    expect(view.url).toBeUndefined()
    const jira = ticketStatusMoveView({
      args: ARGS,
      resultType: 'require_confirmation',
      site: SITE,
    })
    expect(jira.url).toBeUndefined()
  })

  it('shows a refused move with its reason and no state', () => {
    const view = ticketStatusMoveView({
      ...AZURE,
      args: { id: 4241, state: 'Resolved' },
      result: { error: 'State Resolved is not allowed' },
      resultType: 'errored',
    })
    expect(view).toMatchObject({
      key: '4241',
      outcome: 'failed',
      error: 'State Resolved is not allowed',
    })
    expect(view.to).toBeUndefined()
  })
})
