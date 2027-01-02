import type { GoalLiveTool } from 'thefactory-tools/types'

/** Every state of a goal loop the fake can show, by the id a scene and a browser run name it with. */
export const FAKE_GOAL_LOOP_SCENES = [
  'installing',
  'installing-again',
  'reading',
  'reading-again',
  'building',
  'working',
  'repairing',
  'repaired',
  'machine',
  'agent-away',
  'agents',
  'agents-begun',
  'agents-away',
  'handed-on',
  'limit',
  'next-try',
  'no-agent',
  'confirm',
  'bring-in',
  'between',
  'needs',
  'needs-pasted',
  'needs-paused',
  'not-brought-in',
  'budget',
  'budget-between',
  'reached',
  'stopped',
  'ended',
  'host-fault',
  'not-started',
  'checkout-behind',
  'not-confirmed',
  'none',
] as const

/** The scene a fake backend starts in when nothing names another. */
export const FAKE_GOAL_LOOP_START_SCENE = 'needs'

/** How often a fake server moves its loop on, as often as the real one tells of an agent at work. */
export const FAKE_GOAL_LOOP_TICK_MS = 3_000

/** The turns each step of a sample round gets, and how long one of them takes. */
export const FAKE_GOAL_TURN_LIMIT = 200
export const FAKE_GOAL_TURN_MS = 40_000

/** Whose prices the models of each CLI are looked up under, as a cost names them. */
export const FAKE_CLI_PROVIDERS: Readonly<Record<string, string>> = {
  antigravity: 'antigravity',
  'claude-code': 'anthropic',
  codex: 'openai',
  'cursor-agent': 'cursor',
}

/** The tokens of each kind a sample agent gets for a dollar. */
export const FAKE_GOAL_TALLY_TOKENS = {
  input: 42_000,
  output: 21_000,
  cacheRead: 840_000,
  cacheWrite: 36_000,
}

/** What share of its time a sample agent thinks, and waits for its CLI to be up. */
export const FAKE_GOAL_TALLY_TIME = { thinking: 0.36, system: 0.02 }

/** The tools a sample agent calls: the share of its time each takes, and how long one call does. */
export const FAKE_GOAL_TALLY_TOOLS: readonly { name: string; share: number; callMs: number }[] = [
  { name: 'Bash', share: 0.45, callMs: 21_000 },
  { name: 'Read', share: 0.07, callMs: 2_400 },
  { name: 'Edit', share: 0.05, callMs: 3_100 },
]

/** What the sample agent says and calls, turn by turn, over and over. */
export const FAKE_GOAL_AGENT_TURNS: readonly { says: string; tool: GoalLiveTool }[] = [
  {
    says: 'The failing tests all store a function in a field first.',
    tool: { name: 'Grep', on: 'callers of a stored function' },
  },
  {
    says: 'Two unit tests fail. The link has to stay inside one class.',
    tool: { name: 'Bash', on: 'npx vitest run src/graph' },
  },
  {
    says: 'Callbacks stored in a class field have no caller yet. I link them where the field is read.',
    tool: { name: 'Read', on: 'src/graph/callDependencies.ts' },
  },
  {
    says: 'The type of the field names the class, so the link can be exact.',
    tool: { name: 'Edit', on: 'src/graph/callDependencies.ts' },
  },
]

/** The moment the scenes' times are counted back from in a showcase: every capture draws the same text. */
export const FAKE_GOAL_LOOP_NOW = new Date(2026, 11, 24, 13, 55).getTime()

/** Sent after every write of a goal or a loop, as the real backend does. */
export const FAKE_GOAL_LOOP_EVENT = 'goal:loop-update'

export const FAKE_GOAL_ID = 'fake-goal-breaks'
export const FAKE_GOAL_PLACE_ID = 'fake-goal-place'
export const FAKE_GOAL_LOOP_ID = 'fake-loop-breaks'

/** What an agent's CLI is called, as the tools call it. */
export const FAKE_CLI_NAMES: Readonly<Record<string, string>> = {
  'claude-code': 'Claude Code',
  'cursor-agent': 'Cursor',
  codex: 'Codex',
  antigravity: 'Antigravity',
}

/** The model that chooses between models as it runs, and one without a list price: no loop takes either. */
export const FAKE_CLI_ROUTING_MODEL = 'auto'
export const FAKE_CLI_UNPRICED_MODEL = 'composer-preview'

/** The file of the sample goal's counted tests. */
export const FAKE_GOAL_TEST_FILE = 'test/samples/whatBreaks.test.ts'

