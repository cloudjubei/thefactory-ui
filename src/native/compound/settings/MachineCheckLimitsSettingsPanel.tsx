import { useMachineCheckLimits } from '../../../headless/hooks/useMachineCheckLimits'
import MachineCheckLimitsPanel from './MachineCheckLimitsPanel'

/** Settings › Checks on this machine on mobile, read and saved for the whole machine. */
export default function MachineCheckLimitsSettingsPanel() {
  return <MachineCheckLimitsPanel {...useMachineCheckLimits()} />
}
