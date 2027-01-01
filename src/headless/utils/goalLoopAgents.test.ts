import { describe, expect, it } from 'vitest'
import type { GoalAgentView, GoalLoopView } from 'thefactory-tools/types'
import { cliLoginOf } from './cliRunner'
import {
  goalAgentAsked,
  goalAgentDraftsOf,
  goalAgentListOf,
  goalAgentNumberOf,
  goalAgentRows,
  goalAgentsFoot,
  goalAgentsLine,
  goalAgentsReady,
  goalAgentsWithNumber,
  isSameGoalAgentList,
  keyedGoalAgents,
  movedGoalAgent,
  nextGoalAgent,
  pickedGoalAgent,
} from './goalLoopAgents'
import { goalClock } from './goalLoopFormat'
import type { GoalAgentDraft } from './goalLoopViewTypes'
import {
  GOAL_API_AGENT,
  GOAL_LIVE,
  GOAL_NOW,
  goalAgent,
  goalAt,
  goalLoop,
  goalLoopAtWork,
  goalTally,
} from './testUtils/goalLoopFakes'

const TURNS = (maxTurns: number) => ({ limitTurns: true, maxTurns })
const BACK = goalAt(61)
const AWAY = {
  away: {
    why: 'its plan is used up for now',
    failure: 'quota-exceeded',
    until: BACK,
    isTold: true,
  },
} satisfies Partial<GoalAgentView>
const FIRST = goalAgent({
  cli: 'antigravity',
  model: 'gemini',
  spentUsd: 217.4,
  tally: goalTally(),
  ...AWAY,
})
const SECOND = goalAgent({
  authCredentialId: 'login-2',
  turnLimit: TURNS(200),
  spentUsd: 39,
  tally: goalTally({ rounds: [2, 4, 5], attempts: 11 }),
})
const THIRD = goalAgent({
  cli: 'cursor-agent',
  model: 'composer',
  authCredentialId: 'login-3',
  spentUsd: 12,
  spendCapUsd: 100,
  tally: goalTally({ usedUsd: 12 }),
})
const LIST = [FIRST, SECOND, THIRD, GOAL_API_AGENT]

const atWork = (over: Partial<GoalLoopView> = {}): GoalLoopView =>
  goalLoopAtWork({ agents: LIST, live: { ...GOAL_LIVE, agentAt: 1 }, ...over })

const rowsOf = (
  rows: readonly GoalAgentDraft[],
  over: Partial<Parameters<typeof goalAgentRows>[1]> = {},
) => goalAgentRows(rows, { loop: atWork(), now: GOAL_NOW, ...over })

const DRAFTS = goalAgentDraftsOf(LIST)
const [ANTIGRAVITY, CODEX, CURSOR, ON_API] = DRAFTS.map(({ id }) => id) as [
  string,
  string,
  string,
  string,
]

