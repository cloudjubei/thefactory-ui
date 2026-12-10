import type { TicketUpdateCardFile } from '../../../headless'
import EvidenceReferenceChip from '../chips/EvidenceReferenceChip'

export type SignOffAttachedFilesProps = {
  attachments: { label: string; files: readonly TicketUpdateCardFile[] }
}

/**
 * The files a Slack post goes out with, each as its evidence chip: hovered it
 * previews the item, clicked it opens a screenshot large or plays a
 * recording — so the post is reviewed with what it attaches. Native peer:
 * `native/compound/process/SignOffAttachedFiles`.
 */
export default function SignOffAttachedFiles({ attachments }: SignOffAttachedFilesProps) {
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-[12px]">
      <span className="text-(--text-muted)">{attachments.label}</span>
      {attachments.files.map((file) => (
        <EvidenceReferenceChip key={file.key} link={file.link} />
      ))}
    </div>
  )
}
