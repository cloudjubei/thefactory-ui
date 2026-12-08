import { useRef } from 'react'
import {
  TOOLS_REMOTE_COPY,
  TOOLS_REMOTE_SECTION_ID,
  useOwnerTools,
  useToolsRemote,
  type ToolsOwner,
  type ToolsRemoteView,
} from '../../../headless'
import { Button, Field, Input, Surface } from '../..'
import { IconWrench } from '../../icons'
import RemoteUrlForm from './RemoteUrlForm'
import { useKeepInView } from '../../hooks/useKeepInView'

export type ToolsRemoteSectionProps = {
  /** "Acme web Tools" / "Acme group tools". */
  label: string
  view: ToolsRemoteView
  onOpen: () => void
  onCancel: () => void
  onUrlChange: (url: string) => void
  onSubmit: () => void
  /** Scroll the section into view and focus it: what "Remote in Settings" opens on. */
  focus?: boolean
}

/**
 * Where an owner's tools are kept, in its Settings: local until a remote is
 * connected, then the remote main is pushed to after each merge.
 */
export function ToolsRemoteSection({
  label,
  view,
  onOpen,
  onCancel,
  onUrlChange,
  onSubmit,
  focus = false,
}: ToolsRemoteSectionProps) {
  const ref = useRef<HTMLElement>(null)
  useKeepInView(ref, focus)
  return (
    <section
      ref={ref}
      id={TOOLS_REMOTE_SECTION_ID}
      tabIndex={-1}
      className="flex scroll-mt-4 flex-col gap-3 outline-none"
      aria-label={label}
    >
      <header>
        <h2 className="flex items-center gap-2 text-xl font-semibold">
          <IconWrench className="size-5 shrink-0" />
          {label}
        </h2>
        <p className="text-sm opacity-70">{TOOLS_REMOTE_COPY.hint}</p>
      </header>
      {view.kind === 'connected' ? (
        <Surface className="flex flex-col gap-3 p-4">
          <Field
            label={TOOLS_REMOTE_COPY.url}
            hint={view.pending ? TOOLS_REMOTE_COPY.connecting : TOOLS_REMOTE_COPY.pushed}
          >
            <Input value={view.url} readOnly />
          </Field>
        </Surface>
      ) : view.kind === 'form' ? (
        <RemoteUrlForm
          url={view.url}
          onUrlChange={onUrlChange}
          submitLabel={TOOLS_REMOTE_COPY.submit}
          hint={TOOLS_REMOTE_COPY.urlHint}
          placeholder={TOOLS_REMOTE_COPY.placeholder}
          error={view.error ?? null}
          onSubmit={onSubmit}
          onCancel={onCancel}
        />
      ) : (
        <Surface className="flex items-center justify-between gap-3 p-4">
          <span className="text-sm opacity-70">{TOOLS_REMOTE_COPY.localOnly}</span>
          <Button variant="secondary" onClick={onOpen}>
            {TOOLS_REMOTE_COPY.connect}
          </Button>
        </Surface>
      )}
    </section>
  )
}

export type ToolsRemoteSettingsProps = {
  /** The project or group whose Settings this is. */
  owner: ToolsOwner
  /** Open on the section; also when the page's address ends in `#tools-remote`. */
  focus?: boolean
}

/** The tools' remote section of a project's or a group's Settings; nothing before the tools exist. */
export default function ToolsRemoteSettings({ owner, focus }: ToolsRemoteSettingsProps) {
  const { toolsProject, label } = useOwnerTools(owner)
  const { view, dispatch, submit } = useToolsRemote(owner)
  const asked =
    focus ??
    (typeof window !== 'undefined' && window.location.hash === `#${TOOLS_REMOTE_SECTION_ID}`)
  if (!toolsProject) return null
  return (
    <ToolsRemoteSection
      label={label}
      view={view}
      onOpen={() => dispatch({ type: 'open' })}
      onCancel={() => dispatch({ type: 'cancel' })}
      onUrlChange={(url) => dispatch({ type: 'edit', url })}
      onSubmit={submit}
      focus={asked}
    />
  )
}
