import { useMemo, type ReactNode } from 'react'
import { Text, View } from 'react-native'
import type { ReferenceTarget, ResourceLink } from 'thefactory-tools/types'
import { useChatActions } from '../../../headless/contexts/ChatActionsContext'
import { useReferenceRendering } from '../../../headless/contexts/ReferenceRenderingContext'
import { chatMadeItems } from '../../../headless/utils/chatMadeLinks'
import { CHAT_MADE_TEXT } from '../../../headless/utils/chatMadeLinksConstants'
import type { ChatMadeItem } from '../../../headless/utils/chatMadeLinksTypes'
import { nativeSpace } from '../../../tokens/native'
import ReferenceChip from '../chips/ReferenceChip'
import GroupStoryLinkChip from '../chips/GroupStoryLinkChip'
import DesignProposalChip from '../design/DesignProposalChip'

export type ChatMadeItemsProps = {
  name: string | undefined
  args: unknown
  result: unknown
  resultType: string | undefined
}

type StoryItem = Extract<ChatMadeItem, { kind: 'story' | 'feature' }>

function storyTarget(item: StoryItem): ReferenceTarget {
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

function storyLink(item: StoryItem): ResourceLink {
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
 * Native peer of web's `ChatMadeItems`: what a finished tool call made or
 * named, as chips on its row — a design proposal (one per choice of a draft),
 * a story, a feature, a group story — tapped to open it from the message itself.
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
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: nativeSpace[2],
        paddingHorizontal: nativeSpace[4],
        paddingBottom: nativeSpace[3],
      }}
    >
      {items.map((item, at) => (
        <Text key={at}>{chipOf(item)}</Text>
      ))}
    </View>
  )
}