describe('a list of agents', () => {
  it('knows each agent by what it is, wherever it stands and whatever it may use', () => {
    expect(DRAFTS.map(({ id }) => id)).toEqual([
      'antigravity/login-1/gemini',
      'codex/login-2/gpt-5',
      'cursor-agent/login-3/composer',
      `api/${GOAL_API_AGENT.llmConfigId}/${GOAL_API_AGENT.model}`,
    ])
    const changed = [...LIST]
      .reverse()
      .map((agent) => ({ ...agent, spendCapUsd: 90, effort: 'low' }))
    expect(goalAgentDraftsOf(changed).map(({ id }) => id)).toEqual([
      ON_API,
      CURSOR,
      CODEX,
      ANTIGRAVITY,
    ])
    const edited = keyedGoalAgents([
      { ...DRAFTS[1]!, model: 'mini' },
      { ...DRAFTS[0]!, id: 'new-1' },
    ])
    expect(edited.map(({ id }) => id)).toEqual(['codex/login-2/mini', ANTIGRAVITY])
  })

  it('keeps of what was read only what a list holds', () => {
    expect(DRAFTS[0]).toEqual({
      id: ANTIGRAVITY,
      runner: 'cli',
      cli: 'antigravity',
      model: 'gemini',
      authCredentialId: 'login-1',
      turnLimit: TURNS(50),
    })
    expect(goalAgentListOf(LIST)[2]).toEqual({
      runner: 'cli',
      cli: 'cursor-agent',
      model: 'composer',
      authCredentialId: 'login-3',
      turnLimit: TURNS(50),
      spendCapUsd: 100,
    })
  })

  it('is asked for in a launch’s own words, on the API with the model that was shown', () => {
    expect(goalAgentAsked({ ...DRAFTS[2]!, effort: 'high' })).toEqual({
      runner: 'cli',
      cliTool: 'cursor-agent',
      cliModel: 'composer',
      cliCredentialId: 'login-3',
      effort: 'high',
      turnLimit: TURNS(50),
      spendCapUsd: 100,
    })
    expect(goalAgentAsked({ id: 'a', runner: 'api', llmConfigId: 'c', model: 'm' })).toEqual({
      runner: 'api',
      llmConfigId: 'c',
      llmModel: 'm',
    })
  })

  it('is the same list only with every agent in its place and nothing of it changed', () => {
    const [first, second, ...rest] = DRAFTS
    expect(isSameGoalAgentList(DRAFTS, goalAgentDraftsOf(LIST))).toBe(true)
    expect(isSameGoalAgentList([second!, first!, ...rest], DRAFTS)).toBe(false)
    expect(isSameGoalAgentList([{ ...first!, effort: 'low' }, second!, ...rest], DRAFTS)).toBe(
      false,
    )
    expect(isSameGoalAgentList([{ ...first!, spendCapUsd: 40 }, second!, ...rest], DRAFTS)).toBe(
      false,
    )
    const { turnLimit: _usual, ...unsaid } = second!
    expect(isSameGoalAgentList([first!, unsaid, ...rest], DRAFTS)).toBe(true)
  })

  it('moves one agent, and stays as it is past either end', () => {
    const ids = (rows: readonly GoalAgentDraft[]) =>
      rows.map(({ id }) => DRAFTS.findIndex((of) => of.id === id)).join('')
    expect(ids(movedGoalAgent(DRAFTS, CURSOR, 0))).toBe('2013')
    expect(ids(movedGoalAgent(DRAFTS, ANTIGRAVITY, 3))).toBe('1230')
    expect(movedGoalAgent(DRAFTS, ANTIGRAVITY, -1)).toBe(DRAFTS)
    expect(movedGoalAgent(DRAFTS, ON_API, 4)).toBe(DRAFTS)
    expect(movedGoalAgent(DRAFTS, 'gone', 0)).toBe(DRAFTS)
  })
})

describe('another pick of an agent', () => {
  const config = { id: 'config-2', provider: 'openai', model: 'gpt-5' }
  const row: GoalAgentDraft = { ...DRAFTS[1]!, effort: 'high', spendCapUsd: 80 }

  it('changes the model or the login alone', () => {
    expect(pickedGoalAgent(row, { model: 'mini' })).toEqual({ ...row, model: 'mini' })
    expect(pickedGoalAgent(row, { login: 'login-9' })).toEqual({
      ...row,
      authCredentialId: 'login-9',
    })
    expect(pickedGoalAgent(row, { effort: undefined })).not.toHaveProperty('effort')
  })

  it('takes another CLI with its login and model, and keeps its limit and turns', () => {
    expect(
      pickedGoalAgent(row, { cli: 'cursor-agent', login: 'login-3', model: undefined }),
    ).toEqual({
      id: CODEX,
      runner: 'cli',
      cli: 'cursor-agent',
      authCredentialId: 'login-3',
      turnLimit: TURNS(200),
      spendCapUsd: 80,
    })
  })

  it('leaves an agent alone whose CLI, or whose API, is picked again', () => {
    expect(pickedGoalAgent(row, { cli: 'codex', login: 'login-1', model: 'other' })).toBe(row)
    const api = pickedGoalAgent(row, { api: config })
    expect(api).toEqual({
      id: CODEX,
      runner: 'api',
      llmConfigId: 'config-2',
      provider: 'openai',
      model: 'gpt-5',
      turnLimit: TURNS(200),
      spendCapUsd: 80,
    })
    expect(pickedGoalAgent(api, { toApi: { id: 'config-1', model: 'own' } })).toBe(api)
    expect(pickedGoalAgent(row, { toApi: undefined })).toMatchObject({ runner: 'api' })
  })
})

