import type {
  ProcessManagerEvidenceLink,
  ProcessManagerFinding,
  ProcessRun,
  SupervisorFinding,
} from 'thefactory-tools/types'
import { processManagerFindingProblem, processManagerParkFinding } from 'thefactory-tools/utils'

import { STOP_FINDING_COPY } from './stopFindingConstants'
import type { StopFindingEvidenceView, StopFindingView } from './stopFindingTypes'

function evidenceView(link: ProcessManagerEvidenceLink): StopFindingEvidenceView {
  return { kind: link.kind, ref: link.ref, label: link.label ?? link.ref }
}

function withDetail(view: Omit<StopFindingView, 'detail'>, detail: string | undefined) {
  const said = detail?.trim()
  return said && said !== view.line.trim() ? { ...view, detail: said } : view
}

/** What the run's manager found on a stop, as its card shows it. Pure. */
export function stopFindingOfManager(finding: ProcessManagerFinding): StopFindingView {
  const lead = STOP_FINDING_COPY.lead[finding.kind]
  switch (finding.kind) {
    case 'act':
      return withDetail(
        { kind: 'act', source: 'manager', lead, line: finding.did, options: [], evidence: [] },
        finding.why,
      )
    case 'ask':
      return withDetail(
        {
          kind: 'ask',
          source: 'manager',
          lead,
          line: finding.question,
          readyAnswer: finding.readyAnswer,
          options: finding.options.filter((o) => o !== finding.readyAnswer),
          evidence: finding.evidence.map(evidenceView),
        },
        finding.recommendation,
      )
    case 'already-built':
      return {
        kind: 'already-built',
        source: 'manager',
        lead,
        line: finding.dropSuggestion,
        options: [],
        evidence: finding.evidence.map(evidenceView),
      }
  }
}

/** What a plan at its gate shows already built, as its card shows it. Pure. */
export function stopFindingOfPlan(
  finding: Pick<SupervisorFinding, 'summary' | 'why'>,
): StopFindingView {
  return withDetail(
    {
      kind: 'already-built',
      source: 'plan',
      lead: STOP_FINDING_COPY.lead['already-built'],
      line: finding.summary,
      options: [],
      evidence: [],
    },
    finding.why,
  )
}

/** What an ask's payload carries of what was found on its stop: the manager's finding, else the plan's; nothing else. Pure. */
export function stopFindingOfPayload(
  payload: Record<string, unknown>,
): StopFindingView | undefined {
  const finding = payload.finding
  if (processManagerFindingProblem(finding) === undefined) {
    return stopFindingOfManager(finding as ProcessManagerFinding)
  }
  const plan = (typeof finding === 'object' && finding !== null ? finding : {}) as Record<
    string,
    unknown
  >
  if (typeof plan.summary !== 'string' || !plan.summary.trim()) return undefined
  const why = typeof plan.why === 'string' ? plan.why : payload.why
  return stopFindingOfPlan({
    summary: plan.summary,
    ...(typeof why === 'string' ? { why } : {}),
  })
}

/** What the run's manager found on the stop `holder` waits at, read off the top-level run `root`. Pure. */
export function runStopFinding(
  root: Pick<ProcessRun, 'manager'>,
  holder: Pick<ProcessRun, 'id' | 'park'>,
): StopFindingView | undefined {
  const finding = processManagerParkFinding(root, holder)
  return finding ? stopFindingOfManager(finding) : undefined
}
