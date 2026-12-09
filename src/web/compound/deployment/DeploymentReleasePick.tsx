import {
  DEPLOYMENT_DRY_RUN_LABEL,
  DEPLOYMENT_DRY_RUN_NOTE,
  DEPLOYMENT_EXACT_VERSION_LABEL,
  DEPLOYMENT_EXACT_VERSION_PLACEHOLDER,
  DEPLOYMENT_RELEASE_BUMPS,
  DEPLOYMENT_VERSION_FROM_PACKAGE,
  DEPLOYMENT_VERSION_LABEL,
  type DeploymentReleaseBump,
  type DeploymentReleasePick as Pick,
  type DeploymentReleaseStartView,
} from '../../../headless'
import { Input } from '../../primitives/Input'
import SegmentedControl from '../../primitives/SegmentedControl'
import { Switch } from '../../primitives/Switch'

export type DeploymentReleasePickProps = {
  release: DeploymentReleaseStartView
  onChange: (patch: Partial<Pick>) => void
}

const MONO = 'font-mono text-[11.5px] text-(--text-primary)'

/**
 * The version a publish moves to and its dry run, on the start form's
 * "Publish to npm" step: Patch, Minor, Major or an exact version, from → to
 * once the package's version is known, and why Start cannot go.
 */
export default function DeploymentReleasePick({ release, onChange }: DeploymentReleasePickProps) {
  return (
    <div className="flex flex-col gap-1.5 rounded-[10px] border border-(--border-default) bg-(--surface-base) p-3">
      <div className="flex flex-wrap items-center gap-2">
        <SegmentedControl
          size="sm"
          ariaLabel={DEPLOYMENT_VERSION_LABEL}
          value={release.bump}
          onChange={(bump) => onChange({ bump: bump as DeploymentReleaseBump })}
          options={DEPLOYMENT_RELEASE_BUMPS.map((b) => ({ value: b.value, label: b.label }))}
        />
        {release.bump === 'exact' ? (
          <div className="w-32">
            <Input
              size="sm"
              value={release.exact}
              onChange={(e) => onChange({ exact: e.target.value })}
              placeholder={DEPLOYMENT_EXACT_VERSION_PLACEHOLDER}
              aria-label={DEPLOYMENT_EXACT_VERSION_LABEL}
              spellCheck={false}
            />
          </div>
        ) : null}
        {release.to ? (
          <span className="text-xs text-(--text-secondary)">
            {release.from ? `${release.from} → ` : null}
            <code className={MONO}>{release.to}</code>
          </span>
        ) : release.bump !== 'exact' ? (
          <span className="text-xs text-(--text-muted)">{DEPLOYMENT_VERSION_FROM_PACKAGE}</span>
        ) : null}
      </div>
      <Switch
        checked={release.dryRun}
        onCheckedChange={(dryRun) => onChange({ dryRun })}
        label={DEPLOYMENT_DRY_RUN_LABEL}
      />
      {release.dryRun ? (
        <span className="text-xs text-(--text-muted)">{DEPLOYMENT_DRY_RUN_NOTE}</span>
      ) : null}
      {release.problem ? (
        <span className="text-xs text-(--status-stuck-soft-fg)">{release.problem}</span>
      ) : null}
    </div>
  )
}
