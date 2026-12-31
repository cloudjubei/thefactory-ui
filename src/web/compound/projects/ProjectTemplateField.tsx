import {
  isTemplateFixedTab,
  isTemplateTabPicked,
  PROJECT_VIEW_COPY,
  projectIsTemplate,
  SHELL_TAB_DEFS,
  withTemplateTab,
} from '../../../headless'
import { Switch } from '../../primitives/Switch'

export type ProjectTemplateFieldProps = {
  /** The project's metadata. */
  metadata: Record<string, unknown>
  /** The metadata with the choice as edited. */
  onChange: (metadata: Record<string, unknown>) => void
}

/** Whether a project is a template and, when it is, the tabs its users get. */
export default function ProjectTemplateField({ metadata, onChange }: ProjectTemplateFieldProps) {
  const on = projectIsTemplate(metadata)
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="text-sm font-medium">{PROJECT_VIEW_COPY.isTemplate}</div>
          <div className="text-xs text-(--text-secondary)">{PROJECT_VIEW_COPY.isTemplateHint}</div>
        </div>
        <Switch
          checked={on}
          ariaLabel={PROJECT_VIEW_COPY.isTemplate}
          onCheckedChange={(isTemplate) => onChange({ ...metadata, isTemplate })}
        />
      </div>
      {on ? (
        <fieldset className="m-0 flex min-w-0 flex-col gap-2 rounded-lg border border-(--border-subtle) p-3">
          <legend className="sr-only">{PROJECT_VIEW_COPY.tabs}</legend>
          <div aria-hidden className="text-sm font-medium">
            {PROJECT_VIEW_COPY.tabs}
          </div>
          <p className="text-xs text-(--text-secondary)">{PROJECT_VIEW_COPY.tabsHint}</p>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(130px,1fr))] gap-x-4">
            {SHELL_TAB_DEFS.map(({ key, label }) => {
              const fixed = isTemplateFixedTab(key)
              return (
                <label
                  key={key}
                  className={`flex min-h-9 items-center gap-2 text-sm select-none ${
                    fixed ? 'text-(--text-secondary)' : 'cursor-pointer'
                  }`}
                >
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-(--accent-primary)"
                    checked={isTemplateTabPicked(key, metadata)}
                    disabled={fixed}
                    onChange={(e) => onChange(withTemplateTab(metadata, key, e.target.checked))}
                  />
                  <span>{label}</span>
                </label>
              )
            })}
          </div>
        </fieldset>
      ) : null}
    </div>
  )
}
