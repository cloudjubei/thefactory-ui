import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'

import {
  filterProcessLaunchRefChoices,
  isProcessLaunchRefPicked,
  processLaunchRefRows,
  processLaunchRefStep,
  useProcessLaunchRefChoices,
  type ProcessLaunchRefChoice,
} from '../../../headless'
import { Input } from '../../primitives/Input'
import { popoverAnchor, type PopoverAnchor } from '../../utils/popoverAnchor'
import { CHOOSER_HEADING, CHOOSER_LIST, CHOOSER_TAG, chooserRow } from './chooserStyles'

export type ProcessLaunchRefFieldProps = {
  label: string
  value: string
  /** The project whose branches and commits it offers; without one it is a plain input. */
  project: string | undefined
  bad: boolean
  busy: boolean
  placeholder?: string
  onChange: (ref: string) => void
  /** Left after it was edited. */
  onLeave: () => void
}

/** The narrowest the list opens, so a commit's subject still reads in a narrow card. */
const LIST_MIN_WIDTH_PX = 260

type ListAnchor = PopoverAnchor & { width: number }

function ChoiceRow({ choice }: { choice: ProcessLaunchRefChoice }) {
  if (choice.kind === 'branch') {
    return (
      <>
        <span className="min-w-0 truncate font-mono text-[12.5px] text-(--text-primary)">
          {choice.name}
        </span>
        {choice.tag ? <span className={CHOOSER_TAG}>{choice.tag}</span> : null}
      </>
    )
  }
  return (
    <>
      <span className="shrink-0 font-mono text-[12px] text-(--text-secondary)">{choice.sha}</span>
      <span className="min-w-0 flex-1 truncate text-[12.5px] text-(--text-primary)">
        {choice.subject}
      </span>
      <span className="shrink-0 text-[11px] text-(--text-muted)">{choice.when}</span>
    </>
  )
}

/**
 * A ref typed or picked: focusing it opens the repo's branches, then its
 * recent commits, filtered by what is typed across a branch's name, a
 * commit's sha and its subject. Up and down move through them, Enter picks,
 * Escape closes; a branch fills its name, a commit its full sha, and anything
 * typed is a ref as it is. A repo that cannot be read leaves a plain input.
 * Native peer: `native/compound/chat/ProcessLaunchRefField`.
 */
export default function ProcessLaunchRefField({
  label,
  value,
  project,
  bad,
  busy,
  placeholder,
  onChange,
  onLeave,
}: ProcessLaunchRefFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const listId = useId()
  const [anchor, setAnchor] = useState<ListAnchor>()
  const [typed, setTyped] = useState<string>()
  const [active, setActive] = useState<number>()
  const [edited, setEdited] = useState(false)
  const open = anchor !== undefined
  const { choices } = useProcessLaunchRefChoices(project, open)
  const shown = filterProcessLaunchRefChoices(choices, typed ?? '')
  const rows = processLaunchRefRows(shown)
  const listed = open && rows.length > 0
  const marked = active ?? shown.findIndex((choice) => isProcessLaunchRefPicked(choice, value))

  const place = () => {
    const rect = inputRef.current?.getBoundingClientRect()
    if (rect) setAnchor({ ...popoverAnchor(rect, window.innerHeight), width: rect.width })
  }
  const close = () => {
    setAnchor(undefined)
    setTyped(undefined)
    setActive(undefined)
  }
  const pick = (choice: ProcessLaunchRefChoice) => {
    setEdited(true)
    onChange(choice.value)
    close()
  }

  useEffect(() => {
    if (!open) return undefined
    const follow = (e: Event) => {
      if (!listRef.current?.contains(e.target as Node)) place()
    }
    window.addEventListener('scroll', follow, true)
    window.addEventListener('resize', follow)
    return () => {
      window.removeEventListener('scroll', follow, true)
      window.removeEventListener('resize', follow)
    }
  }, [open])

  useEffect(() => {
    if (active === undefined) return
    document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: 'nearest' })
  }, [active, listId])

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!project) return
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!open) return place()
      setActive(processLaunchRefStep(shown.length, active, e.key === 'ArrowDown' ? 1 : -1))
      return
    }
    if (e.key === 'Enter' && listed && active !== undefined && shown[active]) {
      e.preventDefault()
      pick(shown[active])
      return
    }
    if (e.key === 'Escape' && open) {
      e.preventDefault()
      e.stopPropagation()
      close()
      return
    }
    if (e.key === 'Enter' || e.key === 'Tab') close()
  }

  return (
    <div className="flex min-w-0 flex-col">
      <label className="flex min-w-0 flex-col gap-1">
        <span className="min-w-0 truncate text-[12.5px] font-medium text-(--text-secondary)">
          {label}
        </span>
        <Input
          ref={inputRef}
          value={value}
          invalid={bad}
          disabled={busy}
          aria-label={label}
          className="font-mono"
          autoComplete="off"
          spellCheck={false}
          {...(placeholder ? { placeholder } : {})}
          {...(project
            ? {
                role: 'combobox',
                'aria-autocomplete': 'list' as const,
                'aria-expanded': listed,
                'aria-controls': listId,
                ...(listed && active !== undefined
                  ? { 'aria-activedescendant': `${listId}-${active}` }
                  : {}),
              }
            : {})}
          onFocus={() => {
            if (project) place()
          }}
          onClick={() => {
            if (project && !open) place()
          }}
          onKeyDown={onKeyDown}
          onChange={(e) => {
            setEdited(true)
            if (project) {
              setTyped(e.target.value)
              setActive(undefined)
              if (!open) place()
            }
            onChange(e.target.value)
          }}
          onBlur={() => {
            close()
            if (edited) onLeave()
          }}
        />
      </label>
      {listed && anchor ? (
        <div
          ref={listRef}
          id={listId}
          role="listbox"
          aria-label={label}
          style={{ ...anchor, width: Math.max(anchor.width, LIST_MIN_WIDTH_PX) }}
          className={CHOOSER_LIST}
          onMouseDown={(e) => e.preventDefault()}
        >
          {rows.map((row) =>
            row.kind === 'heading' ? (
              <span key={row.key} className={CHOOSER_HEADING}>
                {row.text}
              </span>
            ) : (
              <button
                key={row.key}
                id={`${listId}-${row.at}`}
                type="button"
                role="option"
                tabIndex={-1}
                aria-selected={row.at === marked}
                onMouseEnter={() => setActive(row.at)}
                onClick={() => pick(row.choice)}
                className={chooserRow(row.at === marked)}
              >
                <ChoiceRow choice={row.choice} />
              </button>
            ),
          )}
        </div>
      ) : null}
    </div>
  )
}
