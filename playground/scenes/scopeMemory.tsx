import { useState } from 'react'
import { useScopeMemory } from 'thefactory-ui/headless'
import { ModelChip, SupervisorDrawer } from 'thefactory-ui/web'
import type { Scene } from '../showcase/types'
import { Acted, OnFixtures } from './onFixtures'
import {
  SCOPE_MEMORY_CASES,
  SCOPE_MEMORY_SCENE_NOW,
  SCOPE_MEMORY_SCOPE,
  SCOPE_MEMORY_STEPS,
  scopeMemoryCase,
  scopeMemoryRoutes,
  type ScopeMemoryCase,
} from './scopeMemoryFixtures'
import { boardLaunchChipProps, useBoardDrawer } from './supervisorQueueFixtures'

const noop = () => {}

function Drawer() {
  const { supervisor, queue, managerDefaults, scopeName } = useBoardDrawer('asks')
  const memory = useScopeMemory(SCOPE_MEMORY_SCOPE, { now: SCOPE_MEMORY_SCENE_NOW })
  return (
    <SupervisorDrawer
      supervisor={supervisor}
      queue={queue}
      managerDefaults={managerDefaults}
      scopeName={scopeName}
      memory={memory}
      initialTab="memory"
      onClose={noop}
      onOpenRun={noop}
      onAnswer={noop}
      onOpenWork={noop}
      renderModelChip={(slot) => <ModelChip {...boardLaunchChipProps(slot)} />}
    />
  )
}

/** The supervisor drawer on its Memory tab, on the scope memory routes in the page, the state's presses made. */
function Memory({ which }: { which: ScopeMemoryCase }) {
  const [routes] = useState(() => scopeMemoryRoutes(which))
  const phone = which === 'phone'
  return (
    <div className={which === 'dark' ? 'dark bg-(--surface-base) p-4' : undefined}>
      <div
        className={`overflow-hidden border border-(--border-subtle) bg-(--surface-raised) ${
          phone ? 'h-[844px] w-[390px] rounded-[20px]' : 'h-[860px] w-[440px] rounded-lg'
        } max-w-full`}
      >
        <OnFixtures key={which} routes={routes}>
          <Acted steps={SCOPE_MEMORY_STEPS[which]}>
            <Drawer />
          </Acted>
        </OnFixtures>
      </div>
    </div>
  )
}

export const SCOPE_MEMORY_SCENES: Scene[] = [
  {
    id: 'supervisor-memory',
    title: 'Supervisor drawer: Memory',
    component: 'SupervisorDrawer · SupervisorMemoryList · useScopeMemory · scopeMemoryView',
    group: 'Process',
    description:
      'The Memory tab of a scope’s supervisor drawer (project, group or the Overseer), after Asks, Queue and What it did, counting its entries: “What runs here keep in mind. Yours always stay.” Three sections in the order a run’s manager is briefed — Decisions (blue), Known faults (neutral; red stays for stops), To watch (amber) — each heading a button with its chevron and count that folds it; a section stays open while the person writes in it. A row reads its words, then who wrote it (You, Manager, Supervisor), “Seen n×” past once and when it was last reported, with Open stop when it came from a stop; edit and remove sit beside it. + Add at the end of each section adds that kind in place: kind chips, “One line, plain words”, Save or Add, Cancel and n / 240. Every change shows at once and is saved behind it; a removal says “Removed. Undo”, and an entry put back is the person’s from then on; an entry that is already kept is counted on the one that says it; what shows is what the save keeps, so nothing changes when it answers; a save refused because a manager or the supervisor added meanwhile is made again on the new memory and saved, saying nothing was lost. From 36 entries it says it is nearly full; at 40 it adds nothing.',
    states: SCOPE_MEMORY_CASES.map((item) => ({
      id: item.id,
      title: item.label,
      description: item.note,
      render: () => <Memory key={item.id} which={item.id} />,
    })),
    controls: [
      {
        id: 'case',
        label: 'Memory',
        kind: 'choice',
        options: SCOPE_MEMORY_CASES.map(({ id, label }) => ({ id, label })),
        default: 'normal',
      },
    ],
    play: (values) => {
      const which = scopeMemoryCase(values.case)
      return <Memory key={which} which={which} />
    },
  },
]