/** The sample goal's 31 counted tests, in the order the sample rounds repair them. */
export const FAKE_GOAL_TESTS: readonly string[] = [
  'names the callers of a default export',
  'names a page that imports a default export',
  'names a value set inside an object literal',
  'names a handler kept in a route table',
  'names a formatter passed in options',
  'names what an index file passes on',
  'names a caller two index files away',
  'names a subclass that overrides a method',
  'names a call through the parent class',
  'names a mock of the parent class',
  'names a caller in another package',
  'names a test in another package',
  'names a call through object spread',
  'names a merged settings object',
  'names a page loaded on demand',
  'names a job started by its path',
  'names a function passed to a list',
  'names a function passed to a timer',
  'names a function passed to a router',
  'names a callback stored on a class',
  'names a listener added in a constructor',
  'names a listener removed in a cleanup',
  'names a hook stored in a map',
  'names a getter that reads a field',
  'names a setter that writes a field',
  'names a computed total',
  'names a cached value',
  'names a field read through a proxy',
  'names a type-only import',
  'names a shared schema',
  'names a generated client',
]

/** Sample tests outside the counted ones that a damaging round breaks. */
export const FAKE_GOAL_GUARD_TESTS: readonly string[] = [
  'test/samples/paths.test.ts › leaves plain words alone',
  'test/samples/paths.test.ts › keeps a link to a missing file out',
  'test/samples/search.test.ts › ranks the exact file first',
  'test/samples/search.test.ts › finds a file by its folder',
]

/** The tools' own words, copied: the fake takes nothing from outside itself at run time. */
export const FAKE_GOAL_LOOP_TEXT = {
  fewerFailing: (count: number) => `${count} fewer failing`,
  noGain: 'no gain',
  gainTooSmall: (turned: number, atLeast: number) =>
    `gain too small: ${turned} of at least ${atLeast}`,
  damage: (count: number) =>
    `${count === 1 ? '1 test' : `${count} tests`} that passed now ${count === 1 ? 'fails' : 'fail'}`,
  path: (path: string) => `changed a path it may not: ${path}`,
  notBuilt: (why: string) => `not built: ${why}`,
  reportMissing: 'the test report was missing',
  agentNotStarted: 'its agent did not start',
  agentFailed: (why: string) => `its agent could not go on: ${why}`,
  planUsed: 'its plan is used up for now',
  signInLost: 'its sign-in is lost',
  apiAgent: (model: string) => `API · ${model}`,
  cliAgent: (cli: string, model: string) => `${cli} · ${model}`,
  limitUsed: (usd: number) => `its limit of $${usd} is used up`,
  spent: 'the money it may use is used up',
  builtOnRejected: 'built on kept changes you rejected',
  builtOnNotConfirmed: 'built on kept changes that did not hold',
  agentIs: (name: string, why: string) => `${name}: ${why}`,
  noAgent: (whys: readonly string[]) =>
    `No agent can work: ${whys.join('; ')}. Put one right and go on, or change the list.`,
  noAgentYet: (whys: readonly string[]) =>
    `No agent can work right now: ${whys.join('; ')}. It goes on by itself as soon as one can.`,
  stopped: 'stopped by you',
  rejected: (note?: string) => (note ? `rejected by you: ${note}` : 'rejected by you'),
  notConfirmed: (why: string) => `did not hold on the project as it is now: ${why}`,
  limit: (from: string, to: string) => `A limit changed: ${from} → ${to}`,
  fixtureName: (name: string) => `Names something from the tests’ own data: ${name}`,
  expectedValue: (value: string) => `Holds a value the tests expect: ${value}`,
  fewerExpectations: (path: string, removed: number, added: number) =>
    `Unit test expects less: ${path}, ${removed} expectations removed and ${added} added`,
  watchedFile: (path: string) => `A shared file changed: ${path}`,
  documentation: (path: string) => `Documentation changed: ${path}`,
  waitSignOff: (batch: number) => `Batch ${batch} is measured and waits for your sign-off.`,
  waitBudget: 'The budget is used up. The next round starts once you add to it.',
  waitBudgetAt: (round: number, step: string) =>
    `The budget is used up. Round ${round} is kept at ${step}, and goes on from there once you add to it.`,
  waitKept: (round: number, step: string) => `Round ${round} is kept at ${step}.`,
  waitOverlap: (paths: readonly string[]) =>
    `Nothing was brought in: your uncommitted work is in the same files: ${paths.join(', ')}. Commit or move it, then approve again.`,
  waitHostFault: (why: string) => `It could not go on, twice in a row: ${why}`,
  waitPartlyBroughtIn: (why: string) =>
    `The work is in the base branch, but your checkout could not be brought along whole. Put its files right before you commit there, then go on. The reason: ${why}`,
  waitNotConfirmed: (why: string) =>
    `The kept changes do not hold on the project as it is now: ${why}`,
  endedTarget: 'Target reached',
  endedNoKeep: (rounds: number) => `Stopped: ${rounds} rounds without a keep`,
  endedStopped: 'Stopped by you',
  dockerAway: 'Docker is not running.',
  attempt: (n: number) => `attempt ${n}`,
  starting: 'starting',
  tests: { counted: 'counted tests', all: 'all tests', again: 'again' },
  line: (measure: string, start: number | undefined, target: number) =>
    `${measure}: ${start === undefined ? 'down to' : `${start} →`} ${target}`,
  signOffAfter: (kept: number, rounds: number) =>
    `Sign-off after ${kept} kept rounds, or ${rounds} in all`,
  stopsAfter: (rounds: number) => `Stops after ${rounds} rounds without a keep`,
  roundTitle: (name: string, round: number) => `${name} · Round ${round}`,
} as const

