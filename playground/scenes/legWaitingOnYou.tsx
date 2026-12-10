import type { ProcessRun } from 'thefactory-tools/types'
import { processGroupLegRows } from 'thefactory-ui/headless'
import {
  LegWaitingOnYou,
  ProcessGroupLegCard,
} from '../../src/web/compound/process/ProcessGroupPipeline'
import type { Scene } from '../showcase/types'
import {
  LEG_JUST_PARKED_RUNS,
  LEG_WAITING_GROUP,
  LEG_WAITING_NOW,
  LEG_WAITING_RUNS,
} from './legWaitingOnYouFixtures'

const noop = () => undefined

function Legs({ runs }: { runs: Record<string, Pick<ProcessRun, 'status' | 'park'>> }) {
  return (
    <div className="grid max-w-[720px] gap-2 bg-(--surface-base) p-4 sm:grid-cols-2">
      {processGroupLegRows(LEG_WAITING_GROUP)
        .flat()
        .map((row) => (
          <ProcessGroupLegCard
            key={row.leg.id}
            row={row}
            delivery={undefined}
            now={LEG_WAITING_NOW}
            onOpen={noop}
            onMarkLanded={noop}
            waitingOnYou={
              <LegWaitingOnYou
                leg={row.leg}
                run={row.leg.runId ? runs[row.leg.runId] : undefined}
                now={LEG_WAITING_NOW}
                tone={row.tone}
              />
            }
          />
        ))}
    </div>
  )
}

export const LEG_WAITING_ON_YOU_SCENES: Scene[] = [
  {
    id: 'group-leg-waiting-on-you',
    title: 'A parked leg says how long it has waited',
    component: 'ProcessGroupLegCard · LegWaitingOnYou',
    group: 'Process',
    description:
      'A leg’s work time stops while it is parked, so a leg waiting for hours would read as a few minutes. A leg that needs the person says “Waiting on you · 13h” beside its work time, in its needs-you tone, counted from when its run stopped; a running leg’s row is unchanged.',
    states: [
      {
        id: 'long-parked',
        title: 'Parked for 13 hours',
        description:
          'shop-api: “Waiting on you · 13h” then its 5 minutes of work. shop-web, still running, shows only its work time.',
        render: () => <Legs runs={LEG_WAITING_RUNS} />,
      },
      {
        id: 'just-parked',
        title: 'Parked a few minutes ago',
        description: 'The same leg four minutes after it stopped: “Waiting on you · 4m”.',
        render: () => <Legs runs={LEG_JUST_PARKED_RUNS} />,
      },
    ],
  },
]
