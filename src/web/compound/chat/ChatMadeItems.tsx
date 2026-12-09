import { useMemo, type ReactNode } from 'react'
import type { ReferenceTarget, ResourceLink } from 'thefactory-tools/types'
import {
  CHAT_MADE_TEXT,
  chatMadeItems,
  useChatActions,
  useReferenceRendering,
  type ChatMadeItem,
} from '../../../headless'
import ReferenceChip from '../chips/ReferenceChip'
import GroupStoryLinkChip from '../chips/GroupStoryLinkChip'
import DesignProposalChip from '../design/DesignProposalChip'

export type ChatMadeItemsProps = {
  name: string | undefined
  args: unknown
  result: unknown
  resultType: string | undefined
}

function storyTarget(item: Extract<ChatMadeItem, { kind: 'story' | 'feature' }>): ReferenceTarget {
  return {
    type: 'reference',
    reference:
      item.kind === 'story'
        ? { kind: 'story', projectId: item.projectId, storyId: item.storyId }
        : {
            kind: 'feature',
            projectId: item.projectId,
            storyId: item.storyId,
            featureId: item.featureId,
          },
  }
}

function storyLink(item: Extract<ChatMadeItem, { kind: 'story' | 'feature' }>): ResourceLink {
  return item.kind === 'story'
    ? { kind: 'story', projectId: item.projectId, storyId: item.storyId }
    : {
        kind: 'feature',
        projectId: item.projectId,
        storyId: item.storyId,
        featureId: item.featureId,
      }
}

/**
 * What a finished tool call made or named, as chips on its row in the chat —
 * a design proposal (one per choice of a draft), a story, a feature, a group
 * story — so the person opens it from the message itself, not only from its
 * hover. Stories and features are the chat's own chips; nothing shows for a
 * call that made nothing or has not succeeded.
 */
export default function ChatMadeItems({ name, args, result, resultType }: ChatMadeItemsProps) {
  const chat = useChatActions()
  const rendering = useReferenceRendering()
  const projectId = chat?.projectId
  const groupId = chat?.groupId
  const items = useMemo(
    () => chatMadeItems({ name, args, result, resultType, projectId, groupId }),
    [name, args, result, resultType, projectId, groupId],
  )
  if (items.length === 0) return null
  const render = chat?.renderReference ?? rendering?.renderReference
  const onOpen = chat?.onResourceLink ?? rendering?.onOpen
  const chipOf = (item: ChatMadeItem): ReactNode => {
    if (item.kind === 'design-proposal') {
      const { projectId: project, proposalId, title, screen } = item.proposal
      return (
        <DesignProposalChip
          link={{ kind: 'design', projectId: project, proposalId }}
          known={{ ...(title ? { title } : {}), ...(screen ? { screen } : {}) }}
          {...(onOpen ? { onOpen } : {})}
        />
      )
    }
    if (item.kind === 'group-story') {
      return (
        <GroupStoryLinkChip
          groupId={item.groupId}
          groupStoryId={item.groupStoryId}
          {...(item.title ? { title: item.title } : {})}
        />
      )
    }
    return (
      render?.(storyTarget(item)) ?? (
        <ReferenceChip
          description={{
            kind: item.kind,
            label: item.kind === 'story' ? CHAT_MADE_TEXT.story : CHAT_MADE_TEXT.feature,
            link: storyLink(item),
          }}
          {...(onOpen ? { onOpen } : {})}
        />
      )
    )
  }
  return (
    <div
      className="flex min-w-0 flex-wrap items-center gap-1.5 px-3 pb-2"
      onClick={(e) => e.stopPropagation()}
    >
      {items.map((item, at) => (
        <span key={at} className="min-w-0 max-w-full">
          {chipOf(item)}
        </span>
      ))}
    </div>
  )
}
