import type { ResourceLink } from 'thefactory-tools/types'
import {
  CHAT_MADE_TEXT,
  designProposalCallView,
  useChatActions,
  useReferenceRendering,
} from '../../../../headless'
import DesignProposalChip from '../../design/DesignProposalChip'
import { Row, SectionTitle } from './components'

export type DesignProposalToolPreviewProps = {
  name: string
  args: unknown
  result: unknown
  resultType: string | undefined
  onResourceLink?: (link: ResourceLink) => void
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <Row className="flex min-w-0 gap-2">
      <span className="shrink-0 text-(--text-secondary)">{label}</span>
      <span className="min-w-0 break-words text-(--text-primary)">{value}</span>
    </Row>
  )
}

/**
 * A design proposal tool's hover: what it proposes — title, screens, the
 * draft's file or its choices and variants, never its HTML — and the agent's
 * reason; once done, a chip for each proposal it made or named, opening it in
 * the Design view.
 */
export default function DesignProposalToolPreview({
  name,
  args,
  result,
  resultType,
  onResourceLink,
}: DesignProposalToolPreviewProps) {
  const chat = useChatActions()
  const rendering = useReferenceRendering()
  const view = designProposalCallView({
    name,
    args,
    result,
    resultType,
    projectId: chat?.projectId,
    groupId: chat?.groupId,
  })
  const onOpen = onResourceLink ?? chat?.onResourceLink ?? rendering?.onOpen
  return (
    <div className="flex min-w-0 flex-col gap-1.5 text-xs">
      {view.title ? (
        <div className="break-words text-sm font-semibold text-(--text-primary)">{view.title}</div>
      ) : null}
      {view.screen ? <Line label={CHAT_MADE_TEXT.screen} value={view.screen} /> : null}
      {view.file ? <Line label={CHAT_MADE_TEXT.draftFile} value={view.file} /> : null}
      {view.cases?.choices.length ? (
        <Line label={CHAT_MADE_TEXT.choices} value={view.cases.choices.join(' · ')} />
      ) : null}
      {view.cases?.variants.length ? (
        <Line label={CHAT_MADE_TEXT.variants} value={view.cases.variants.join(' · ')} />
      ) : null}
      {view.why ? <p className="break-words text-(--text-secondary)">{view.why}</p> : null}
      {view.proposals.length > 0 ? (
        <div className="flex min-w-0 flex-col gap-1">
          <SectionTitle>{view.makes ? CHAT_MADE_TEXT.made : CHAT_MADE_TEXT.named}</SectionTitle>
          <div className="flex min-w-0 flex-wrap gap-1.5">
            {view.proposals.map((p) => (
              <DesignProposalChip
                key={p.proposalId}
                link={{ kind: 'design', projectId: p.projectId, proposalId: p.proposalId }}
                known={{
                  ...(p.title ? { title: p.title } : {}),
                  ...(p.screen ? { screen: p.screen } : {}),
                }}
                {...(onOpen ? { onOpen } : {})}
              />
            ))}
          </div>
        </div>
      ) : null}
    </div>
  )
}