/** What a sign-off says it does not prove, copied from the tools. */
export const FAKE_GOAL_LOOP_LIMITS_SHOWN: readonly string[] = [
  'The loop can read these tests, so passing them is not yet proof on unseen code. Your reading is the last check.',
  'If these tests run on small sample projects, passing them does not show that a real project gets better.',
  'The changed code runs in the same container as the tests and writes the same report. Code written to fake a pass would show only in the change itself.',
  'Where a test takes its limit from the product’s code, a round may change that limit: it is listed first, not refused.',
  'A unit test that a round adds to an old test file is mostly not listed. What it changes and leaves changed can make the older tests of that file pass.',
]

/** Why the fake refuses, word for word as the real backend does. */
export const FAKE_GOAL_LOOP_REFUSED = {
  live: (name: string) => `The loop “${name}” is still going. Only one loop runs at a time.`,
  group: 'Goals for groups come later: first one loop has to prove itself on one project.',
  goalMissing: 'There is no approved goal with this id.',
  loopMissing: 'There is no loop with this id.',
  budget: 'The budget has to be more than $0.',
  raise: 'The budget can only be raised by more than $0.',
  noAgents: 'A loop needs at least one agent.',
  agentAt: (at: number, why: string) => `Agent ${at} of the list: ${why}`,
  agentTwice: (name: string) =>
    `${name} is in the list twice. Each agent stands in it once: the same model on the same account.`,
  agentCap: (name: string) => `The limit of ${name} has to be more than $0.`,
  agentShareMissing: (name: string, other: string) =>
    `${name} needs a limit of its own: ${other} is on the same account and has one, and such a limit counts every round on that account.`,
  agentsMoved:
    'The agents of this loop are no longer the ones this was asked for. Read the list again, then ask again.',
  agentMissing: 'There is no agent at this place of the list.',
  agentLimitUsed: (name: string, usd: number) =>
    `${name} cannot be tried again: its limit of $${usd} is used up. Give it a higher one first.`,
  noListPrice: (model: string, choices: readonly string[]) =>
    `${model} has no list price, so the budget could not hold it. Pick one that has, for example ${choices.join(', ')}.`,
  modelRoutesItself: (model: string, choices: readonly string[]) =>
    `${model} chooses between models as it runs, so the budget could not hold it. Pick a named model, for example ${choices.join(', ')}.`,
  pickModel: 'Pick a model: this agent does not say beforehand which one it would use.',
  loginUnnamed: (agent: string, logins: readonly { id: string; name: string }[]) =>
    `${agent} can work on more than one login: ${logins.map(({ id, name }) => `“${name}” (${id})`).join(', ')}. Name the one that is meant, by its id as \`cliCredentialId\`.`,
  otherCommit:
    'This is not the commit that was measured last. Read the sign-off again before you decide.',
  notAtSignOff: 'This loop is not waiting for a sign-off.',
  nothingToGoOnFrom: 'This loop is not waiting to go on.',
  notStopped: 'Only a loop that has ended can be started again.',
  alreadyEnded: 'This loop has already ended.',
  noScene: (id: string, known: readonly string[]) =>
    `There is no goal loop scene '${id}'. The fake holds ${known.join(', ')}.`,
  noProject: (id: string) => `There is no project ${id}.`,
} as const
