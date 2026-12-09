import type { Feature } from 'thefactory-tools/types'

/** A group story part's moved features, in its story's order: one line each on its card. Pure. */
export function groupStoryPartMovedFeatures(part: {
  features: ReadonlyArray<Pick<Feature, 'id' | 'title' | 'status'>>
}): Array<Pick<Feature, 'id' | 'title'>> {
  return part.features.filter((f) => f.status === 'moved').map(({ id, title }) => ({ id, title }))
}
