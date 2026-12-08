import { useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import {
  Alert,
  CodeInfoChip,
  Field,
  Input,
  Modal,
  PROJECT_ICONS,
  ProjectGithubRepoField,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
  Textarea,
  renderProjectIcon,
} from '../..'
import type {
  GetProjectResponse,
  TicketConnectionBinding,
  ProjectCodeInfo,
} from '../../../headless/api'
import { useGitCredentials, type UseProjectGithubRepoResult } from '../../../headless'
import {
  PROCESS_MANAGER_AUTONOMY_LABEL,
  PROCESS_MANAGER_AUTONOMY_OPTIONS,
  PROCESS_MANAGER_PROJECT_DETAIL,
  PROCESS_MANAGER_PROJECT_LABEL,
  connectorWriteBackOf,
  projectManagerSettingsOf,
  projectCheckCommandsOf,
  projectCheckEnvOf,
  projectGeneratorsOf,
  projectGeneratorsUseEnvFilesOf,
  projectMetadataCarried,
  readEvaluationDefaults,
  readTicketConnection,
  useKnowledgeEvaluationSettings,
  useProjectsGroups,
  withEvaluationDefaults,
  withProjectGenerators,
  withProjectGeneratorsUseEnvFiles,
  type ProcessManagerAutonomy,
} from '../../../headless'
import ProjectCheckCommandsField from './ProjectCheckCommandsField'
import ProjectCheckEnvField from './ProjectCheckEnvField'
import ProjectGeneratorsField from './ProjectGeneratorsField'
import ProjectCodeInfoModal, { type CodeInfoValue } from './ProjectCodeInfoModal'
import ProjectDefaultCapsField from './ProjectDefaultCapsField'
import ProjectFakeDataInProductField from './ProjectFakeDataInProductField'
import ProjectEvaluationDefaultsField from './ProjectEvaluationDefaultsField'
import TicketConnectionPicker from './TicketConnectionPicker'
import type {
  ProjectCheckCommandsSetting,
  ProjectCheckEnvSetting,
  ProjectGeneratorSetting,
} from 'thefactory-tools/types'

export type ProjectFormState = {
  id: string
  title: string
  description: string
  repo_url: string
  active: boolean
  metadata: {
    icon: string
    githubCredentialsId?: string
    hasApp?: boolean
    appDir?: string
    /** Shows the Design tab; absent counts as on. */
    isUiApp?: boolean
    /** The project's own Jira binding, or `'none'` to opt out of its main group's; absent = inherit. */
    ticketConnection?: TicketConnectionBinding | 'none'
    /** The agent manager over the project's runs. */
    processManager?: { enabled: boolean; autonomy: ProcessManagerAutonomy }
    /** The values and secrets a live check runs with. */
    checkEnv?: ProjectCheckEnvSetting
    /** The commands the checks run in place of what they detect. */
    checkCommands?: ProjectCheckCommandsSetting
    /** The commands that write the project's generated sources. */
    generators?: ProjectGeneratorSetting[]
    /** Every other key the project's metadata holds, carried through a save untouched. */
    [key: string]: unknown
  }
  codeInfo?: ProjectCodeInfo
  /**
   * `null` is the explicit "no main group" choice — must round-trip to
   * the backend as `null` so the spec actually clears (the backend
   * treats `undefined` as "leave alone"). `undefined` only appears here
   * for a brand-new form before the user has touched the field.
   */
  mainGroupId?: string | null
  scopeGroupIds: string[]
}

export function blankProjectForm(): ProjectFormState {
  return {
    id: '',
    title: '',
    description: '',
    repo_url: '',
    active: true,
    metadata: { icon: 'folder' },
    scopeGroupIds: [],
  }
}

export function projectToFormState(p: GetProjectResponse): ProjectFormState {
  const md = (p.metadata ?? {}) as Record<string, unknown>
  const iconKey = typeof md.icon === 'string' && md.icon in PROJECT_ICONS ? md.icon : 'folder'
  const credsId = typeof md.githubCredentialsId === 'string' ? md.githubCredentialsId : undefined
  const hasApp = md.hasApp === true
  const isUiApp = md.isUiApp !== false
  const appDir = typeof md.appDir === 'string' && md.appDir.trim() ? md.appDir : undefined
  const ticketConnection = readTicketConnection(md.ticketConnection)
  const checkEnv = projectCheckEnvOf(md)
  const checkCommands = projectCheckCommandsOf(md)
  const generators = projectGeneratorsOf(md)
  const anyP = p as unknown as Record<string, unknown>
  return {
    id: p.id,
    title: p.title ?? '',
    description: p.description ?? '',
    repo_url: p.repo_url ?? '',
    active: p.active !== false,
    metadata: {
      ...projectMetadataCarried(md),
      icon: iconKey,
      githubCredentialsId: credsId,
      hasApp,
      appDir,
      isUiApp,
      ...(ticketConnection ? { ticketConnection } : {}),
      processManager: projectManagerSettingsOf(md),
      ...(checkEnv ? { checkEnv } : {}),
      ...(checkCommands ? { checkCommands } : {}),
      ...(generators ? { generators } : {}),
    },
    codeInfo: anyP.codeInfo as ProjectFormState['codeInfo'],
    mainGroupId: typeof anyP.mainGroupId === 'string' ? (anyP.mainGroupId as string) : undefined,
    scopeGroupIds: Array.isArray(anyP.scopeGroupIds) ? (anyP.scopeGroupIds as string[]) : [],
  }
}

export type ProjectEditorFormProps = {
  mode: 'create' | 'edit'
  form: ProjectFormState
  setForm: (next: ProjectFormState | ((prev: ProjectFormState) => ProjectFormState)) => void
  formErrors: string[]
  formId: string
  onSubmit: (e: FormEvent) => void
  /** Create-mode only: the GitHub-repo option state (from `useProjectGithubRepo`). */
  github?: UseProjectGithubRepoResult
}

export function ProjectEditorForm({
  mode,
  form,
  setForm,
  formErrors,
  formId,
  onSubmit,
  github,
}: ProjectEditorFormProps) {
  const { credentials } = useGitCredentials()
  const { groups } = useProjectsGroups()
  const evaluation = useKnowledgeEvaluationSettings(mode === 'edit' ? form.id : undefined)
  const [iconPickerOpen, setIconPickerOpen] = useState(false)
  const [codeInfoOpen, setCodeInfoOpen] = useState(false)
  const [capsError, setCapsError] = useState<string>()
  const [commandsError, setCommandsError] = useState<string>()
  const [generatorsError, setGeneratorsError] = useState<string>()
  const capsField = useRef<HTMLDivElement>(null)
  const commandsField = useRef<HTMLDivElement>(null)
  const generatorsField = useRef<HTMLDivElement>(null)

  const submit = (event: FormEvent) => {
    const invalid = capsError
      ? capsField
      : commandsError
        ? commandsField
        : generatorsError
          ? generatorsField
          : undefined
    if (!invalid) {
      onSubmit(event)
      return
    }
    event.preventDefault()
    invalid.current?.scrollIntoView({ block: 'center' })
    invalid.current?.querySelector<HTMLInputElement>('[aria-invalid="true"]')?.focus()
  }

  const mainGroups = useMemo(() => groups.filter((g) => g.type === 'MAIN'), [groups])
  const mainGroup = groups.find((g) => g.id === form.mainGroupId)
  const scopeGroups = useMemo(() => groups.filter((g) => g.type === 'SCOPE'), [groups])

  const toggleScopeGroup = (groupId: string) => {
    setForm((s) => {
      const current = s.scopeGroupIds ?? []
      const next = current.includes(groupId)
        ? current.filter((id) => id !== groupId)
        : [...current, groupId]
      return { ...s, scopeGroupIds: next }
    })
  }

  const iconKey = form.metadata.icon in PROJECT_ICONS ? form.metadata.icon : 'folder'
  const manager = form.metadata.processManager ?? projectManagerSettingsOf(undefined)
  const iconLabel = PROJECT_ICONS[iconKey] ?? 'Folder'
  const iconEntries = useMemo(() => Object.entries(PROJECT_ICONS), [])

  return (
    <form id={formId} className="flex flex-col gap-4" onSubmit={submit}>
      {formErrors.length > 0 && (
        <Alert>
          {formErrors.map((e, i) => (
            <div key={i}>• {e}</div>
          ))}
        </Alert>
      )}

      <Field label="ID" hint={mode === 'edit' ? 'IDs are immutable after creation.' : undefined}>
        <Input
          value={form.id}
          onChange={(e) => setForm((s) => ({ ...s, id: e.target.value }))}
          placeholder="unique-id"
          disabled={mode === 'edit'}
          spellCheck={false}
        />
      </Field>

      <Field label="Main Group">
        <Select
          value={form.mainGroupId ?? '__none__'}
          onValueChange={(v) =>
            setForm((s) => ({ ...s, mainGroupId: v === '__none__' ? null : v }))
          }
        >
          <SelectTrigger>
            <SelectValue placeholder="Select main group" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__none__">None</SelectItem>
            {mainGroups.map((g) => (
              <SelectItem key={g.id} value={g.id}>
                {g.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      {scopeGroups.length > 0 && (
        <Field label="Scope Groups">
          <div className="flex flex-col gap-1.5 mt-0.5">
            {scopeGroups.map((g) => {
              const checked = form.scopeGroupIds.includes(g.id)
              return (
                <label
                  key={g.id}
                  className="flex items-center gap-2 cursor-pointer text-sm select-none"
                >
                  <input
                    type="checkbox"
                    className="h-4 w-4 cursor-pointer accent-(--accent-primary)"
                    checked={checked}
                    onChange={() => toggleScopeGroup(g.id)}
                  />
                  <span>{g.title}</span>
                </label>
              )
            })}
          </div>
        </Field>
      )}

      <Field label="Title">
        <Input
          value={form.title}
          onChange={(e) => setForm((s) => ({ ...s, title: e.target.value }))}
          placeholder="Project title"
        />
      </Field>

      <Field label="Description">
        <Textarea
          value={form.description}
          onChange={(e) => setForm((s) => ({ ...s, description: e.target.value }))}
          placeholder="Short description"
          rows={3}
        />
      </Field>

      {mode === 'create' && github ? <ProjectGithubRepoField github={github} /> : null}

      {mode !== 'create' || !github?.enabled ? (
        <Field
          label={
            mode === 'create'
              ? 'Repository URL (optional — paste an existing repo)'
              : 'Repository URL'
          }
        >
          <Input
            value={form.repo_url}
            onChange={(e) => setForm((s) => ({ ...s, repo_url: e.target.value }))}
            placeholder="https://github.com/owner/repo"
            spellCheck={false}
          />
        </Field>
      ) : null}

      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium">Active Project</span>
        <Switch
          checked={form.active}
          onCheckedChange={(checked) => setForm((s) => ({ ...s, active: checked }))}
        />
      </div>

      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="text-sm font-medium">UI app</div>
          <div className="text-xs text-(--text-secondary)">
            Show the Design tab — toggle off for projects with no user interface (db, backend,
            libraries).
          </div>
        </div>
        <Switch
          checked={form.metadata.isUiApp !== false}
          onCheckedChange={(checked) =>
            setForm((s) => ({ ...s, metadata: { ...s.metadata, isUiApp: checked } }))
          }
        />
      </div>

      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="text-sm font-medium">Has App surface</div>
          <div className="text-xs text-(--text-secondary)">
            Show the App tab — toggle off for projects that don&apos;t ship an embedded app (db,
            backend, etc.).
          </div>
        </div>
        <Switch
          checked={form.metadata.hasApp === true}
          onCheckedChange={(checked) =>
            setForm((s) => ({ ...s, metadata: { ...s.metadata, hasApp: checked } }))
          }
        />
      </div>

      {form.metadata.hasApp === true && (
        <Field label="App directory (optional)">
          <Input
            value={form.metadata.appDir ?? ''}
            placeholder="Repo subdir the App view serves from — blank = repo root"
            onChange={(e) =>
              setForm((s) => ({
                ...s,
                metadata: { ...s.metadata, appDir: e.target.value.trim() || undefined },
              }))
            }
          />
        </Field>
      )}

      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="text-sm font-medium">{PROCESS_MANAGER_PROJECT_LABEL}</div>
          <div className="text-xs text-(--text-secondary)">{PROCESS_MANAGER_PROJECT_DETAIL}</div>
        </div>
        <Switch
          checked={manager.enabled}
          onCheckedChange={(checked) =>
            setForm((s) => ({
              ...s,
              metadata: { ...s.metadata, processManager: { ...manager, enabled: checked } },
            }))
          }
        />
      </div>

      {manager.enabled ? (
        <Field label={PROCESS_MANAGER_AUTONOMY_LABEL}>
          <Select
            value={manager.autonomy}
            onValueChange={(v) =>
              setForm((s) => ({
                ...s,
                metadata: {
                  ...s.metadata,
                  processManager: { ...manager, autonomy: v as ProcessManagerAutonomy },
                },
              }))
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PROCESS_MANAGER_AUTONOMY_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      ) : null}

      <Field label="Git credentials (optional)">
        <Select
          value={form.metadata.githubCredentialsId ?? '__none__'}
          onValueChange={(v) =>
            setForm((s) => ({
              ...s,
              metadata: {
                ...s.metadata,
                githubCredentialsId: v === '__none__' ? undefined : v,
              },
            }))
          }
        >
          <SelectTrigger>
            <SelectValue placeholder="Select credentials" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__none__">None</SelectItem>
            {credentials.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name} ({c.username})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      <ProjectCheckEnvField
        projectId={mode === 'edit' ? form.id : undefined}
        value={form.metadata.checkEnv}
        onChange={(checkEnv) =>
          setForm((s) => {
            const { checkEnv: _was, ...metadata } = s.metadata
            return { ...s, metadata: checkEnv ? { ...metadata, checkEnv } : metadata }
          })
        }
      />

      <div ref={commandsField}>
        <ProjectCheckCommandsField
          value={form.metadata.checkCommands}
          onChange={(checkCommands) =>
            setForm((s) => {
              const { checkCommands: _was, ...metadata } = s.metadata
              return { ...s, metadata: checkCommands ? { ...metadata, checkCommands } : metadata }
            })
          }
          onErrorChange={setCommandsError}
        />
      </div>

      <div ref={generatorsField}>
        <ProjectGeneratorsField
          projectId={mode === 'edit' ? form.id : undefined}
          value={form.metadata.generators}
          onChange={(generators) =>
            setForm((s) => ({ ...s, metadata: withProjectGenerators(s.metadata, generators) }))
          }
          onErrorChange={setGeneratorsError}
          useEnvFiles={projectGeneratorsUseEnvFilesOf(form.metadata)}
          onUseEnvFilesChange={(on) =>
            setForm((s) => ({ ...s, metadata: withProjectGeneratorsUseEnvFiles(s.metadata, on) }))
          }
        />
      </div>

      {mode === 'edit' ? (
        <TicketConnectionPicker
          value={form.metadata.ticketConnection}
          usedIn={{ projectId: form.id }}
          writeBack={connectorWriteBackOf(
            { metadata: form.metadata, mainGroupId: form.mainGroupId },
            groups,
          )}
          onChange={(next) =>
            setForm((s) => ({ ...s, metadata: { ...s.metadata, ticketConnection: next } }))
          }
          {...(mainGroup
            ? { inherited: { groupTitle: mainGroup.title, binding: mainGroup.ticketConnection } }
            : {})}
        />
      ) : null}

      <div ref={capsField}>
        <ProjectDefaultCapsField
          key={mode === 'edit' ? `caps-${form.id}` : 'caps-new'}
          metadata={form.metadata}
          onChange={(metadata) =>
            setForm((s) => ({ ...s, metadata: metadata as ProjectFormState['metadata'] }))
          }
          onErrorChange={setCapsError}
        />
      </div>

      <ProjectFakeDataInProductField
        metadata={form.metadata}
        onChange={(metadata) =>
          setForm((s) => ({ ...s, metadata: metadata as ProjectFormState['metadata'] }))
        }
      />

      {mode === 'edit' && evaluation.settings?.available ? (
        <ProjectEvaluationDefaultsField
          key={form.id}
          settings={evaluation.settings}
          value={readEvaluationDefaults(form.metadata.evaluationDefaults)}
          onChange={(next) =>
            setForm((s) => ({ ...s, metadata: withEvaluationDefaults(s.metadata, next) }))
          }
        />
      ) : null}

      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium">Coding Project</span>
        <Switch
          checked={!!form.codeInfo}
          onCheckedChange={(checked) => {
            if (checked) {
              // Open the picker — only commit a codeInfo to the form when the
              // user saves it. If they cancel without picking a language,
              // we leave codeInfo undefined and the toggle stays off.
              setCodeInfoOpen(true)
            } else {
              setForm((s) => ({ ...s, codeInfo: undefined }))
            }
          }}
        />
      </div>

      {form.codeInfo && (
        <div className="flex flex-wrap gap-2">
          <CodeInfoChip
            type="language"
            value={form.codeInfo.language}
            isInteractive
            onClick={() => setCodeInfoOpen(true)}
          />
          {form.codeInfo.framework && (
            <CodeInfoChip
              type="framework"
              value={form.codeInfo.framework}
              isInteractive
              onClick={() => setCodeInfoOpen(true)}
            />
          )}
          {form.codeInfo.testFramework && (
            <CodeInfoChip
              type="testFramework"
              value={form.codeInfo.testFramework}
              isInteractive
              onClick={() => setCodeInfoOpen(true)}
            />
          )}
        </div>
      )}

      {codeInfoOpen && (
        <ProjectCodeInfoModal
          codeInfo={form.codeInfo as Partial<CodeInfoValue> | undefined}
          onSave={(next) => {
            // `next.framework` / `next.testFramework` are typed as `string`
            // from the modal but the SDK uses a strict union. The modal only
            // surfaces values from the per-language registries, so this cast
            // is safe at runtime.
            setForm((s) => ({
              ...s,
              codeInfo: next as ProjectFormState['codeInfo'],
            }))
            setCodeInfoOpen(false)
          }}
          onClose={() => setCodeInfoOpen(false)}
        />
      )}

      <div>
        <span className="block text-sm font-medium mb-1">Icon</span>
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label={`Change icon (current: ${iconLabel})`}
            title={`Change icon (current: ${iconLabel})`}
            onClick={() => setIconPickerOpen(true)}
            className="inline-flex items-center justify-center h-10 w-10 rounded-md border border-(--border-default) bg-(--surface-raised) hover:bg-(--surface-muted)"
          >
            <span aria-hidden>{renderProjectIcon(iconKey, 'h-5 w-5')}</span>
          </button>
          <span className="text-sm text-(--text-secondary)">{iconLabel}</span>
        </div>
      </div>

      <Modal
        isOpen={iconPickerOpen}
        onClose={() => setIconPickerOpen(false)}
        title="Choose icon"
        size="md"
      >
        <div
          role="listbox"
          aria-label="Project icons"
          className="grid gap-2"
          style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(48px, 1fr))' }}
        >
          {iconEntries.map(([key, label]) => {
            const selected = iconKey === key
            return (
              <button
                key={key}
                type="button"
                role="option"
                aria-selected={selected}
                title={label}
                onClick={() => {
                  setForm((s) => ({ ...s, metadata: { ...s.metadata, icon: key } }))
                  setIconPickerOpen(false)
                }}
                className={`inline-flex h-12 items-center justify-center rounded-md border text-sm ${
                  selected
                    ? 'border-(--accent-primary) bg-(--surface-muted)'
                    : 'border-(--border-default) bg-(--surface-raised) hover:bg-(--surface-muted)'
                }`}
              >
                <span aria-hidden>{renderProjectIcon(key, 'h-5 w-5')}</span>
              </button>
            )
          })}
        </div>
      </Modal>
    </form>
  )
}
