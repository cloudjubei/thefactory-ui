import type { ReactNode } from 'react'
import type { ReferenceTarget } from 'thefactory-tools/types'
import { ChatActionsProvider, type ChatActions } from 'thefactory-ui/headless'
import { ToolCallCard } from 'thefactory-ui/web'
import Markdown from '../../src/web/compound/Markdown'
import ReferenceChip from '../../src/web/compound/chips/ReferenceChip'
import DesignProposalChip from '../../src/web/compound/design/DesignProposalChip'
import DesignProposalToolPreview from '../../src/web/compound/chat/toolPreviews/DesignProposalToolPreview'
import type { Scene } from '../showcase/types'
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
} from './chatMadeLinksFixtures'

const noop = () => {}

/** The chat's chips, on fake data: the story and feature as the app names them, the proposals as the design would. */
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

const page = (node: ReactNode) => (
  <ChatActionsProvider value={CHAT}>
    <div className="flex w-[640px] max-w-full flex-col gap-3 p-4">{node}</div>
  </ChatActionsProvider>
)

function Row({
  name,
  args,
  result,
  resultType,
}: {
  name: string
  args: Record<string, unknown>
  result?: unknown
  resultType: string
}) {
  return (
    <ToolCallCard
      toolCall={{ toolCallId: `t-${name}`, name, arguments: args }}
      result={result}
      resultType={resultType}
    />
  )
}

function Hover(props: { name: string; args: unknown; result?: unknown; resultType: string }) {
  return (
    <div className="w-[420px] rounded-md border border-(--border-subtle) bg-(--surface-raised) p-3 shadow-sm">
      <DesignProposalToolPreview {...props} result={props.result} />
    </div>
  )
}

export const CHAT_MADE_LINKS_SCENES: Scene[] = [
  {
    id: 'chat-made-links',
    title: 'What a call made, opened from the chat',
    component: 'ChatMadeItems + DesignProposalChip + GroupStoryLinkChip',
    group: 'Chat',
    description:
      'A design proposal, story, feature or group story a tool call made shows as a chip on its row once it succeeded, and an in-app link an agent writes to one reads as the same chip. A design call’s hover says what it proposes in words, never its HTML.',
    states: [
      {
        id: 'draft-running',
        title: 'A draft on its way: named by its title',
        render: () =>
          page(<Row name="proposeDesignDraft" args={DRAFT_ARGS} resultType="running" />),
      },
      {
        id: 'draft-asking-hover',
        title: 'A draft’s hover before it runs: title, screen, choices, variants',
        render: () =>
          page(
            <Hover name="proposeDesignDraft" args={DRAFT_ARGS} resultType="require_confirmation" />,
          ),
      },
      {
        id: 'draft-made',
        title: 'A draft made: a chip per choice on its row',
        render: () =>
          page(
            <Row
              name="proposeDesignDraft"
              args={DRAFT_ARGS}
              result={DRAFT_RESULT}
              resultType="success"
            />,
          ),
      },
      {
        id: 'draft-made-hover',
        title: 'A draft made: its hover',
        render: () =>
          page(
            <Hover
              name="proposeDesignDraft"
              args={DRAFT_ARGS}
              result={DRAFT_RESULT}
              resultType="success"
            />,
          ),
      },
      {
        id: 'images-made',
        title: 'Images proposed for two screens',
        render: () =>
          page(
            <>
              <Row
                name="proposeDesign"
                args={PROPOSE_ARGS}
                result={PROPOSE_RESULT}
                resultType="success"
              />
              <Hover
                name="proposeDesign"
                args={PROPOSE_ARGS}
                result={PROPOSE_RESULT}
                resultType="success"
              />
            </>,
          ),
      },
      {
        id: 'decided',
        title: 'A proposal chosen: the chip names it',
        render: () =>
          page(
            <>
              <Row
                name="mcp__thefactory__chooseDesignProposal"
                args={CHOOSE_ARGS}
                result={CHOOSE_RESULT}
                resultType="success"
              />
              <Hover
                name="chooseDesignProposal"
                args={CHOOSE_ARGS}
                result={CHOOSE_RESULT}
                resultType="success"
              />
            </>,
          ),
      },
      {
        id: 'story-feature-made',
        title: 'A story and a feature added',
        render: () =>
          page(
            <>
              <Row name="addStory" args={STORY_ARGS} result={STORY_RESULT} resultType="success" />
              <Row
                name="addFeature"
                args={FEATURE_ARGS}
                result={FEATURE_RESULT}
                resultType="success"
              />
            </>,
          ),
      },
      {
        id: 'group-story-made',
        title: 'A group story created',
        render: () =>
          page(
            <Row
              name="createGroupStory"
              args={GROUP_STORY_ARGS}
              result={GROUP_STORY_RESULT}
              resultType="success"
            />,
          ),
      },
      {
        id: 'refused',
        title: 'Refused: no chip',
        render: () =>
          page(
            <Row
              name="proposeDesignDraft"
              args={DRAFT_ARGS}
              result={{ error: 'No app a-web in this project’s design.' }}
              resultType="errored"
            />,
          ),
      },
      {
        id: 'message-links',
        title: 'Links in a message read as the chips',
        render: () =>
          page(
            <div className="rounded-lg border border-(--border-subtle) p-3 text-sm">
              <Markdown text={MADE_LINKS_MESSAGE} renderReference={renderReference} />
            </div>,
          ),
      },
    ],
  },
]
