import {
  formatDateTime,
  formatFriendlyTimestamp,
  type ProcessRunAnswerRow,
} from '../../../headless'
import ToneBadge from '../chips/ToneBadge'
import RichText from '../files/RichText'

/**
 * The answers given in a run: what each was, at which step, who gave it, when,
 * and all its words. Native peer: `native/compound/process/RunAnswersList`.
 */
export default function RunAnswersList({ rows }: { rows: readonly ProcessRunAnswerRow[] }) {
  return (
    <ul className="m-0 flex list-none flex-col gap-2 p-0">
      {rows.map(({ key, label, tone, step, decidedBy, at, note }) => (
        <li key={key} className="flex min-w-0 flex-col gap-0.5 text-[12px] text-(--text-secondary)">
          <span className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <ToneBadge tone={tone}>{label}</ToneBadge>
            {step ? <span className="font-medium text-(--text-primary)">{step}</span> : null}
            <span className="tabular-nums">
              {decidedBy}
              {decidedBy && at !== undefined ? ' · ' : null}
              {at === undefined ? null : (
                <time dateTime={new Date(at).toISOString()} title={formatDateTime(new Date(at))}>
                  {formatFriendlyTimestamp(new Date(at).toISOString())}
                </time>
              )}
            </span>
          </span>
          {note ? (
            <div className="max-w-[72ch] whitespace-pre-wrap text-[12.5px] leading-relaxed text-(--text-primary)">
              <RichText text={note} typedReferences />
            </div>
          ) : null}
        </li>
      ))}
    </ul>
  )
}