describe('the login a CLI starts on', () => {
  const stored = {
    activeCli: 'codex',
    activeCliCredentialId: 'login-2',
    cachesByCli: { codex: [{ id: 'login-1' }, { id: 'login-2' }], cursor: [{ id: 'login-3' }] },
  }
  it('is the picked one of the picked CLI, else the first stored', () => {
    expect(cliLoginOf('codex', stored)).toBe('login-2')
    expect(cliLoginOf('cursor', stored)).toBe('login-3')
    expect(cliLoginOf('antigravity', stored)).toBeUndefined()
  })
})

describe('the agent Add agent puts in', () => {
  const known = {
    clis: ['codex', 'cursor-agent', 'antigravity'],
    logins: { codex: [{ id: 'l1' }, { id: 'l2' }], 'cursor-agent': [{ id: 'l3' }] },
    models: { codex: 'gpt-5', 'cursor-agent': 'composer' },
    configs: [{ id: 'c1', provider: 'anthropic', model: 'opus' }],
  }
  const added = (rows: GoalAgentDraft[]): GoalAgentDraft[] => [...rows, nextGoalAgent(rows, known)]

  it('is another CLI first, then another login, then the API, and never a CLI without a login', () => {
    let rows: GoalAgentDraft[] = []
    for (let i = 0; i < 4; i++) rows = added(rows)
    expect(rows).toEqual([
      { id: 'new-1', runner: 'cli', cli: 'codex', authCredentialId: 'l1', model: 'gpt-5' },
      {
        id: 'new-2',
        runner: 'cli',
        cli: 'cursor-agent',
        authCredentialId: 'l3',
        model: 'composer',
      },
      { id: 'new-3', runner: 'api', llmConfigId: 'c1', provider: 'anthropic', model: 'opus' },
      { id: 'new-4', runner: 'cli', cli: 'codex', authCredentialId: 'l2', model: 'gpt-5' },
    ])
  })

  it('is one of the list again, to pick another model for, once all are in it', () => {
    let rows: GoalAgentDraft[] = []
    for (let i = 0; i < 5; i++) rows = added(rows)
    expect(rows[4]).toEqual({ ...rows[3], id: 'new-5' })
    expect(rowsOf(rows)[4]?.trouble?.text).toContain('Already in the list as number 4.')
  })

  it('never shares a key with one that is there', () => {
    const [, second] = added(added([]))
    expect(nextGoalAgent([second!], known).id).toBe('new-1')
  })
})

