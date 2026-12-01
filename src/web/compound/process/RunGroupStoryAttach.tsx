import { useState } from 'react'
import type { ProcessRun } from 'thefactory-tools/types'

import {
  PROCESS_RUN_GROUP_STORY_COPY,
  launchGroupStoryOptions,
  processRunGroupStoryStep,
  useGroupStories,
} from '../../../headless'
import { Button } from '../../primitives/Button'
import { NativeSelect } from '../../primitives/NativeSelect'

export type RunGroupStoryAttachProps = {
  run: ProcessRun
  /** Attach the group story; resolves `false` when it was refused. */
  onAttach: (groupStoryId: string) => Promise<boolean>
}

/**
 * The card on a group's run stopped on its legs step for want of a group
 * story: pick one of the group's and attach it, and the step runs again. It
 * says so the moment Attach is pressed, and goes back if it was refused.
 * Nothing on any other run. Native peer: `native/compound/process/RunGroupStoryAttach`.
 */
export default function RunGroupStoryAttach({ run, onAttach }: RunGroupStoryAttachProps) {
  const step = processRunGroupStoryStep(run)
  const { stories, isLoaded } = useGroupStories(
    step && run.scope.kind === 'group' ? run.scope.groupId : undefined,
  )
  const [picked, setPicked] = useState<string>('')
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
    <div className="mx-3 mt-3 flex flex-col gap-2 rounded-lg border border-(--status-review-soft-border) bg-(--status-review-soft-bg) p-3">
      <span className="text-[12.5px] font-semibold text-(--text-primary)">
        {PROCESS_RUN_GROUP_STORY_COPY.title}
      </span>
      {attached ? (
        <span className="text-[12px] text-(--text-secondary)">
          {PROCESS_RUN_GROUP_STORY_COPY.attached(attached)}
        </span>
      ) : (
        <>
          <span className="text-[12px] text-(--text-secondary)">
            {PROCESS_RUN_GROUP_STORY_COPY.body(step.name)}
          </span>
          {isLoaded && options.length === 0 ? (
            <span className="text-[12px] text-(--text-muted)">
              {PROCESS_RUN_GROUP_STORY_COPY.none}
            </span>
          ) : (
            <div className="flex items-center gap-2">
              <NativeSelect size="sm" value={picked} onChange={(e) => setPicked(e.target.value)}>
                <option value="" disabled>
                  {PROCESS_RUN_GROUP_STORY_COPY.placeholder}
                </option>
                {options.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label} · {option.detail}
                  </option>
                ))}
              </NativeSelect>
              <Button size="sm" variant="primary" disabled={!picked} onClick={attach}>
                {PROCESS_RUN_GROUP_STORY_COPY.attach}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
