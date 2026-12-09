import { describe, expect, it } from 'vitest'

import { groupStoryPartMovedFeatures } from './featureMoved'

describe('groupStoryPartMovedFeatures', () => {
  it('lists each moved feature of a part, in its story’s order', () => {
    expect(
      groupStoryPartMovedFeatures({
        features: [
          { id: 'a', title: 'Record', status: 'done' },
          { id: 'b', title: 'Trim', status: 'moved' },
          { id: 'c', title: 'Show', status: 'in_progress' },
          { id: 'd', title: 'Join', status: 'moved' },
        ],
      }),
    ).toEqual([
      { id: 'b', title: 'Trim' },
      { id: 'd', title: 'Join' },
    ])
  })

  it('lists nothing for a part with no moved feature, or none read', () => {
    expect(
      groupStoryPartMovedFeatures({ features: [{ id: 'a', title: 'Record', status: 'deferred' }] }),
    ).toEqual([])
    expect(groupStoryPartMovedFeatures({ features: [] })).toEqual([])
  })
})
