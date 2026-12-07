import { useGroupNotes } from '../../../headless/hooks/useGroupNotes'
import { useChatActions } from '../../../headless/contexts/ChatActionsContext'
import { DECISION_NOTE_ASK } from '../../../headless/utils/decisionNotesConstants'
import type { ToolAskBody } from '../../../headless/utils/toolAskCardTypes'
import ProjectNoteChip from '../chips/ProjectNoteChip'
import RichText from '../files/RichText'

export type DecisionNoteAskBodyProps = {
  body: Extract<ToolAskBody, { kind: 'decision-note' }>
  /** The notes and files left ticked: what the saved decision replaces. */
  kept: ReadonlySet<string>
  onToggle: (target: string) => void
  disabled: boolean
}

/**
 * A proposed decision on its card: its words, then each note or file it would
 * replace with a tick the person can clear before saving.
 */
export default function DecisionNoteAskBody({
  body,
  kept,
  onToggle,
  disabled,
}: DecisionNoteAskBodyProps) {
  const chat = useChatActions()
  const { notes } = useGroupNotes(body.groupId ?? chat?.groupId)
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-col gap-1 rounded-lg border border-(--border-subtle) px-3 py-2.5">
        <span className="text-[13px] leading-relaxed whitespace-pre-wrap text-(--text-primary)">
          <RichText text={body.value} typedReferences />
        </span>
        {body.description ? (
          <span className="text-[12px] text-(--text-secondary)">{body.description}</span>
        ) : null}
      </div>
      {body.supersedes.length > 0 ? (
        <>
          <span className="text-[12px] font-medium text-(--text-secondary)">
            {DECISION_NOTE_ASK.replaces}
          </span>
          <div className="flex flex-col divide-y divide-(--border-subtle) overflow-hidden rounded-lg border border-(--border-subtle)">
            {body.supersedes.map((target) => {
              const note = notes.find((n) => n.id === target)
              return (
                <label key={target} className="flex items-center gap-2 px-3 py-1.5">
                  <input
                    type="checkbox"
                    className="size-4 shrink-0 accent-(--accent-primary)"
                    checked={kept.has(target)}
                    disabled={disabled}
                    aria-label={note?.label ?? target}
                    onChange={() => onToggle(target)}
                  />
                  {note ? (
                    <ProjectNoteChip note={note} />
                  ) : (
                    <span className="rounded-md border border-(--border-default) px-2 py-0.5 font-mono text-[11.5px] text-(--text-primary)">
                      {target}
                    </span>
                  )}
                </label>
              )
            })}
          </div>
        </>
      ) : null}
    </div>
  )
}
