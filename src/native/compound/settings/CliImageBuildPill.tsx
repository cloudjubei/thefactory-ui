import { Text, View } from 'react-native'

import { useBuildElapsed } from '../../../headless/hooks/useBuildElapsed'
import { CLI_AGENT_CARD_TEXT } from '../../../headless/utils/cliAgentCardConstants'
import { CLI_IMAGE_BUILD_UPDATING } from '../../../headless/utils/cliImageViewConstants'
import type { CliImageBuild } from '../../../headless/utils/cliImageViewTypes'
import { nativeRadii } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import Spinner from '../../primitives/Spinner'

export type CliImageBuildPillProps = {
  cliName: string
  update: CliImageBuild
  /** Epoch ms the running time is read against; the clock's when left out. */
  now?: number
}

/** Native peer of web's `CliImageBuildPill`: a build that runs, and for how long. */
export function CliImageBuildPill({ cliName, update, now }: CliImageBuildPillProps) {
  const { theme } = useNativeTheme()
  const elapsed = useBuildElapsed(update.startedAt, now)
  return (
    <View
      accessible
      accessibilityLabel={CLI_IMAGE_BUILD_UPDATING}
      accessibilityHint={CLI_AGENT_CARD_TEXT.updatingTo(cliName, update.targetVersion)}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        minHeight: 30,
        paddingHorizontal: 10,
        borderWidth: 1,
        borderColor: theme.border.default,
        borderRadius: nativeRadii[2],
        backgroundColor: theme.surface.muted,
      }}
    >
      <Spinner size={14} />
      <Text style={{ fontSize: 12, fontWeight: '500', color: theme.text.primary }}>
        {CLI_IMAGE_BUILD_UPDATING}
      </Text>
      <Text style={{ fontSize: 12, fontVariant: ['tabular-nums'], color: theme.text.secondary }}>
        {elapsed}
      </Text>
    </View>
  )
}
