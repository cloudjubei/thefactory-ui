import { Text, View } from 'react-native'
import {
  DEPLOYMENT_FIXER_STARTING,
  useDeploymentFixerTranscript,
  type DeploymentFixingView,
} from '../../../headless'
import { nativeRadii } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { TerminalOutput } from '../TerminalOutput'

export type DeploymentFixerOutputProps = {
  projectId: string
  fixing: DeploymentFixingView
}

/** Native peer of web's `DeploymentFixerOutput`: the agent fixing a step, as it works. */
export default function DeploymentFixerOutput({ projectId, fixing }: DeploymentFixerOutputProps) {
  const { theme, status } = useNativeTheme()
  const said = useDeploymentFixerTranscript(projectId, fixing.agentRunId)
  return (
    <View
      style={{
        gap: 6,
        padding: 12,
        borderWidth: 1,
        borderRadius: nativeRadii[3],
        borderColor: status.running.softBorder,
        backgroundColor: status.running.softBg,
      }}
    >
      <Text style={{ fontSize: 13, fontWeight: '600', color: theme.text.primary }}>
        {fixing.label}
      </Text>
      {said ? (
        <TerminalOutput text={said} follow />
      ) : (
        <Text style={{ fontSize: 12, color: theme.text.muted }}>{DEPLOYMENT_FIXER_STARTING}</Text>
      )}
    </View>
  )
}
