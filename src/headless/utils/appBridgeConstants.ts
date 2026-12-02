export const NAV_CURRENT_MESSAGE = 'nav.current'

export const NAV_CHANGED_MESSAGE = 'nav.changed'

export const LIVE_DATA_READ_MESSAGE = 'live-data.read'

export const LIVE_DATA_REFRESH_MESSAGE = 'live-data.refresh'

export const LIVE_DATA_SCHEDULE_MESSAGE = 'live-data.schedule'

export const LIVE_DATA_CHANGED_MESSAGE = 'live-data.changed'

export const DATA_CHANGED_MESSAGE = 'data.changed'

export const USER_CURRENT_MESSAGE = 'user.current'

/** `overseer:toolCalls.slips`: the tool calls agents got wrong, newest first. */
export const TOOL_CALL_SLIPS_MESSAGE = 'toolCalls.slips'

/** `overseer:toolCalls.stats`: those calls counted overall and per tool. */
export const TOOL_CALL_SLIP_STATS_MESSAGE = 'toolCalls.stats'

export const TOOL_CALL_SLIP_KINDS = ['invalid-args', 'unknown-tool', 'failed', 'corrected'] as const

/** `overseer:toolCalls.misses`: the tools chats reached outside their core list, newest first. */
export const TOOL_MISSES_MESSAGE = 'toolCalls.misses'

/** `overseer:toolCalls.missStats`: those misses counted per tool, flagged for the core list. */
export const TOOL_MISS_STATS_MESSAGE = 'toolCalls.missStats'

export const TOOL_MISS_VIAS = ['findTools', 'useTool'] as const

/** `overseer:efficiency.stats`: agent-run waste totalled by kind, model and role. */
export const EFFICIENCY_STATS_MESSAGE = 'efficiency.stats'

/** `overseer:efficiency.findings`: the wasteful turns and calls behind it, newest first. */
export const EFFICIENCY_FINDINGS_MESSAGE = 'efficiency.findings'

/** `overseer:efficiency.turns`: one agent run turn by turn, by its chat. */
export const EFFICIENCY_TURNS_MESSAGE = 'efficiency.turns'

export const EFFICIENCY_FINDING_KINDS = [
  'idle-cache-miss',
  'history-rewrite',
  'provider-cache-miss',
  'uncached-input',
  'cold-start',
  'resume-rewrite',
  'oversized-result',
  'repeat-read',
  'poll-only-turn',
  'turn-limit-stop',
  'long-wait',
  'job-overran',
] as const

export const WORK_START_MESSAGE = 'work.start'

export const FEATURE_REQUEST_MESSAGE = 'feature.request'

/** `overseer:run.read`: where a run of the app's project stands, by its id or its story's. */
export const RUN_READ_MESSAGE = 'run.read'

/** `overseer:run.changed`: a push that a run of the app's project changed state, step or ask. */
export const RUN_CHANGED_MESSAGE = 'run.changed'

/** `overseer:run.open`: open a run of the app's project in Overseer. */
export const RUN_OPEN_MESSAGE = 'run.open'
