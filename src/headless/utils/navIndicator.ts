import { DEPLOYMENT_NEEDS_YOU_TITLE } from './deploymentConstants'
import { GOAL_LOOP_COPY } from './goalLoopViewConstants'
import type { GoalLoopNavState } from './goalLoopViewTypes'
import type { BadgeCounts } from '../hooks/useBadgeCountsCore'
import { formatBadgeCount } from './badgeAggregation'
import { APP_RUNS_COPY } from './badgeViewConstants'
import { REVIEW_OFFER_TEXT, REVIEW_OFFERS_CHANNEL } from './colleagueReviewSourceConstants'
import { signInExpiredTitle } from './signInExpiry'
import type { BadgeState } from './badgeAggregationTypes'
import { inkBadgeParts } from './inkBadge'
import type { InkChannel, InkPart } from './inkBadgeTypes'
import type { NavRowIndicator, NavRowSignals } from './navIndicatorTypes'
import type { GroupTabKey, ShellTabKey } from './shellNav'

const PAUSED_TITLE = 'Paused activity — resumes when you open it'

function counted(n: number, one: string, many: string): string {
  return `${formatBadgeCount(n)} ${n === 1 ? one : many}`
}

function waitingPhrase({ channel, count }: InkPart): string {
  switch (channel) {
    case 'failed':
      return `${formatBadgeCount(count)} failed`
    case 'processes':
      return counted(count, 'run needs you', 'runs need you')
    case 'chat':
      return counted(count, 'chat needs you', 'chats need you')
    case 'git':
      return counted(count, 'git change', 'git changes')
    case 'activity':
      return counted(count, 'new result', 'new results')
    case 'tests':
      return counted(count, 'failing test', 'failing tests')
    case 'cross-project':
      return counted(count, 'request', 'requests')
    case 'storage':
      return counted(count, 'storage warning', 'storage warnings')
  }
}

function freshPhrase(part: InkPart): string {
  switch (part.channel) {
    case 'chat':
      return counted(part.count, 'chat has news', 'chats have news')
    case 'processes':
      return counted(part.count, 'run has news', 'runs have news')
    default:
      return waitingPhrase(part)
  }
}

function runningPhrase(channel: InkChannel): string {
  switch (channel) {
    case 'processes':
      return 'a run is working'
    case 'activity':
      return 'the app is working'
    case 'chat':
      return 'an agent is replying'
    case 'cross-project':
      return 'a request is under way'
    default:
      return 'something is running'
  }
}

/** What a badge holds, in words: each part waiting, then what runs. Pure. */
export function inkBadgeTitle(parts: readonly InkPart[], running?: InkChannel): string {
  const phrases = inkBadgeParts(parts).map(waitingPhrase)
  if (running) phrases.push(runningPhrase(running))
  return phrases.join(' · ')
}

/** A row's tooltip: its label, then what its indicator shows. Pure. */
export function navRowTitle(label: string, indicator: NavRowIndicator): string {
  return indicator.kind === 'none' ? label : `${label} — ${indicator.title}`
}

function withBroke(parts: InkPart[], broke: number, rollup: boolean): InkPart[] {
  if (broke === 0) return parts
  if (!rollup) {
    return [{ channel: 'failed', count: parts.reduce((sum, p) => sum + p.count, broke) }]
  }
  const failed = parts.find((p) => p.channel === 'failed')?.count ?? 0
  return inkBadgeParts([
    { channel: 'failed', count: failed + broke },
    ...parts.filter((p) => p.channel !== 'failed'),
  ])
}

/**
 * Precedence for every nav row: what waits, runs or broke → ink (the number
 * stays while something runs); then the paused icon; then news to read → a
 * dot. Pure.
 */
export function navRowIndicator(signals: NavRowSignals): NavRowIndicator {
  const broke = signals.broke ?? []
  const own = inkBadgeParts(signals.parts)
  const parts = withBroke(own, broke.length, signals.rollup)
  if (parts.length > 0 || signals.running) {
    const badge = signals.running
      ? { parts, running: signals.running, rollup: signals.rollup }
      : { parts, rollup: signals.rollup }
    const counted = inkBadgeTitle(signals.described ?? own, signals.running)
    return {
      kind: 'ink',
      badge,
      title: [...broke, ...(counted ? [counted] : [])].join(' · '),
    }
  }
  if (signals.paused) return { kind: 'paused', title: PAUSED_TITLE }
  const fresh = inkBadgeParts(signals.fresh ?? [])
  if (fresh.length > 0) return { kind: 'dot', title: fresh.map(freshPhrase).join(' · ') }
  return { kind: 'none' }
}

