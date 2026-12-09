import { machineCheckLimitsView } from '../../src/headless/utils/machineCheckLimits'
import MachineCheckLimitsPanel from '../../src/web/compound/settings/MachineCheckLimitsPanel'
import type { Scene } from '../showcase/types'
import {
  MACHINE_CHECK_LIMITS_STATES,
  type MachineCheckLimitsSceneState,
} from './machineCheckLimitsFixtures'

const noop = () => {}

function panel({ state }: MachineCheckLimitsSceneState) {
  return (
    <MachineCheckLimitsPanel
      {...machineCheckLimitsView(state)}
      onChange={noop}
      onSave={noop}
      onReset={noop}
    />
  )
}

export const MACHINE_CHECK_LIMITS_SCENES: Scene[] = [
  {
    id: 'machine-check-limits',
    title: 'Checks on this machine',
    component: 'MachineCheckLimitsPanel',
    group: 'Settings',
    description:
      'Settings’ machine-wide check limits, the same on web, desktop and mobile: how many heavy checks run at once, the memory tests share, when the machine counts as busy and how long a check waits for it (entered in minutes), and how far time limits stretch. Each row has a short label with its unit, one plain line on what it does, where the value comes from (Yours, from the server’s environment, or Default, with the default beside anything else) and Clear mine for a value saved here, which drops it so the server’s environment or the default applies again. A value is checked before it is sent; Save shows the new value at once and goes back, naming the limit and the reason, when the server refuses it.',
    states: MACHINE_CHECK_LIMITS_STATES.map((state) => ({
      id: state.id,
      title: state.title,
      description: state.description,
      render: () => panel(state),
    })),
  },
]
