import type { ReactNode } from 'react'

import {
  SIGNOFF_DETAILS_COPY,
  type ProcessDroppedChangeGroup,
  type SignoffDetailsRowKey,
  type SignoffDetailsView,
} from '../../../../headless'
import CommitChip from '../../chips/CommitChip'
import SignoffSection from './SignoffSection'

export type SignoffDetailsProps = {
  view: SignoffDetailsView
  /** What each row holds when opened. */
  bodies: Partial<Record<SignoffDetailsRowKey, ReactNode>>
  /** Start opened, with these rows opened too — for a fixed showcase state. */
  startOpen?: readonly SignoffDetailsRowKey[]
}

/**
 * The sign-off card's one folded Details section, last in the card: each row
 * folded with its line, what it holds behind it.
 * Native peer: `native/compound/process/signoff/SignoffDetails`.
 */
export default function SignoffDetails({ view, bodies, startOpen }: SignoffDetailsProps) {
  return (
    <SignoffSection
      title={view.title}
      summary={view.summary}
      defaultOpen={startOpen !== undefined}
      flush
    >
      <div className="flex flex-col">
        {view.rows.map((row) => (
          <SignoffSection
            key={row.key}
            title={row.title}
            summary={row.summary}
            defaultOpen={startOpen?.includes(row.key) ?? false}
          >
            {bodies[row.key]}
          </SignoffSection>
        ))}
      </div>
    </SignoffSection>
  )
}

export type DroppedChangeGroupsProps = {
  groups: readonly ProcessDroppedChangeGroup[]
  /** The project a merge commit is in when its group does not say. */
  projectId: string
  /** Start with each group's files shown — for a fixed showcase state. */
  filesOpen?: boolean
}

/**
 * Each merge accepted dropping changes, once: its commit, what it dropped, the
 * reason, and its files behind "Show files", each with the side it kept.
 */
export function DroppedChangeGroups({
  groups,
  projectId,
  filesOpen = false,
}: DroppedChangeGroupsProps) {
  return (
    <div className="flex flex-col gap-3">
      {groups.map((group) => (
        <div key={group.key} className="flex min-w-0 flex-col gap-1.5 text-[13px]">
          <div className="flex min-w-0 items-start gap-2">
            <CommitChip projectId={group.projectId ?? projectId} sha={group.mergeSha} />
            <span className="min-w-0 flex-1 text-(--text-primary)">{group.summary}</span>
          </div>
          <p className="m-0 max-w-[72ch] text-[12.5px] leading-relaxed text-(--text-secondary)">
            {group.reason}
          </p>
          <details className="group/files" open={filesOpen}>
            <summary className="w-fit cursor-pointer list-none text-[12.5px] font-medium text-(--accent-primary) hover:underline [&::-webkit-details-marker]:hidden">
              {SIGNOFF_DETAILS_COPY.showFiles}
            </summary>
            <ul className="m-0 mt-1.5 flex list-none flex-col gap-1 p-0">
              {group.files.map((file) => (
                <li key={file.path} className="flex min-w-0 items-baseline gap-3 text-[12px]">
                  <span className="min-w-0 flex-1 truncate font-mono text-(--text-primary)">
                    {file.path}
                  </span>
                  <span className="shrink-0 text-(--text-muted)">{file.kept}</span>
                </li>
              ))}
            </ul>
          </details>
        </div>
      ))}
    </div>
  )
}

/** The changed files outside the features' scope, one per line. */
export function OutsideScopeFiles({ files }: { files: readonly string[] }) {
  return (
    <ul className="m-0 flex max-h-64 list-none flex-col gap-1 overflow-auto p-0">
      {files.map((file) => (
        <li key={file} className="shrink-0 truncate font-mono text-[12px] text-(--text-primary)">
          {file}
        </li>
      ))}
    </ul>
  )
}
