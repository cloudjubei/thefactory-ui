import type { ReactNode } from 'react'
import { View } from 'react-native'
import type { ReferenceTarget } from 'thefactory-tools/types'
import { ChatActionsProvider, type ChatActions } from 'thefactory-ui/headless'
import Markdown from '../../src/native/compound/Markdown'
import ToolCallCard from '../../src/native/compound/chat/ToolCall/ToolCallCard'
import DesignProposalToolPreview from '../../src/native/compound/chat/toolPreviews/DesignProposalToolPreview'
import ReferenceChip from '../../src/native/compound/chips/ReferenceChip'
import DesignProposalChip from '../../src/native/compound/design/DesignProposalChip'
import {
  CHOOSE_ARGS,
  CHOOSE_RESULT,
  DRAFT_ARGS,
  DRAFT_RESULT,
  FEATURE_ARGS,
  FEATURE_RESULT,
  GROUP_STORY_ARGS,
  GROUP_STORY_RESULT,
  MADE_GROUP_ID,
  MADE_LINKS_MESSAGE,
  MADE_PROJECT_ID,
  PROPOSE_ARGS,
  PROPOSE_RESULT,
  STORY_ARGS,
  STORY_RESULT,
  namedProposal,
  namedReference,
} from '../scenes/chatMadeLinksFixtures'
import type { NativeView } from './views'

const noop = () => {}

function renderReference(target: ReferenceTarget): ReactNode | undefined {
  const proposal = namedProposal(target)
  if (proposal) {
    return (
      <DesignProposalChip
        link={{ kind: 'design', projectId: MADE_PROJECT_ID, proposalId: proposal.proposalId }}
        known={proposal.known}
        onOpen={noop}
      />
    )
  }
  const named = namedReference(target)
  return named ? <ReferenceChip description={named} onOpen={noop} /> : undefined
}

const CHAT: ChatActions = {
  openReview: noop,
  reviewTargetOf: () => undefined,
  draftMessage: noop,
  projectId: MADE_PROJECT_ID,
  groupId: MADE_GROUP_ID,
  onResourceLink: noop,
  openGroupStory: noop,
  renderReference,
}

type Call = { name: string; args: Record<string, unknown>; result?: unknown; resultType: string }

const ROWS: Record<string, Call[]> = {
  'draft-running': [{ name: 'proposeDesignDraft', args: DRAFT_ARGS, resultType: 'running' }],
  'draft-made': [
    { name: 'proposeDesignDraft', args: DRAFT_ARGS, result: DRAFT_RESULT, resultType: 'success' },
  ],
  'images-made': [
    { name: 'proposeDesign', args: PROPOSE_ARGS, result: PROPOSE_RESULT, resultType: 'success' },
  ],
  decided: [
    {
      name: 'chooseDesignProposal',
      args: CHOOSE_ARGS,
      result: CHOOSE_RESULT,
      resultType: 'success',
    },
  ],
  'story-feature-made': [
    { name: 'addStory', args: STORY_ARGS, result: STORY_RESULT, resultType: 'success' },
    { name: 'addFeature', args: FEATURE_ARGS, result: FEATURE_RESULT, resultType: 'success' },
  ],
  'group-story-made': [
    {
      name: 'createGroupStory',
      args: GROUP_STORY_ARGS,
      result: GROUP_STORY_RESULT,
      resultType: 'success',
    },
  ],
  refused: [
    {
      name: 'proposeDesignDraft',
      args: DRAFT_ARGS,
      result: { error: 'No app a-web in this project’s design.' },
      resultType: 'errored',
    },
  ],
}

const HOVERS: Record<string, Call> = {
  'draft-asking-hover': {
    name: 'proposeDesignDraft',
    args: DRAFT_ARGS,
    resultType: 'require_confirmation',
  },
  'draft-made-hover': {
    name: 'proposeDesignDraft',
    args: DRAFT_ARGS,
    result: DRAFT_RESULT,
    resultType: 'success',
  },
}

function MadeLinks({ state }: { state: string }) {
  const hover = HOVERS[state]
  const rows = ROWS[state]
  return (
    <ChatActionsProvider value={CHAT}>
      <View style={{ padding: 16, gap: 12 }}>
        {hover ? (
          <DesignProposalToolPreview
            name={hover.name}
            args={hover.args}
            result={hover.result}
            resultType={hover.resultType}
          />
        ) : rows ? (
          rows.map((call) => (
            <ToolCallCard
              key={call.name}
              toolCall={{ toolCallId: `t-${call.name}`, name: call.name, arguments: call.args }}
              result={call.result}
              resultType={call.resultType}
            />
          ))
        ) : (
          <Markdown text={MADE_LINKS_MESSAGE} renderReference={renderReference} />
        )}
      </View>
    </ChatActionsProvider>
  )
}

/**
 * What a tool call made, opened from the chat, on a phone (`?state=draft-running`,
 * `draft-asking-hover`, `draft-made`, `draft-made-hover`, `images-made`,
 * `decided`, `story-feature-made`, `group-story-made`, `refused` or
 * `message-links`). Fixed sample data: no design or story is read.
 */
export const CHAT_MADE_LINKS_VIEWS: NativeView[] = [
  {
    id: 'chat-made-links',
    title: 'What a call made, opened from the chat',
    render: (address) => <MadeLinks state={address.get('state') ?? 'draft-made'} />,
  },
]
