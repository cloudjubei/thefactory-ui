import { describe, expect, it } from 'vitest'
import type { ProcessRun } from 'thefactory-tools/types'

import { processGroupParentLink } from './processGroupParent'

const parent = {
  title: 'ZNR-1 across',
  plan: { steps: [{ id: 'build', name: 'Build in each project', kind: 'process' }] },
} as unknown as ProcessRun

describe('processGroupParentLink', () => {
  it('is nothing for a group run started on its own', () => {
    expect(processGroupParentLink({ groupId: 'g' }, parent)).toBeUndefined()
  })

  it('names the run and the step it carries out', () => {
    expect(
      processGroupParentLink({ groupId: 'g', parentRunId: 'r', parentStepId: 'build' }, parent),
    ).toEqual({ runId: 'r', groupId: 'g', label: 'Part of “ZNR-1 across” · Build in each project' })
  })

  it('still links while the run is not read, or its step is gone', () => {
    expect(processGroupParentLink({ groupId: 'g', parentRunId: 'r' }, undefined)).toEqual({
      runId: 'r',
      groupId: 'g',
      label: 'Part of the group’s run',
    })
    expect(
      processGroupParentLink({ groupId: 'g', parentRunId: 'r', parentStepId: 'gone' }, parent),
    ).toMatchObject({ label: 'Part of “ZNR-1 across”' })
  })
})