describe('goalAgentRows', () => {
  it('says of each agent whether it works, is away and until when, and what it used of its limit', () => {
    const rows = rowsOf(DRAFTS)
    expect(rows.map((row) => row.status)).toEqual([
      {
        standing: 'away',
        text: `Away until ${goalClock(BACK, GOAL_NOW)}`,
        why: 'Its plan is used up for now',
      },
      { standing: 'now', text: 'Works on round 5' },
      { standing: 'ready', text: 'Ready' },
      { standing: 'unused', text: 'Not used yet' },
    ])
    expect(rows.map((row) => row.money)).toEqual([
      { text: 'No limit', hasLimit: false },
      { text: 'No limit', hasLimit: false },
      { lead: '$12.00', text: 'of $100', hasLimit: true, share: 0.12 },
      { text: 'No limit', hasLimit: false },
    ])
    expect(rows.map((row) => row.n)).toEqual([1, 2, 3, 4])
    expect(rows[0]).toMatchObject({
      name: 'Antigravity · gemini',
      moveLabel: 'Move Antigravity · gemini. Number 1 of 4',
    })
    expect(rows[3]?.name).toBe('API · Opus 5.5')
  })

  it('says what each agent did beside how it stands, and nothing of one that did nothing', () => {
    const rows = rowsOf(DRAFTS)
    expect(rows.map(({ work }) => work?.count)).toEqual([
      'Round 1 · 2 attempts',
      '3 rounds · 11 attempts',
      'Round 1 · 2 attempts',
      undefined,
    ])
    expect(rows[3]).not.toHaveProperty('work')
    const picked = rowsOf([{ ...DRAFTS[1]!, model: 'mini' }])[0]
    expect(picked).not.toHaveProperty('work')
    expect(rowsOf(DRAFTS, { loop: undefined })[1]).not.toHaveProperty('work')
  })

  it('calls an agent unused that did nothing itself, whatever another model used on its login', () => {
    const mini = { ...SECOND, model: 'mini', tally: undefined }
    const loop = atWork({ agents: [FIRST, SECOND, mini] })
    const [, , third] = rowsOf(goalAgentDraftsOf(loop.agents), { loop })
    expect(third?.status).toEqual({ standing: 'unused', text: 'Not used yet' })
  })

  it('never shows a small amount as nothing', () => {
    const agents = [{ ...THIRD, spentUsd: 0.1, estimatedUsd: 0.1 }, SECOND]
    const loop = atWork({ agents })
    expect(rowsOf(goalAgentDraftsOf(agents), { loop })[0]?.money?.lead).toBe('about $0.10')
  })

  it('keeps an agent away through a change of its place, limit, turns or effort, and not of its model', () => {
    const away = (over: Partial<GoalAgentDraft>) =>
      rowsOf([...DRAFTS.slice(1), { ...DRAFTS[0]!, ...over }])[3]?.status?.standing
    expect(away({ effort: 'high', turnLimit: TURNS(9), spendCapUsd: 400 })).toBe('away')
    expect(away({ model: 'flash' })).toBe('ready')
  })

  it('names a moment nobody promised as a next try, and none where only the person helps', () => {
    const status = (away: GoalAgentView['away']) =>
      rowsOf(DRAFTS, { loop: atWork({ agents: [{ ...FIRST, away }, ...LIST.slice(1)] }) })[0]
        ?.status
    const at = goalClock(BACK, GOAL_NOW)
    expect(status({ why: 'x', failure: 'rate-limited', until: BACK })?.text).toBe(
      `Away, next try at ${at}`,
    )
    expect(status({ why: 'its sign-in is lost', failure: 'auth-expired' })).toEqual({
      standing: 'away',
      text: 'Away',
      why: 'Its sign-in is lost',
    })
    expect(status({ why: 'x', failure: 'rate-limited', until: GOAL_NOW })?.text).toBe('Ready')
  })

  it('says that a limit is used up once nothing of it is left, as it stands in the list now', () => {
    const capped = (spendCapUsd: number) =>
      rowsOf([DRAFTS[0]!, DRAFTS[1]!, { ...DRAFTS[2]!, spendCapUsd }])[2]
    expect(capped(12)).toMatchObject({
      status: { standing: 'used-up', text: 'Limit used up' },
      money: { isSpent: true },
    })
    expect(capped(12.01)?.status?.standing).toBe('ready')
  })

  it('counts what was used for a CLI by its login, and says nothing where it cannot know it', () => {
    const mini = { ...DRAFTS[1]!, id: 'new-1', model: 'mini' }
    const other = { ...DRAFTS[1]!, id: 'new-2', authCredentialId: 'login-8' }
    const unseen: GoalAgentDraft = { id: 'new-3', runner: 'cli', cli: 'claude-code', model: 'opus' }
    const [first, second, third] = rowsOf(
      [mini, other, unseen].map((agent) => ({ ...agent, spendCapUsd: 90 })),
    )
    expect(first?.money).toMatchObject({ lead: '$39.00', text: 'of $90' })
    expect(second).toMatchObject({ money: { lead: '$90', text: 'limit', hasLimit: true } })
    expect(second).not.toHaveProperty('status')
    expect(third).toMatchObject({ money: { lead: '$0.00' }, status: { standing: 'unused' } })
  })

  it('names the login where there is a choice, an effort, and turns only when they are not the usual ones', () => {
    const [first, second] = rowsOf([{ ...DRAFTS[0]!, effort: 'high' }, DRAFTS[1]!], {
      loginName: ({ cli }) => (cli === 'codex' ? 'Second login' : undefined),
    })
    expect(first?.more).toBe('High effort · at most 50 turns per step')
    expect(second?.more).toBe('Second login')
    expect(rowsOf([DRAFTS[1]!])[0]).not.toHaveProperty('more')
  })

  it('offers Try again only for an agent that is away for a reason that can pass', () => {
    const keys = (rows: ReturnType<typeof rowsOf>) => rows.map((r) => r.menu.map((m) => m.key))
    expect(keys(rowsOf(DRAFTS))[0]).toEqual(['up', 'down', 'limit', 'turns', 'try-again', 'remove'])
    expect(keys(rowsOf(DRAFTS))[1]).toEqual(['up', 'down', 'limit', 'turns', 'remove'])
    const usedUp = { ...THIRD, spentUsd: 90, away: { why: 'its limit is used up' } }
    const loop = atWork({ agents: [usedUp, SECOND] })
    expect(keys(rowsOf(goalAgentDraftsOf(loop.agents), { loop }))[0]).not.toContain('try-again')
    const [first, , third] = rowsOf(DRAFTS)
    expect(first?.menu[0]).toEqual({ key: 'up', label: 'Move up', isOff: true })
    expect(third?.menu.slice(2, 4)).toEqual([
      { key: 'limit', label: 'Spending limit', hint: '$100' },
      { key: 'turns', label: 'Turns per step', hint: 'At most 50' },
    ])
    expect(first?.menu[2]?.hint).toBe('None')
  })

  it('leaves out for one agent what needs a second', () => {
    const loop = goalLoop({ agents: [FIRST] })
    const [row] = rowsOf([DRAFTS[0]!], { loop })
    expect(row).not.toHaveProperty('moveLabel')
    expect(row?.menu.map((m) => m.key)).toEqual(['limit', 'turns', 'try-again'])
  })

  it('at a start shows limits alone, and for one agent nothing but its chip', () => {
    const start = (rows: GoalAgentDraft[]) => goalAgentRows(rows, { now: 0 })
    const [first, , third] = start(DRAFTS)
    expect(first).not.toHaveProperty('status')
    expect(first?.money).toEqual({ text: 'No limit', hasLimit: false })
    expect(third?.money).toEqual({ lead: '$100', text: 'limit', hasLimit: true })
    const { turnLimit: _chosen, ...usual } = DRAFTS[0]!
    const [alone] = start([usual])
    expect(alone).not.toHaveProperty('money')
    expect(alone?.menu).toEqual([])
    expect(start([{ ...usual, spendCapUsd: 90 }])[0]).toMatchObject({
      money: { lead: '$90', text: 'limit' },
      menu: [{ key: 'limit' }, { key: 'turns' }],
    })
  })

  it('marks what the backend would refuse, with the limit that puts it right', () => {
    const [, one, three] = DRAFTS
    const mini: GoalAgentDraft = { ...three!, id: 'new-1', model: 'fast', spendCapUsd: undefined }
    const trouble = (rows: GoalAgentDraft[]) => rowsOf(rows).at(-1)?.trouble
    expect(trouble([three!, one!, mini])).toEqual({
      text: 'Needs a limit too: it uses the same login as number 1, and that limit counts every round on the login.',
      use: { usd: 100, label: 'Use $100 here too' },
    })
    expect(trouble([one!, { ...one!, id: 'new-1' }])?.text).toBe(
      'Already in the list as number 1. Pick another model or login.',
    )
    expect(trouble([DRAFTS[3]!, { ...DRAFTS[3]!, id: 'new-1' }])?.text).toBe(
      'Already in the list as number 1. Pick another model.',
    )
    expect(trouble([{ ...one!, spendCapUsd: 0 }])?.text).toBe('Type an amount above $0.')
    expect(trouble([{ ...one!, spendCapUsd: 0.5 }])).toBeUndefined()
  })

  it('puts a refusal at the agent it is about, before anything of its own', () => {
    const refusal = { of: 'save', text: 'No list price.', id: CODEX } as const
    const rows = rowsOf(DRAFTS, { refusal })
    expect(rows.map((row) => row.trouble?.text)).toEqual([
      undefined,
      'No list price.',
      undefined,
      undefined,
    ])
  })
})

