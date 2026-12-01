import { useState } from 'react'
import { Text, View } from 'react-native'
import type { ProcessRun } from 'thefactory-tools/types'

import {
  PROCESS_RUN_GROUP_STORY_COPY,
  launchGroupStoryOptions,
  processRunGroupStoryStep,
  useGroupStories,
} from '../../../headless'
import { nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { Button } from '../../primitives/Button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../primitives/Select'

export type RunGroupStoryAttachProps = {
  run: ProcessRun
  /** Attach the group story; resolves `false` when it was refused. */
  onAttach: (groupStoryId: string) => Promise<boolean>
}

/** Native peer of web's `RunGroupStoryAttach`: attach a group story to a run stopped for want of one. */
export default function RunGroupStoryAttach({ run, onAttach }: RunGroupStoryAttachProps) {
  const { theme, status } = useNativeTheme()
  const step = processRunGroupStoryStep(run)
  const { stories, isLoaded } = useGroupStories(
    step && run.scope.kind === 'group' ? run.scope.groupId : undefined,
  )
  const [picked, setPicked] = useState<string | undefined>()
  const [attached, setAttached] = useState<string | undefined>()
  if (!step) return null
  const options = launchGroupStoryOptions(stories)
  const attach = () => {
    const option = options.find((o) => o.id === picked)
    if (!option) return
    setAttached(option.label)
    void onAttach(option.id).then((done) => {
      if (!done) setAttached(undefined)
    })
  }
  return (
    <View
      style={{
        marginHorizontal: nativeSpace[3],
        marginTop: nativeSpace[3],
        padding: nativeSpace[3],
        gap: nativeSpace[2],
        borderRadius: nativeRadii[3],
        borderWidth: 1,
        borderColor: status.review.softBorder,
        backgroundColor: status.review.softBg,
      }}
    >
      <Text style={{ fontSize: 13, fontWeight: '600', color: theme.text.primary }}>
        {PROCESS_RUN_GROUP_STORY_COPY.title}
      </Text>
      {attached ? (
        <Text style={{ fontSize: 12, color: theme.text.secondary }}>
          {PROCESS_RUN_GROUP_STORY_COPY.attached(attached)}
        </Text>
      ) : (
        <>
          <Text style={{ fontSize: 12, color: theme.text.secondary }}>
            {PROCESS_RUN_GROUP_STORY_COPY.body(step.name)}
          </Text>
          {isLoaded && options.length === 0 ? (
            <Text style={{ fontSize: 12, color: theme.text.muted }}>
              {PROCESS_RUN_GROUP_STORY_COPY.none}
            </Text>
          ) : (
            <>
              <Select {...(picked ? { value: picked } : {})} onValueChange={setPicked}>
                <SelectTrigger>
                  <SelectValue placeholder={PROCESS_RUN_GROUP_STORY_COPY.placeholder} />
                </SelectTrigger>
                <SelectContent>
                  {options.map((option) => (
                    <SelectItem key={option.id} value={option.id}>
                      {`${option.label} · ${option.detail}`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button size="sm" variant="primary" disabled={!picked} onPress={attach}>
                {PROCESS_RUN_GROUP_STORY_COPY.attach}
              </Button>
            </>
          )}
        </>
      )}
    </View>
  )
}