/**
 * A project or group row: ONE total of everything waiting on the person —
 * failed merges, expired sign-ins its agents use, runs, chats with an ask, git
 * changes — moving while a run works (an agent run in its own colour, else the
 * project app's activity in the App tab's colour) or an agent replies; unread news alone —
 * in a chat, in a run's own chat, or new results — is a dot. Failing tests
 * stay on the Tests tab. Pass `useCrossProjectRequests().inFlightFor(projectId)`
 * as `inFlightRequests` for a project, or sum its members for a group. Requests
 * keep the row moving even when their chat or run is not currently active. Pure.
 */
export function scopeRowIndicator(state: BadgeState, inFlightRequests = 0): NavRowIndicator {
  const running: InkChannel | undefined =
    state.process.running > 0
      ? 'processes'
      : state.activity.running > 0
        ? 'activity'
        : state.chat_messages.thinking
          ? 'chat'
          : inFlightRequests > 0
            ? 'cross-project'
            : undefined
  return navRowIndicator({
    parts: [
      { channel: 'failed', count: state.process.failed },
      { channel: 'processes', count: state.process.waiting },
      { channel: 'chat', count: state.chat_messages.waiting },
      { channel: 'git', count: state.git.incoming + state.git.uncommitted },
    ],
    running,
    paused: state.activity.paused > 0,
    fresh: [
      { channel: 'chat', count: state.chat_messages.unread },
      { channel: 'processes', count: state.process.unread },
      { channel: 'activity', count: state.activity.unseen + state.activity.unread },
    ],
    broke: state.signIn.expired.map(signInExpiredTitle),
    rollup: true,
  })
}

/**
 * A per-project shell tab row, in its own one channel — the number shown
 * together with what runs. `viewing` = the person is on this tab now.
 */
export function shellTabIndicator(
  tab: ShellTabKey,
  counts: BadgeCounts,
  {
    viewing,
    deploymentsWaiting = 0,
    goalLoop,
  }: { viewing: boolean; deploymentsWaiting?: number; goalLoop?: GoalLoopNavState },
): NavRowIndicator {
  switch (tab) {
    case 'loop':
      return loopTabIndicator(goalLoop)
    case 'deployment':
      return deploymentTabIndicator(deploymentsWaiting)
    case 'chat':
      return chatTabIndicator(
        { unread: counts.chat, waiting: counts.chatWaiting, thinking: counts.chatThinking },
        counts.chatSignInExpired,
      )
    case 'git':
      return navRowIndicator({ parts: [{ channel: 'git', count: counts.git }], rollup: false })
    case 'processes': {
      const failed = counts.processesFailed
      return navRowIndicator({
        parts: [
          { channel: failed > 0 ? 'failed' : 'processes', count: counts.processesWaiting + failed },
        ],
        described: [
          { channel: 'failed', count: failed },
          { channel: 'processes', count: counts.processesWaiting },
        ],
        running: counts.processesRunning > 0 ? 'processes' : undefined,
        fresh: [{ channel: 'processes', count: counts.processesUnread }],
        broke: counts.processesSignInExpired.map(signInExpiredTitle),
        rollup: false,
      })
    }
    case 'app': {
      const { running, waiting, failed, unread, finished, signInExpired } = counts.appRuns
      if (running + waiting + failed + unread + finished + signInExpired.length > 0) {
        return appRunsIndicator(counts, viewing)
      }
      const fresh = [{ channel: 'activity' as const, count: counts.appUnread }]
      if (viewing) return navRowIndicator({ parts: [], fresh, rollup: false })
      return navRowIndicator({
        parts: [{ channel: 'activity', count: counts.activityUnseen }],
        running: counts.activityWorking ? 'activity' : undefined,
        paused: counts.activityPaused,
        fresh,
        rollup: false,
      })
    }
    default:
      return { kind: 'none' }
  }
}

/**
 * The App row in the Template view while the project's runs have something to
 * say. What needs the person and what works shows even while the App is open;
 * what finished is news until then. In words it is all the app's own work. Pure.
 */
