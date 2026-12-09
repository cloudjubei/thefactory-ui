import { Text, View } from 'react-native'
import type { ResourceLink } from 'thefactory-tools/types'
import { useChatActions } from '../../../../headless/contexts/ChatActionsContext'
import { useReferenceRendering } from '../../../../headless/contexts/ReferenceRenderingContext'
import { designProposalCallView } from '../../../../headless/utils/chatMadeLinks'
import { CHAT_MADE_TEXT } from '../../../../headless/utils/chatMadeLinksConstants'
import { nativeSpace } from '../../../../tokens/native'
import { useNativeTheme } from '../../../hooks/useNativeTheme'
import DesignProposalChip from '../../design/DesignProposalChip'
import { SectionTitle } from './components'

export type DesignProposalToolPreviewProps = {
  name: string
  args: unknown
  result: unknown
  resultType: string | undefined
  /** The chat's project, where no chat actions say it. */
  projectId?: string
  onResourceLink?: (link: ResourceLink) => void
}

function Line({ label, value }: { label: string; value: string }) {
  const { theme } = useNativeTheme()
  return (
    <Text style={{ fontSize: 12, lineHeight: 18, color: theme.text.primary }}>
      <Text style={{ color: theme.text.secondary }}>{`${label}  `}</Text>
      {value}
    </Text>
  )
}

/**
 * Native peer of web's `DesignProposalToolPreview`: what a design proposal
 * call proposes — title, screens, the draft's file or its choices and
 * variants, never its HTML — and why; once done, a chip for each proposal it
 * made or named.
 */
export default function DesignProposalToolPreview({
  name,
  args,
  result,
  resultType,
  projectId,
  onResourceLink,
}: DesignProposalToolPreviewProps) {
  const { theme } = useNativeTheme()
  const chat = useChatActions()
  const rendering = useReferenceRendering()
  const view = designProposalCallView({
    name,
    args,
    result,
    resultType,
    projectId: chat?.projectId ?? projectId,
    groupId: chat?.groupId,
  })
  const onOpen = onResourceLink ?? chat?.onResourceLink ?? rendering?.onOpen
  return (
    <View style={{ gap: nativeSpace[2] }}>
      {view.title ? (
        <Text style={{ fontSize: 14, fontWeight: '600', color: theme.text.primary }}>
          {view.title}
        </Text>
      ) : null}
      {view.screen ? <Line label={CHAT_MADE_TEXT.screen} value={view.screen} /> : null}
      {view.file ? <Line label={CHAT_MADE_TEXT.draftFile} value={view.file} /> : null}
      {view.cases?.choices.length ? (
        <Line label={CHAT_MADE_TEXT.choices} value={view.cases.choices.join(' · ')} />
      ) : null}
      {view.cases?.variants.length ? (
        <Line label={CHAT_MADE_TEXT.variants} value={view.cases.variants.join(' · ')} />
      ) : null}
      {view.why ? (
        <Text style={{ fontSize: 12, color: theme.text.secondary }}>{view.why}</Text>
      ) : null}
      {view.proposals.length > 0 ? (
        <View>
          <SectionTitle>{view.makes ? CHAT_MADE_TEXT.made : CHAT_MADE_TEXT.named}</SectionTitle>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: nativeSpace[2] }}>
            {view.proposals.map((p) => (
              <Text key={p.proposalId}>
                <DesignProposalChip
                  link={{ kind: 'design', projectId: p.projectId, proposalId: p.proposalId }}
                  known={{
                    ...(p.title ? { title: p.title } : {}),
                    ...(p.screen ? { screen: p.screen } : {}),
                  }}
                  {...(onOpen ? { onOpen } : {})}
                />
              </Text>
            ))}
          </View>
        </View>
      ) : null}
    </View>
  )
}
