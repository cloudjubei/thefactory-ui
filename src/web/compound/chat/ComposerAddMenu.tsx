import { useEffect, useRef, useState, type ReactNode } from 'react'
import { APP_POINTING_TEXT } from '../../../headless/utils/appNotesConstants'
import { appPointingChoices } from '../../../headless/utils/appNotes'
import type { AppPointingProject } from '../../../headless/utils/appNotesTypes'
import { IconAttach, IconChevronLeft, IconGlobe, IconMonitor, IconPlus } from '../../icons'

export type ComposerAddMenuProps = {
  /** Absent, Attach a file shows but cannot be chosen. */
  onAttachFile?: () => void
  /** With `projects`, called with the project the person chose. */
  onPointAtApp?: (projectId?: string) => void
  /** The app's name, under Point at the app, in a project's chat. */
  appName?: string
  onOpenWebsite?: (projectId?: string) => void
  /** A group or Overseer chat's projects: each pointing entry asks which one first, unless there is only one. */
  projects?: readonly AppPointingProject[]
}

type Kind = 'app' | 'website'

function Item({
  icon,
  label,
  hint,
  onSelect,
}: {
  icon?: ReactNode
  label: string
  hint?: string
  onSelect?: () => void
}) {
  return (
    <button
      type="button"
      role="menuitem"
      disabled={!onSelect}
      onClick={onSelect}
      className="flex w-full items-start gap-2.5 rounded-md px-2.5 py-2 text-left text-[13px] text-(--text-primary) hover:bg-(--surface-hover) focus:outline-none focus:ring-2 focus:ring-(--focus-ring) disabled:opacity-40 disabled:hover:bg-transparent"
    >
      {icon ? <span className="mt-0.5 text-(--text-secondary)">{icon}</span> : null}
      <span className="flex min-w-0 flex-col">
        <span className={hint ? 'font-semibold' : ''}>{label}</span>
        {hint ? <span className="text-[12px] text-(--text-muted)">{hint}</span> : null}
      </span>
    </button>
  )
}

/**
 * The composer's + : Attach a file, Point at the app (it opens beside the chat) and Open a website.
 * Each pointing entry shows only where the chat can point; in a group or Overseer chat it asks
 * which project first, in the same menu.
 */
export default function ComposerAddMenu({
  onAttachFile,
  onPointAtApp,
  appName,
  onOpenWebsite,
  projects,
}: ComposerAddMenuProps) {
  const [open, setOpen] = useState(false)
  const [choosing, setChoosing] = useState<Kind | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  const choices = appPointingChoices(projects, appName)
  const close = () => {
    setOpen(false)
    setChoosing(null)
  }
  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close()
    }
    const onPress = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) close()
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPress)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPress)
    }
  }, [open])
  const choose = (action?: () => void) =>
    action
      ? () => {
          close()
          action()
        }
      : undefined
  const start = (kind: Kind, action?: (projectId?: string) => void) => {
    if (!action) return undefined
    const offered = kind === 'app' ? choices.app : choices.website
    if (!offered) return choose(() => action())
    const only = offered.length === 1 ? offered[0] : undefined
    return only ? choose(() => action(only.id)) : () => setChoosing(kind)
  }
  const pointAtApp = choices.app?.length === 0 ? undefined : onPointAtApp
  const openWebsite = choices.website?.length === 0 ? undefined : onOpenWebsite
  const chosen = choosing === 'app' ? onPointAtApp : onOpenWebsite
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={APP_POINTING_TEXT.add}
        title={APP_POINTING_TEXT.add}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => (open ? close() : setOpen(true))}
        className={`inline-flex size-9 items-center justify-center rounded-md focus:outline-none focus:ring-2 focus:ring-(--focus-ring) ${
          open
            ? 'bg-(--accent-soft-bg) text-(--accent-primary)'
            : 'text-(--text-secondary) hover:bg-(--surface-hover)'
        }`}
      >
        <IconPlus className="size-5" />
      </button>
      {open ? (
        <div
          role="menu"
          aria-label={choosing ? APP_POINTING_TEXT.chooseProject : APP_POINTING_TEXT.add}
          className="absolute bottom-full right-0 z-20 mb-1.5 flex w-64 flex-col rounded-[10px] border border-(--border-default) bg-(--surface-raised) p-1.5 shadow-(--shadow-3)"
        >
          {choosing ? (
            <>
              <div className="flex items-start gap-1.5 px-1 pb-1.5 pt-0.5">
                <button
                  type="button"
                  aria-label={APP_POINTING_TEXT.back}
                  title={APP_POINTING_TEXT.back}
                  onClick={() => setChoosing(null)}
                  className="inline-flex size-6 shrink-0 items-center justify-center rounded-md text-(--text-secondary) hover:bg-(--surface-hover) focus:outline-none focus:ring-2 focus:ring-(--focus-ring)"
                >
                  <IconChevronLeft className="size-4" />
                </button>
                <span className="flex min-w-0 flex-col">
                  <span className="text-[13px] font-semibold text-(--text-primary)">
                    {APP_POINTING_TEXT.chooseProject}
                  </span>
                  <span className="text-[12px] text-(--text-muted)">
                    {APP_POINTING_TEXT.chooseProjectHint}
                  </span>
                </span>
              </div>
              {(choosing === 'app' ? choices.app : choices.website)?.map((project) => (
                <Item
                  key={project.id}
                  label={
                    choosing === 'app' ? APP_POINTING_TEXT.appOf(project.title) : project.title
                  }
                  onSelect={choose(() => chosen?.(project.id))}
                />
              ))}
            </>
          ) : (
            <>
              <Item
                icon={<IconAttach className="size-4" />}
                label={APP_POINTING_TEXT.attachFile}
                onSelect={choose(onAttachFile)}
              />
              {pointAtApp ? (
                <Item
                  icon={<IconMonitor className="size-4" />}
                  label={APP_POINTING_TEXT.pointAtApp}
                  hint={APP_POINTING_TEXT.pointAtAppHint(choices.appName)}
                  onSelect={start('app', pointAtApp)}
                />
              ) : null}
              {openWebsite ? (
                <Item
                  icon={<IconGlobe className="size-4" />}
                  label={APP_POINTING_TEXT.openWebsite}
                  hint={APP_POINTING_TEXT.openWebsiteHint}
                  onSelect={start('website', openWebsite)}
                />
              ) : null}
            </>
          )}
        </div>
      ) : null}
    </div>
  )
}
