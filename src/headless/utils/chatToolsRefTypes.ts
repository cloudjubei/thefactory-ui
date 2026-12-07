import type { Feature, GetStoryResponse } from '../api/generated'

/** A chat's story or feature in an owner's tools, as its title and header name it. */
export type ChatToolsRef = {
  /** "Acme web Tools". */
  name: string
  /** Its number in the tools' stories: `5`, or `5.2` for a feature; `?` until read. */
  ref: string
  story?: GetStoryResponse
  feature?: Feature
}
