import type { ReactNode } from 'react'
import { Text, View } from 'react-native'
import { oneShotStartView } from '../../../headless/utils/oneShotStart'
import type { OneShotProcess } from '../../../headless/utils/oneShotStartTypes'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import ToolAskCard from './ToolAskCard'

export type OneShotStartCardProps = {
  process: OneShotProcess
  /** The model the run works on, as the host's own chip draws and picks it. */
  modelChip: ReactNode
  /** An agent asks for the run, rather than the person starting it. */
  byAgent?: boolean
  /** The agent's own reason. */
  why?: string
  busy: boolean
  error?: string | null
  /** Why the run cannot start as it stands. */
  problem?: string
  /** False while what the start needs is still being read. */
  ready?: boolean
  children?: ReactNode
  onStart: () => void
  onNotNow: () => void
  onLater?: () => void
}

/**
 * Native peer of the web `OneShotStartCard`: what a one-shot process does, the model it runs
 * on, Start and Not now. Purely presentational.
 */
export default function OneShotStartCard({
  process,
  modelChip,
  byAgent,
  why,
  busy,
  error,
  problem,
  ready,
  children,
  onStart,
  onNotNow,
  onLater,
}: OneShotStartCardProps) {
  const { theme } = useNativeTheme()
  return (
    <ToolAskCard
      view={oneShotStartView(process, {
        ...(byAgent ? { byAgent } : {}),
        ...(why ? { why } : {}),
      })}
      busy={busy}
      {...(error !== undefined ? { error } : {})}
      {...(problem !== undefined ? { problem } : {})}
      {...(ready !== undefined ? { ready } : {})}
      onApprove={onStart}
      onDeny={onNotNow}
      {...(onLater ? { onLater } : {})}
    >
      {process.description ? (
        <Text style={{ fontSize: 13, lineHeight: 19, color: theme.text.secondary }}>
          {process.description}
        </Text>
      ) : null}
      {children}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{modelChip}</View>
    </ToolAskCard>
  )
}
