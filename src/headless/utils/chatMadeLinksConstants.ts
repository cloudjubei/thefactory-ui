/** The design tools whose call makes or names a proposal: each answers with the proposal, or (a draft) a list of them. */
export const DESIGN_PROPOSAL_TOOLS: readonly string[] = [
  'proposeDesign',
  'proposeDesignDraft',
  'saveDesignPlaygroundState',
  'viewDesignProposal',
  'chooseDesignProposal',
  'keepDesignProposalAsAlternative',
  'sendBackDesignProposal',
  'rejectDesignProposal',
  'reopenDesignProposal',
  'acceptDesignProposal',
]

/** The design tools that make proposals; the others decide on or look at one. */
export const DESIGN_PROPOSAL_MAKING_TOOLS: readonly string[] = [
  'proposeDesign',
  'proposeDesignDraft',
  'saveDesignPlaygroundState',
]

/** The tools that make a story, a feature and a group story. */
export const MADE_STORY_TOOL = 'addStory'
export const MADE_FEATURE_TOOL = 'addFeature'
export const MADE_GROUP_STORY_TOOL = 'createGroupStory'

/** The app's path to a group story. */
export const GROUP_STORY_PATH = /^\/groups\/([^/?#]+)\/stories\/([^/?#]+)\/?$/

/** How the chips for what a call made read. */
export const CHAT_MADE_TEXT = {
  proposal: 'Proposal',
  story: 'Story',
  feature: 'Feature',
  screen: 'Screen',
  status: 'Status',
  groupStory: 'Group story',
  openGroupStory: (title: string) => `Open the group story “${title}”`,
  made: 'Made',
  named: 'About',
  choices: 'To choose between',
  variants: 'Each drawn as',
  draftFile: 'Draft',
} as const