describe('the number typed in a row', () => {
  const typed = (kind: 'limit' | 'turns', text: string, rows = DRAFTS) =>
    goalAgentNumberOf({ id: CURSOR, kind, text }, rows)

  it('is a limit of any amount above nothing, and says for whom it counts', () => {
    expect(typed('limit', '100')).toMatchObject({
      label: 'Spending limit in dollars',
      hint: 'Then the next agent takes over.',
      isBad: false,
      canSet: true,
      canClear: true,
    })
    expect(typed('limit', '1')).toMatchObject({ isBad: false, canSet: true })
    expect(typed('limit', '0')).toMatchObject({
      hint: 'Type an amount above $0.',
      isBad: true,
      canSet: false,
    })
    expect(typed('limit', '')).toMatchObject({
      hint: 'Type an amount, or choose “No limit”.',
      isBad: true,
      canSet: false,
    })
    const [free] = goalAgentDraftsOf([{ ...THIRD, spendCapUsd: undefined }])
    expect(typed('limit', '', [free!])).toMatchObject({ isBad: false, canSet: false })
    const beside: GoalAgentDraft[] = [...DRAFTS, { ...DRAFTS[2]!, id: 'new-1', model: 'fast' }]
    expect(typed('limit', '100', beside)?.hint).toBe(
      'Counts every round on this login, for all its agents.',
    )
  })

  it('is a whole number of turns', () => {
    expect(typed('turns', '120')).toMatchObject({
      canSet: true,
      canClear: false,
      after: 'turns per step',
    })
    for (const text of ['0', '1.5', '']) {
      expect(typed('turns', text)).toMatchObject({
        canSet: false,
        isBad: true,
        hint: 'A whole number, 1 or more.',
      })
    }
  })

  it('is put into the list where it can be set, and changes nothing where nothing was typed', () => {
    const put = (kind: 'limit' | 'turns', text: string, rows = DRAFTS) =>
      goalAgentsWithNumber(rows, { id: CURSOR, kind, text })[2]
    expect(put('limit', '150')).toMatchObject({ id: CURSOR, spendCapUsd: 150 })
    expect(put('turns', '90')).toMatchObject({ turnLimit: TURNS(90), spendCapUsd: 100 })
    expect(goalAgentsWithNumber(DRAFTS, { id: CURSOR, kind: 'limit', text: '' })).toBe(DRAFTS)
  })

  it('is gone with its agent', () => {
    expect(goalAgentNumberOf({ id: 'gone', kind: 'turns', text: '1' }, DRAFTS)).toBeUndefined()
  })
})

