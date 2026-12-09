import type { ResourceLink } from 'thefactory-tools/types'
import { designProposalDescription, useDesignPreview } from '../../../headless'
import { useOptionalApi } from '../../../headless/api/ApiContext'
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
 * A design proposal as a chip: "Proposal" and its title, its screens and
 * status in the card on hover with its first image, and a click that opens it
 * in the Design view. It reads as the design has it now — renamed, decided,
 * gone — and, until the design is read or without the API, as its call said.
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