function appRunsIndicator(counts: BadgeCounts, viewing: boolean): NavRowIndicator {
  const { appRuns: runs } = counts
  const needs = runs.waiting + runs.failed
  const results = viewing ? 0 : runs.finished + counts.activityUnseen
  const working = runs.running > 0 || (!viewing && counts.activityWorking)
  const indicator = navRowIndicator({
    parts:
      needs > 0
        ? [{ channel: runs.failed > 0 ? 'failed' : 'processes', count: needs }]
        : [{ channel: 'activity', count: results }],
    running: working ? 'activity' : undefined,
    paused: !viewing && counts.activityPaused,
    fresh: [{ channel: 'activity', count: counts.appUnread + runs.unread }],
    broke: runs.signInExpired.map(signInExpiredTitle),
    rollup: false,
  })
  if (indicator.kind !== 'ink') return indicator
  const title = [
    ...runs.signInExpired.map(signInExpiredTitle),
    ...(runs.failed > 0 ? [APP_RUNS_COPY.failed] : []),
    ...(runs.waiting > 0 ? [APP_RUNS_COPY.needsYou] : []),
    ...(needs === 0 && results > 0 ? [APP_RUNS_COPY.finished] : []),
    ...(working ? [APP_RUNS_COPY.working] : []),
  ].join(' · ')
  return { ...indicator, title }
}

/**
 * A per-group tab row. Chat counts the GROUP's own chats, so reading the group
 * chat clears it; `expiredSignIns` names the expired sign-ins those chats use.
 * Processes counts the group runs waiting at their one sign-off (`signOffs`).
 * Tickets counts the updates its watched Slack thread brought that wait for the
 * person (`reviewOffers`). Deployment counts its projects' deployments that wait
 * on the person (`deploymentsWaiting`).
 */
export function groupTabIndicator(
  tab: GroupTabKey,
  groupChats: BadgeState['chat_messages'],
  expiredSignIns: readonly string[] = [],
  signOffs = 0,
  reviewOffers = 0,
  deploymentsWaiting = 0,
): NavRowIndicator {
  if (tab === 'chat') return chatTabIndicator(groupChats, expiredSignIns)
  if (tab === 'deployment') return deploymentTabIndicator(deploymentsWaiting)
  if (tab === 'tickets' && reviewOffers > 0) {
    return {
      kind: 'ink',
      badge: { parts: [{ channel: REVIEW_OFFERS_CHANNEL, count: reviewOffers }], rollup: false },
      title: REVIEW_OFFER_TEXT.badge(reviewOffers),
    }
  }
  if (tab === 'processes') {
    return navRowIndicator({ parts: [{ channel: 'processes', count: signOffs }], rollup: false })
  }
  return { kind: 'none' }
}

/** The Loop row: one while the project's loop needs the person, moving while it works by itself, still while it waits. */
function loopTabIndicator(loop: GoalLoopNavState): NavRowIndicator {
  if (!loop) return { kind: 'none' }
  const title = loop.line ?? GOAL_LOOP_COPY.nav[loop.state]
  if (loop.state === 'waiting') return { kind: 'paused', title }
  const badge =
    loop.state === 'needs'
      ? { parts: [{ channel: 'processes' as const, count: 1 }] }
      : { parts: [], running: 'processes' as const }
  return { kind: 'ink', badge: { ...badge, rollup: false }, title }
}

/** The Deployment row: the deployments that wait on the person, in the needs-you count. */
function deploymentTabIndicator(waiting: number): NavRowIndicator {
  if (waiting <= 0) return { kind: 'none' }
  return {
    kind: 'ink',
    badge: { parts: [{ channel: 'processes', count: waiting }], rollup: false },
    title: DEPLOYMENT_NEEDS_YOU_TITLE(waiting),
  }
}

function chatTabIndicator(
  chats: BadgeState['chat_messages'],
  expiredSignIns: readonly string[],
): NavRowIndicator {
  return navRowIndicator({
    parts: [{ channel: 'chat', count: chats.waiting }],
    running: chats.thinking ? 'chat' : undefined,
    fresh: [{ channel: 'chat', count: chats.unread }],
    broke: expiredSignIns.map(signInExpiredTitle),
    rollup: false,
  })
}