describe('the header’s line', () => {
  it('names the agents in their order, who works, who is away and what is used of a limit', () => {
    expect(goalAgentsLine(atWork(), { now: GOAL_NOW, isUnsaved: false })).toEqual({
      label: 'Agents',
      lead: 1,
      others: 'and 3 more',
      agents: [
        {
          id: ANTIGRAVITY,
          n: 1,
          name: 'Antigravity',
          standing: 'away',
          note: `until ${goalClock(BACK, GOAL_NOW)}`,
          title: `Antigravity · gemini: Away until ${goalClock(BACK, GOAL_NOW)}`,
        },
        {
          id: CODEX,
          n: 2,
          name: 'Codex',
          standing: 'now',
          title: 'Codex · gpt-5: Works on round 5',
        },
        {
          id: CURSOR,
          n: 3,
          name: 'Cursor',
          standing: 'ready',
          note: '$12.00 of $100',
          title: 'Cursor · composer: Ready',
        },
        {
          id: ON_API,
          n: 4,
          name: 'API',
          standing: 'unused',
          title: 'API · Opus 5.5: Not used yet',
        },
      ],
    })
  })

  it('numbers nothing for one agent, and leads with the first where none works', () => {
    const line = goalAgentsLine(goalLoop({ agents: [THIRD] }), { now: GOAL_NOW, isUnsaved: true })
    expect(line).toMatchObject({ label: 'Agent', lead: 0, unsaved: 'Not saved' })
    expect(line).not.toHaveProperty('others')
    expect(line?.agents[0]).not.toHaveProperty('n')
  })

  it('is not there once the loop reached its target: nothing runs on them any more', () => {
    const reached = goalLoop({ state: 'reached' })
    expect(goalAgentsLine(reached, { now: GOAL_NOW, isUnsaved: false })).toBeUndefined()
  })
})

