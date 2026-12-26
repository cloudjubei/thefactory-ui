import { useEffect, useRef, useState } from 'react'
import { useScopeMemory } from 'thefactory-ui/headless'
import { ModelChip } from '../../src/native/compound/ModelChip'
import SupervisorSheet from '../../src/native/compound/supervisor/SupervisorSheet'
import { OnFixtures } from '../scenes/onFixtures'
import {
  SCOPE_MEMORY_SCENE_NOW,
  SCOPE_MEMORY_SCOPE,
  actScopeMemory,
  scopeMemoryCase,
  scopeMemoryRoutes,
  type ScopeMemoryCase,
} from '../scenes/scopeMemoryFixtures'
import { boardLaunchChipProps, useBoardDrawer } from '../scenes/supervisorQueueFixtures'
import type { NativeView } from './views'

const noop = () => {}

function Sheet({ which }: { which: ScopeMemoryCase }) {
  const { supervisor, queue, managerDefaults, scopeName } = useBoardDrawer('asks')
  const memory = useScopeMemory(SCOPE_MEMORY_SCOPE, { now: SCOPE_MEMORY_SCENE_NOW })
  const [open, setOpen] = useState(true)
  const acted = useRef(false)
  const read = memory.view !== undefined
  useEffect(() => {
    if (!read || acted.current) return
    acted.current = true
    actScopeMemory(memory, which)
  }, [read, memory, which])
  return (
    <SupervisorSheet
      isOpen={open}
      onClose={() => setOpen(false)}
      supervisor={supervisor}
      queue={queue}
      managerDefaults={managerDefaults}
      scopeName={scopeName}
      memory={memory}
      initialTab="memory"
      onOpenRun={noop}
      onAnswer={noop}
      onOpenWork={noop}
      renderModelChip={(slot) => <ModelChip {...boardLaunchChipProps(slot)} />}
    />
  )
}

/** The supervisor sheet on its Memory tab, on the scope memory routes in the page, the state's changes made. */
function Memory({ which }: { which: ScopeMemoryCase }) {
  const [routes] = useState(() => scopeMemoryRoutes(which))
  return (
    <OnFixtures routes={routes}>
      <Sheet which={which} />
    </OnFixtures>
  )
}

export const SCOPE_MEMORY_VIEWS: readonly NativeView[] = [
  {
    id: 'supervisor-memory',
    title:
      'Supervisor sheet: Memory (?state=normal|folded|empty|near-cap|full|changed-meanwhile|editing|put-back|already-kept, ?theme=dark)',
    render: (address) => {
      const which = scopeMemoryCase(address.get('state'))
      return <Memory key={which} which={which} />
    },
  },
]
