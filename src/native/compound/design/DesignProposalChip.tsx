import type { ResourceLink } from 'thefactory-tools/types'
import { useOptionalApi } from '../../../headless/api/ApiContext'
import { useDesignPreview } from '../../../headless/hooks/useDesignPreview'
import { designProposalDescription } from '../../../headless/utils/chatMadeLinks'
import ReferenceChip from '../chips/ReferenceChip'
import DesignReferenceChip from './DesignReferenceChip'

type DesignLink = Extract<ResourceLink, { kind: 'design' }>

export type DesignProposalChipProps = {
  /** The proposal, in its project. */
  link: DesignLink & { proposalId: string }
  /** What the call that made it said: shown until the design is read. */
  known?: { title?: string; screen?: string }
  onOpen?: (link: ResourceLink) => void
}

function LiveDesignProposalChip({ link, known, onOpen }: DesignProposalChipProps) {
  const { index, isLoaded } = useDesignPreview(link.projectId)
  return (
    <DesignReferenceChip
      description={designProposalDescription(index, isLoaded, link, known)}
      link={link}
      {...(onOpen ? { onOpen } : {})}
    />
  )
}

/**
 * Native peer of web's `DesignProposalChip`: a design proposal inline in the
 * text — "Proposal" and its title; a tap opens it in the Design tab, a long
 * press shows its first image. It reads as the design has it now and, until
 * the design is read or without the API, as its call said.
 */
export default function DesignProposalChip({ link, known, onOpen }: DesignProposalChipProps) {
  const api = useOptionalApi()
  if (api) {
    return (
      <LiveDesignProposalChip
        link={link}
        {...(known ? { known } : {})}
        {...(onOpen ? { onOpen } : {})}
      />
    )
  }
  return (
    <ReferenceChip
      description={designProposalDescription(undefined, false, link, known)}
      {...(onOpen ? { onOpen } : {})}
    />
  )
}
