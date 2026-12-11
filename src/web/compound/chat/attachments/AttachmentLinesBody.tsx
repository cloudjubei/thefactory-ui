import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import type { AttachmentPointing } from '../../../../headless/hooks/useAttachmentPointing'
import { APP_NOTE_TEXT } from '../../../../headless/utils/appNotesConstants'
import {
  attachmentLinesTarget,
  attachmentNoteTicks,
} from '../../../../headless/utils/attachmentPointing'
import { ATTACHMENT_POINTING_TEXT } from '../../../../headless/utils/attachmentPointingConstants'
import type { AttachmentWhereInput } from '../../../../headless/utils/attachmentPointingTypes'
import {
  markdownBlocksOf,
  markdownHeadingAt,
  markdownOutlineOf,
} from '../../../../headless/utils/markdownBlocks'
import type { MarkdownBlock } from '../../../../headless/utils/markdownBlocksTypes'
import AppNoteNumber from '../AppNoteNumber'
import NoteForAgentPopover from '../NoteForAgentPopover'

export type AttachmentLinesBodyProps = {
  pointing: AttachmentPointing
  url: string
  where: string
  onWhere: (input: AttachmentWhereInput) => void
  /** A Markdown file's Outline beside it. */
  sidebar: boolean
  /** The file's words, instead of reading them from `url` (showcase scenes). */
  text?: string
}

type Range = { start: number; end: number; selection?: string }

type LineMark = { noteId: string; badge: string; agent: boolean; first: boolean }

function useText(url: string, given: string | undefined): string | null {
  const [read, setRead] = useState<{ url: string; text: string } | null>(null)
  useEffect(() => {
    if (given !== undefined) return
    let live = true
    void fetch(url)
      .then((answer) => answer.text())
      .then(
        (text) => {
          if (live) setRead({ url, text })
        },
        () => {
          if (live) setRead({ url, text: '' })
        },
      )
    return () => {
      live = false
    }
  }, [url, given])
  if (given !== undefined) return given
  return read?.url === url ? read.text : null
}

function lineOf(node: Node | null): number | undefined {
  const element = node instanceof Element ? node : node?.parentElement
  const owner = element?.closest<HTMLElement>('[data-line]')
  const line = Number(owner?.dataset.line)
  return Number.isFinite(line) && line > 0 ? line : undefined
}

function lastLineOf(node: Node | null): number | undefined {
  const element = node instanceof Element ? node : node?.parentElement
  const owner = element?.closest<HTMLElement>('[data-line]')
  const line = Number(owner?.dataset.lastLine ?? owner?.dataset.line)
  return Number.isFinite(line) && line > 0 ? line : undefined
}

function BlockText({ block }: { block: MarkdownBlock }) {
  switch (block.kind) {
    case 'heading':
      return (
        <div
          className={`font-semibold text-(--text-primary) ${
            (block.level ?? 1) <= 1
              ? 'text-[20px]'
              : (block.level ?? 1) === 2
                ? 'text-[16px]'
                : 'text-[14px]'
          }`}
        >
          {block.text}
        </div>
      )
    case 'listItem':
      return (
        <div className="flex gap-2">
          <span aria-hidden>•</span>
          <span>{block.text}</span>
        </div>
      )
    case 'tableRow':
      return (
        <div className="grid auto-cols-fr grid-flow-col gap-3 border-b border-(--border-subtle) py-1 font-mono text-[12px]">
          {block.text.split('|').map((cell, index) => (
            <span key={index}>{cell.trim()}</span>
          ))}
        </div>
      )
    case 'code':
      return (
        <pre className="m-0 whitespace-pre-wrap rounded-md bg-(--surface-muted) p-2 font-mono text-[12px]">
          {block.text}
        </pre>
      )
    case 'quote':
      return <div className="border-l-2 border-(--border-default) pl-3">{block.text}</div>
    case 'rule':
      return <hr className="border-(--border-subtle)" />
    default:
      return <p className="m-0">{block.text}</p>
  }
}

/**
 * A text document attached in the chat: Markdown read as a document with its Outline beside it,
 * code and text as numbered lines. Notes are lines: their lines are tinted with the note's number
 * (the agent's in its colour), and ticks by the scrollbar show where each is. Pick takes a block
 * or a line (shift extends it), a drag across words takes those words and their lines, Capture
 * takes the lines in view; each asks for the note beside the lines.
 */
