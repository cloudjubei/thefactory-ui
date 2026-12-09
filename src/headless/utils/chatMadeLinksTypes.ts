/** A design proposal a chat's tool call made or named, as far as the call says. */
export type DesignProposalMade = {
  projectId: string
  proposalId: string
  /** Its title as the call answered; the design's own wins once it is read. */
  title?: string
  /** The screens its images go on, as the call answered. */
  screen?: string
}

/** Something a finished tool call made or named, shown as a chip on its row. */
export type ChatMadeItem =
  | { kind: 'design-proposal'; proposal: DesignProposalMade }
  | { kind: 'story'; projectId: string; storyId: string }
  | { kind: 'feature'; projectId: string; storyId: string; featureId: string }
  | { kind: 'group-story'; groupId: string; groupStoryId: string; title?: string }

/** A tool call, as its row has it, and the chat it is in. */
export type ChatMadeItemsInput = {
  name: string | undefined
  args: unknown
  result: unknown
  resultType: string | undefined
  /** The chat's own project, for a call that names none. */
  projectId?: string | undefined
  /** The chat's own group, for a call that names none. */
  groupId?: string | undefined
}

/** A link to a group story in the app: `/groups/<groupId>/stories/<groupStoryId>`. */
export type GroupStoryLink = { groupId: string; groupStoryId: string }

/** The cases an HTML draft declares, by their labels: each choice a proposal, each variant an image of it. */
export type DesignDraftCases = { choices: string[]; variants: string[] }

/** A design proposal tool's call as its preview reads: what it proposes, then what it made or named. */
export type DesignProposalCallView = {
  /** The proposal's title as the call gives it. */
  title?: string
  /** The screens the call names. */
  screen?: string
  /** The file a draft or image comes from. */
  file?: string
  /** A draft's cases, when it was written whole. */
  cases?: DesignDraftCases
  /** The agent's reason. */
  why?: string
  /** True when the call makes proposals; false when it decides on or looks at one. */
  makes: boolean
  /** What it made or named, once it succeeded. */
  proposals: DesignProposalMade[]
}
