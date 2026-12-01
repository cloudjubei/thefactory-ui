import { Pressable, Text, View } from 'react-native'
import type { WorkScope } from 'thefactory-tools/types'

import {
  PROCESS_LAUNCH_COPY,
  useLaunchableProcesses,
  useProcessLaunchStart,
} from '../../../headless'
import { nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import Spinner from '../../primitives/Spinner'
import { IconPlay } from '../../icons'

export type ProcessLaunchRowsProps = {
  /** Where the runs start: a project, or a group. */
  scope: WorkScope
  /** Push a process's launch screen. */
  onStartRun: (processId: string) => void
}

/**
 * Native peer of web's `ProcessLaunchButton`: a row per process that starts
 * from a form, where the page is — a project or a group. The row of a launch
 * on its way spins until its run opens; a refused one says why, and opens its
 * form again.
 */
export default function ProcessLaunchRows({ scope, onStartRun }: ProcessLaunchRowsProps) {
  const { theme, status } = useNativeTheme()
  const launchable = useLaunchableProcesses(scope)
  const { pending } = useProcessLaunchStart(scope)
  return (
    <>
      {launchable.map((definition) => {
        const own = pending?.processId === definition.id ? pending : undefined
        const starting = own !== undefined && own.error === undefined
        return (
          <Pressable
            key={definition.id}
            accessibilityRole="button"
            accessibilityLabel={`${PROCESS_LAUNCH_COPY.ask}: ${definition.name}`}
            accessibilityState={{ busy: starting, disabled: starting }}
            disabled={starting}
            onPress={() => onStartRun(definition.id)}
            style={{
              gap: nativeSpace[1],
              paddingHorizontal: nativeSpace[3],
              paddingVertical: nativeSpace[2],
              borderBottomWidth: 1,
              borderBottomColor: theme.border.subtle,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[2] }}>
              <IconPlay size={14} color={theme.accent.primary} />
              <Text style={{ flex: 1, fontSize: 13, color: theme.text.primary }}>
                {definition.name}
              </Text>
              {starting ? (
                <Spinner size={14} label={PROCESS_LAUNCH_COPY.starting} />
              ) : (
                <Text style={{ fontSize: 12, color: theme.accent.primary }}>
                  {PROCESS_LAUNCH_COPY.ask}
                </Text>
              )}
            </View>
            {own?.error !== undefined ? (
              <Text style={{ paddingLeft: 22, fontSize: 12, color: status.stuck.softFg }}>
                {own.error}
              </Text>
            ) : null}
          </Pressable>
        )
      })}
    </>
  )
}