export default function AttachmentLinesBody({
  pointing,
  url,
  where,
  onWhere,
  sidebar,
  text: givenText,
}: AttachmentLinesBodyProps) {
  const text = useText(url, givenText)
  const lines = useMemo(
    () => (text ?? '').split('\n').map((line) => line.replace(/\r$/, '')),
    [text],
  )
  const markdown = pointing.attachment.preview === 'markdown'
  const blocks = useMemo(
    () => (markdown && text !== null ? markdownBlocksOf(text) : []),
    [markdown, text],
  )
  const outline = useMemo(() => markdownOutlineOf(blocks), [blocks])
  const scrollRef = useRef<HTMLDivElement>(null)
  const anchorRef = useRef<HTMLElement | null>(null)
  const [held, setHeld] = useState<number | null>(null)
  const [inView, setInView] = useState<{ from: number; to: number }>({ from: 1, to: 1 })
  const { mode, draft, notes } = pointing
  const picking = mode === 'pick' || mode === 'mark'

  const marks = useMemo(() => {
    const rows = new Map([...notes.mine, ...notes.agent].map((row) => [row.id, row]))
    const byLine = new Map<number, LineMark[]>()
    for (const note of notes.drawn) {
      const row = rows.get(note.id)
      if (!row) continue
      for (const target of note.targets) {
        if (target.kind !== 'lines') continue
        for (let line = target.startLine; line <= target.endLine; line += 1) {
          const list = byLine.get(line) ?? []
          list.push({
            noteId: note.id,
            badge: String(row.number),
            agent: row.agent,
            first: line === target.startLine,
          })
          byLine.set(line, list)
        }
      }
    }
    return byLine
  }, [notes])
  const ticks = attachmentNoteTicks(notes.drawn, { lineCount: lines.length })
  const draftRange =
    draft?.target.kind === 'lines'
      ? { start: draft.target.startLine, end: draft.target.endLine }
      : null

  const measure = () => {
    const box = scrollRef.current
    if (!box) return
    const rows = [...box.querySelectorAll<HTMLElement>('[data-line]')]
    const top = box.scrollTop
    const bottom = top + box.clientHeight
    const shown = rows.filter(
      (row) => row.offsetTop + row.offsetHeight > top && row.offsetTop < bottom,
    )
    const from = Number(shown[0]?.dataset.line ?? 1)
    const to = Number(shown.at(-1)?.dataset.lastLine ?? shown.at(-1)?.dataset.line ?? lines.length)
    setInView({ from, to: Math.max(to, from) })
  }

  useEffect(measure, [text])

  useEffect(() => {
    if (markdown) {
      const heading = markdownHeadingAt(blocks, inView.from)
      onWhere(heading ? { heading } : { lines: { ...inView, of: lines.length } })
    } else onWhere({ lines: { ...inView, of: lines.length } })
  }, [inView, markdown, blocks, lines.length, onWhere])

  const goTo = (line: number) => {
    const row = scrollRef.current?.querySelector<HTMLElement>(`[data-line="${line}"]`)
    row?.scrollIntoView?.({ block: 'center' })
  }

  const placeLine = pointing.place.line
  useEffect(() => {
    if (placeLine && text !== null) goTo(placeLine)
  }, [placeLine, text])

  const startRange = (range: Range) => {
    const target = attachmentLinesTarget(lines, range.start, range.end, range.selection)
    pointing.startDraft(target, mode === 'capture' ? 'capture' : undefined)
  }

  const onPickLine = (event: MouseEvent, start: number, end: number) => {
    if (!picking) return
    if (window.getSelection()?.toString().trim()) return
    if (event.shiftKey && held !== null) {
      setHeld(null)
      return startRange({ start: Math.min(held, start), end: Math.max(held, end) })
    }
    setHeld(start)
    startRange({ start, end })
  }

  const onMouseUp = () => {
    if (mode === 'capture') return startRange({ start: inView.from, end: inView.to })
    if (!picking) return
    const selection = window.getSelection()
    const words = selection?.toString() ?? ''
    if (!selection || !words.trim()) return
    const a = lineOf(selection.anchorNode)
    const b = lastLineOf(selection.focusNode)
    if (!a || !b) return
    startRange({ start: Math.min(a, b), end: Math.max(a, b), selection: words })
  }

  const tint = (line: number, last = line) => {
    const inDraft = draftRange && line <= draftRange.end && last >= draftRange.start
    const hit = marks.get(line)
    if (inDraft) return 'bg-(--accent-primary)/15'
    if (!hit?.length) return ''
    const linked = hit.some(
      (mark) => mark.noteId === pointing.linkedNoteId || mark.noteId === pointing.flashNoteId,
    )
    const agent = hit.every((mark) => mark.agent)
    return `${agent ? 'bg-(--status-running-soft-bg)' : 'bg-(--accent-soft-bg)'} ${
      linked ? 'ring-1 ring-inset ring-(--accent-primary)' : ''
    } ${hit.some((mark) => mark.noteId === pointing.flashNoteId) ? 'animate-pulse' : ''}`
  }

  const badges = (line: number) =>
    (marks.get(line) ?? [])
      .filter((mark) => mark.first)
      .map((mark) => (
        <span
          key={mark.noteId}
          aria-label={mark.agent ? APP_NOTE_TEXT.agentNote(Number(mark.badge)) : undefined}
          onMouseEnter={() => pointing.onLinkNote(mark.noteId)}
          onMouseLeave={() => pointing.onLinkNote(null)}
        >
          <AppNoteNumber number={Number(mark.badge)} agent={mark.agent} />
        </span>
      ))

  const setAnchor = (line: number) => (element: HTMLElement | null) => {
    if (element && draftRange?.start === line) anchorRef.current = element
  }

  if (text === null)
    return (
      <div className="flex flex-1 items-center justify-center text-[13px] text-(--text-muted)">
        {ATTACHMENT_POINTING_TEXT.loading}
      </div>
    )

  return (
    <div className="flex min-h-0 flex-1">
      {markdown && sidebar && outline.length ? (
        <nav
          aria-label={ATTACHMENT_POINTING_TEXT.outline}
          className="w-[200px] shrink-0 overflow-y-auto border-r border-(--border-subtle) bg-(--surface-raised) p-2"
        >
          <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
            {outline.map((entry) => (
              <li key={entry.line}>
                <button
                  type="button"
                  onClick={() => goTo(entry.line)}
                  className="w-full truncate rounded-md px-2 py-1 text-left text-[12.5px] text-(--text-secondary) hover:bg-(--surface-hover) hover:text-(--text-primary)"
                  style={{ paddingLeft: 8 + (entry.level - 1) * 12 }}
                >
                  {entry.text}
                </button>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
      <div className="relative min-h-0 min-w-0 flex-1">
        <div
          ref={scrollRef}
          onScroll={measure}
          onMouseUp={onMouseUp}
          data-lines-body
          className={`absolute inset-0 overflow-auto bg-(--surface-base) ${
            picking ? 'cursor-text' : mode === 'capture' ? 'cursor-crosshair' : ''
          }`}
        >
          {markdown ? (
            <article className="mx-auto flex max-w-[760px] flex-col gap-2 px-8 py-6 text-[14px] leading-6 text-(--text-primary)">
              {blocks.map((block) => (
                <div
                  key={block.startLine}
                  ref={setAnchor(block.startLine)}
                  data-line={block.startLine}
                  data-last-line={block.endLine}
                  onClick={(event) => onPickLine(event, block.startLine, block.endLine)}
                  className={`relative rounded-md px-2 ${tint(block.startLine, block.endLine)} ${
                    picking ? 'hover:outline hover:outline-1 hover:outline-(--accent-primary)' : ''
                  }`}
                >
                  <span className="absolute -left-6 top-0.5 flex flex-col gap-0.5">
                    {badges(block.startLine)}
                  </span>
                  <BlockText block={block} />
                </div>
              ))}
            </article>
          ) : (
            <ol className="m-0 list-none py-2 font-mono text-[12.5px] leading-5 text-(--text-primary)">
              {lines.map((line, index) => {
                const number = index + 1
                return (
                  <li
                    key={number}
                    ref={setAnchor(number)}
                    data-line={number}
                    className={`flex min-w-max pr-6 ${tint(number)}`}
                  >
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={(event) => onPickLine(event, number, number)}
                      className={`w-12 shrink-0 select-none pr-3 text-right tabular-nums text-(--text-muted) ${
                        picking ? 'hover:text-(--accent-primary)' : ''
                      }`}
                    >
                      {number}
                    </button>
                    <span className="flex w-6 shrink-0 items-start">{badges(number)}</span>
                    <span className="whitespace-pre">{line || ' '}</span>
                  </li>
                )
              })}
            </ol>
          )}
        </div>
        <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 w-1.5">
          {ticks.map((tick) => (
            <span
              key={tick.noteId}
              data-tick={tick.noteId}
              className={`absolute right-0 h-1 w-1.5 rounded-sm ${
                tick.agent ? 'bg-(--status-running-bg)' : 'bg-(--accent-primary)'
              }`}
              style={{ top: `${tick.at * 100}%` }}
            />
          ))}
        </div>
        {draft && draftRange ? (
          <NoteForAgentPopover
            anchorRef={anchorRef}
            title={draft.title}
            where={where}
            onCancel={pointing.cancelDraft}
            onAdd={(comment) => pointing.addNote(comment)}
          />
        ) : null}
      </div>
    </div>
  )
}
