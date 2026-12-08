import { useState } from 'react'
import {
  CONNECTION_SCOPE_COPY,
  USED_BY_DEFAULT_LAYOUT,
  toggleUsedBy,
  usedByChanged,
  usedByDraftOf,
  usedByEverywhere,
  usedByHint,
  usedByOptions,
  usedByScopeOf,
  type ConnectionScopeChange,
  type ConnectionScopeNames,
  type ProviderConnectionScope,
  type UsedByLayout,
  type UsedByOption,
} from '../../../headless'
import { Button } from '../../primitives/Button'
import { Switch } from '../../primitives/Switch'
import { IconCheck } from '../../icons'

export type ConnectionUsedByEditorProps = {
  /** Who uses the connection now; absent is everywhere. */
  scope: ProviderConnectionScope | undefined
  names: ConnectionScopeNames
  /** Store the Used by; `null` is everywhere. */
  onSave: (change: ConnectionScopeChange) => void
  onCancel: () => void
  layout?: UsedByLayout
}

function Pill({ option, onPress }: { option: UsedByOption; onPress: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={option.on}
      onClick={onPress}
      className={`rounded-full border px-2.5 py-0.5 text-[12px] ${
        option.on
          ? 'border-(--accent-primary)/50 bg-(--accent-primary)/12 text-(--text-primary)'
          : 'border-(--border-subtle) text-(--text-muted) hover:text-(--text-primary)'
      }`}
    >
      {option.label}
    </button>
  )
}

function Row({ option, onPress }: { option: UsedByOption; onPress: () => void }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={option.on}
      onClick={onPress}
      className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-(--surface-hover)"
    >
      <span className={option.on ? 'text-(--text-primary)' : 'text-(--text-secondary)'}>
        {option.label}
      </span>
      {option.on ? <IconCheck className="h-4 w-4 text-(--accent-primary)" /> : null}
    </button>
  )
}

function Options({
  title,
  options,
  layout,
  onToggle,
}: {
  title: string
  options: UsedByOption[]
  layout: UsedByLayout
  onToggle: (option: UsedByOption) => void
}) {
  if (options.length === 0) return null
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[12px] font-medium text-(--text-secondary)">{title}</span>
      {layout === 'pills' ? (
        <div className="flex flex-wrap gap-1.5">
          {options.map((o) => (
            <Pill key={o.id} option={o} onPress={() => onToggle(o)} />
          ))}
        </div>
      ) : (
        <div className="rounded-md border border-(--border-subtle) divide-y divide-(--border-subtle)">
          {options.map((o) => (
            <Row key={o.id} option={o} onPress={() => onToggle(o)} />
          ))}
        </div>
      )}
    </div>
  )
}

/** Who uses a connection: everywhere, or the groups and projects chosen. Saved as one change. */
export default function ConnectionUsedByEditor({
  scope,
  names,
  onSave,
  onCancel,
  layout = USED_BY_DEFAULT_LAYOUT,
}: ConnectionUsedByEditorProps) {
  const [draft, setDraft] = useState(() => usedByDraftOf(scope))
  const options = usedByOptions(draft, names)
  const toggle = (option: UsedByOption) => setDraft(toggleUsedBy(draft, option.kind, option.id))

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <Switch
          checked={draft.everywhere}
          onCheckedChange={(on) => setDraft(usedByEverywhere(draft, on))}
          label={CONNECTION_SCOPE_COPY.everywhere}
        />
        <span className="text-[12px] text-(--text-secondary)">{usedByHint(draft)}</span>
      </div>
      {draft.everywhere ? null : (
        <>
          <Options
            title={CONNECTION_SCOPE_COPY.groups}
            options={options.filter((o) => o.kind === 'group')}
            layout={layout}
            onToggle={toggle}
          />
          <Options
            title={CONNECTION_SCOPE_COPY.projects}
            options={options.filter((o) => o.kind === 'project')}
            layout={layout}
            onToggle={toggle}
          />
        </>
      )}
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button
          onClick={() => onSave(usedByScopeOf(draft))}
          disabled={!usedByChanged(scope, draft)}
        >
          Save
        </Button>
      </div>
    </div>
  )
}
