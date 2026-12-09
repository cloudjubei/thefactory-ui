import type { ReferenceDescription, ReferenceTarget } from 'thefactory-tools/types'

/** The made-up project and group the scenes' chat is in. */
export const MADE_PROJECT_ID = 'web'
export const MADE_GROUP_ID = 'g-acme'

const DRAFT_HTML = `<!doctype html>
<html>
  <head>
    <script type="application/json" id="design-cases">
      { "choose": { "density": ["compact", "roomy"] }, "variants": { "mode": ["light", "dark"] } }
    </script>
  </head>
  <body><main class="builder">…</main></body>
</html>`

/** A draft written whole, choosing between two densities, each light and dark. */
export const DRAFT_ARGS = {
  appId: 'a-web',
  title: 'Army builder — density',
  screenName: 'Army builder',
  html: DRAFT_HTML,
  why: 'The builder is the screen the ticket names.',
}

/** What the draft made: one proposal per density. */
export const DRAFT_RESULT = [
  {
    id: 'p-compact',
    title: 'Army builder — density · Compact',
    status: 'open',
    entries: [
      { id: 'e1', screen: 'Army builder', variant: 'Light' },
      { id: 'e2', screen: 'Army builder', variant: 'Dark' },
    ],
  },
  {
    id: 'p-roomy',
    title: 'Army builder — density · Roomy',
    status: 'open',
    entries: [
      { id: 'e3', screen: 'Army builder', variant: 'Light' },
      { id: 'e4', screen: 'Army builder', variant: 'Dark' },
    ],
  },
]

/** Images proposed for two screens. */
export const PROPOSE_ARGS = {
  appId: 'a-web',
  title: 'Faction chips on setup',
  entries: [
    { screenName: 'Army setup', stateName: 'Army loaded', path: 'shots/setup.png' },
    { screenName: 'Roster', stateName: 'Default', path: 'shots/roster.png' },
  ],
}

export const PROPOSE_RESULT = {
  id: 'p-chips',
  title: 'Faction chips on setup',
  status: 'open',
  entries: [
    { id: 'e5', screen: 'Army setup', variant: 'Light' },
    { id: 'e6', screen: 'Roster', variant: 'Light' },
  ],
}

/** The person's choice, made by the agent for them. */
export const CHOOSE_ARGS = { proposalId: 'p-roomy' }
export const CHOOSE_RESULT = {
  id: 'p-roomy',
  title: 'Army builder — density · Roomy',
  status: 'accepted',
  entries: [{ id: 'e3', target: { screenId: 's-builder' } }],
}

export const STORY_ARGS = {
  input: { title: 'Hot-seat play', description: 'Two players, one device.' },
}
export const STORY_RESULT = {
  done: 'Added the story.',
  storyId: 's-21',
  story: { id: 's-21', title: 'Hot-seat play', status: 'pending' },
}

export const FEATURE_ARGS = {
  storyId: 's-21',
  featureInput: { title: 'Cover screen between turns' },
}
export const FEATURE_RESULT = {
  done: 'Added the feature.',
  storyId: 's-21',
  story: { id: 's-21', title: 'Hot-seat play', status: 'pending' },
  feature: { id: 'f-3', title: 'Cover screen between turns', status: 'pending' },
}

export const GROUP_STORY_ARGS = { title: 'Renew sessions before uploads' }
export const GROUP_STORY_RESULT = {
  groupStoryId: 'gs-7',
  groupId: MADE_GROUP_ID,
  title: 'Renew sessions before uploads',
  parts: [],
}

/** An agent's message naming what it made, by the app's own addresses. */
export const MADE_LINKS_MESSAGE = [
  'Proposed two densities: [Compact](/projects/web/design?proposal=p-compact) and [Roomy](/projects/web/design?proposal=p-roomy).',
  '',
  'The work is in [the story](/projects/web/stories/s-21), its [cover screen](/projects/web/stories/s-21/features/f-3), and the [group story](/groups/g-acme/stories/gs-7).',
].join('\n')

/** The story, feature and proposals the scenes' chips name, as the app would read them. */
const NAMED: Record<string, ReferenceDescription> = {
  's-21': {
    kind: 'story',
    label: '#21',
    title: 'Hot-seat play',
    status: 'pending',
    link: { kind: 'story', projectId: MADE_PROJECT_ID, storyId: 's-21' },
  },
  'f-3': {
    kind: 'feature',
    label: '#21.3',
    title: 'Cover screen between turns',
    status: 'pending',
    link: { kind: 'feature', projectId: MADE_PROJECT_ID, storyId: 's-21', featureId: 'f-3' },
  },
}

/** The proposals' titles and screens, as the design would have them. */
export const KNOWN_PROPOSALS: Record<string, { title: string; screen: string }> = {
  'p-compact': { title: 'Army builder — density · Compact', screen: 'Army builder' },
  'p-roomy': { title: 'Army builder — density · Roomy', screen: 'Army builder' },
}

/** What a story or feature reference reads as, or `undefined` for anything else. */
export function namedReference(target: ReferenceTarget): ReferenceDescription | undefined {
  if (target.type === 'reference') {
    const ref = target.reference
    if (ref.kind === 'feature') return NAMED[ref.featureId]
    if (ref.kind === 'story') return NAMED[ref.storyId]
    return undefined
  }
  if (target.type !== 'link') return undefined
  const link = target.link
  if (link.kind === 'feature') return NAMED[link.featureId]
  if (link.kind === 'story') return NAMED[link.storyId]
  return undefined
}

/** The proposal a design link names, with what the design would say of it. */
export function namedProposal(
  target: ReferenceTarget,
): { proposalId: string; known: { title: string; screen: string } } | undefined {
  if (target.type !== 'link' || target.link.kind !== 'design' || !target.link.proposalId) {
    return undefined
  }
  const known = KNOWN_PROPOSALS[target.link.proposalId]
  return known ? { proposalId: target.link.proposalId, known } : undefined
}