describe('the end of the list', () => {
  const foot = (
    over: Partial<Parameters<typeof goalAgentsFoot>[1]> = {},
    loop: GoalLoopView = atWork(),
  ) =>
    goalAgentsFoot(loop, {
      now: GOAL_NOW,
      rows: DRAFTS,
      isChanged: true,
      isMoved: false,
      ...over,
    })

  it('says from which round a list counts, and with whom the round under way stays', () => {
    expect(foot()).toEqual({
      state: 'unsaved',
      lead: 'Not saved yet.',
      text: 'Counts from round 6 on. Round 5 stays with Codex · gpt-5 as long as that can work.',
      canSave: true,
    })
    expect(foot({ isChanged: false, savedFrom: 6 })).toEqual({
      state: 'saved',
      lead: 'Saved.',
      text: 'Counts from round 6 on. Round 5 stays with Codex · gpt-5 as long as that can work.',
    })
    expect(foot({ isChanged: false })).toBeUndefined()
    expect(foot({ isChanged: false, savedFrom: 5 })?.text).toBe('Counts from round 5 on.')
  })

  it('never says that a save tries an agent again', () => {
    expect(JSON.stringify([foot(), foot({ isChanged: false, savedFrom: 6 })])).not.toContain(
      'again',
    )
  })

  it('names the round’s own agent where the list no longer holds it', () => {
    const loop = atWork({ live: GOAL_LIVE, agents: [FIRST] })
    expect(foot({}, loop)?.text).toContain(
      'Round 5 stays with Codex · gpt-5 as long as that can work.',
    )
  })

  it('names an agent as its chip does, where its CLI names the model', () => {
    const modelName = ({ cli }: { cli?: string }) => (cli === 'codex' ? 'GPT-5 Codex' : undefined)
    expect(foot({ modelName })?.text).toContain(
      'Round 5 stays with Codex · GPT-5 Codex as long as that can work.',
    )
    const [first, second] = rowsOf(DRAFTS, { modelName })
    expect(first?.menuLabel).toBe('More for Antigravity · gemini')
    expect(second).toMatchObject({
      name: 'Codex · GPT-5 Codex',
      moveLabel: 'Move Codex · GPT-5 Codex. Number 2 of 4',
    })
    const line = goalAgentsLine(atWork(), { now: GOAL_NOW, isUnsaved: false, modelName })
    expect(line?.agents[1]?.title).toBe('Codex · GPT-5 Codex: Works on round 5')
  })

  it('cannot be saved while a number is typed that cannot be, and says so', () => {
    expect(foot({ isBadNumber: true })).toMatchObject({
      text: 'Fix the marked agent first.',
      canSave: false,
    })
  })

  it('says of a loop that is over, or waits for an agent, when the list counts', () => {
    expect(foot({}, goalLoop({ state: 'stopped' }))?.text).toBe(
      'Counts once you start the loop again.',
    )
    const waiting = goalLoop({
      state: 'needs',
      agents: [FIRST],
      waits: { kind: 'host-fault', text: 'x', since: GOAL_NOW, forAgent: true, until: BACK },
    })
    expect(foot({}, waiting)?.text).toBe('The loop goes on at once with the first that can work.')
    expect(foot({ rows: [DRAFTS[0]!] }, waiting)?.text).toBe(
      'The loop goes on as soon as one of them can work.',
    )
  })

  it('cannot be saved with an agent marked, and says so', () => {
    const twice = [...DRAFTS, { ...DRAFTS[0]!, id: 'new-1' }]
    expect(foot({ rows: twice })).toMatchObject({
      state: 'unsaved',
      text: 'Fix the marked agent first.',
      canSave: false,
    })
    expect(foot({ refusal: { of: 'save', text: 'No list price.', id: CODEX } })).toEqual({
      state: 'refused',
      lead: 'Not saved.',
      text: 'Fix the marked agent first.',
      canSave: false,
    })
  })

  it('can be sent again where the refusal is about none of them, or the list was changed elsewhere', () => {
    expect(foot({ refusal: { of: 'save', text: 'Could not reach the backend.' } })).toEqual({
      state: 'refused',
      lead: 'Not saved.',
      text: 'Could not reach the backend.',
      canSave: true,
    })
    const refusal = { of: 'save', text: 'Read the list again, then ask again.' } as const
    expect(foot({ isMoved: true, refusal })).toMatchObject({
      text: 'The list was changed elsewhere meanwhile. Save puts yours in its place.',
      canSave: true,
    })
    expect(foot({ refusal: { of: 'try-again', text: 'No.', id: ANTIGRAVITY } })?.canSave).toBe(true)
  })

  it('is ready for a round only with an agent that is neither away nor out of its limit', () => {
    const loop = atWork()
    expect(goalAgentsReady([DRAFTS[0]!], loop, GOAL_NOW)).toBe(false)
    expect(goalAgentsReady([DRAFTS[0]!], loop, BACK)).toBe(true)
    expect(goalAgentsReady([{ ...DRAFTS[2]!, spendCapUsd: 13 }], loop, GOAL_NOW)).toBe(true)
    expect(goalAgentsReady([{ ...DRAFTS[2]!, spendCapUsd: 12 }], loop, GOAL_NOW)).toBe(false)
    expect(goalAgentsReady([], loop, GOAL_NOW)).toBe(false)
  })
})
