import type { DeploymentReleaseCardView } from '../../../headless'

/** What a publish step put on npm, under the step: package@version, its tag, the link, files and commit. */
export default function DeploymentReleaseCard({ release }: { release: DeploymentReleaseCardView }) {
  return (
    <div className="flex flex-col gap-1.5 rounded-[10px] border border-(--border-default) bg-(--surface-base) p-3">
      <div className="flex flex-wrap items-center gap-2">
        <code className="font-mono text-[12.5px] font-semibold text-(--text-primary)">
          {release.title}
        </code>
        <span className="inline-flex h-5 items-center rounded-full border border-(--border-default) bg-(--surface-base) px-1.5 text-[10.5px] text-(--text-secondary)">
          {release.tag}
        </span>
        {release.url ? (
          <a
            href={release.url}
            target="_blank"
            rel="noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="text-[11.5px] text-(--text-secondary) hover:text-(--accent-primary) hover:underline"
          >
            {release.urlLabel ?? release.url} ↗
          </a>
        ) : null}
      </div>
      {release.line ? <div className="text-xs text-(--text-muted)">{release.line}</div> : null}
    </div>
  )
}
