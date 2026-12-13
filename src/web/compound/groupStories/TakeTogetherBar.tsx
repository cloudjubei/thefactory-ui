import { TAKE_TOGETHER_TEXT, type TakeTogetherView } from '../../../headless'
import { Button } from '../../primitives/Button'
import { Input } from '../../primitives/Input'

/** What the Tickets tab does with tickets picked to take, alone or together. */
export type TakeTogetherActions = {
  /** Pick a ticket that can be taken, or unpick it. Without it, no row can be picked. */
  onTogglePick: (ticketKey: string) => void
  /** Take the picked tickets: one plan, in the first one's chat, any others with it. */
  onTakePicked: () => void
  /** Unpick every ticket. */
  onClearPicks: () => void
  /** What is typed in the reference tickets field. */
  onReferencesChange: (text: string) => void
  /** Put a suggested reference ticket in place of the word being typed. */
  onPickReference: (ticketKey: string) => void
  /** Remove a reference ticket the picked ones suggested. */
  onRemoveSuggested: (ticketKey: string) => void
}

export type TakeTogetherBarProps = Omit<TakeTogetherActions, 'onTogglePick'> & {
  view: TakeTogetherView
}

/**
 * The bar over the Tickets tab while tickets are picked: how many, the keys in
 * the order picked, Take for one and Take together for more, and the
 * reference tickets — the ones the picked tickets suggest, each removable,
 * then keys typed or picked from the tickets read here — read for the plan
 * only.
 */
export default function TakeTogetherBar({
  view,
  onTakePicked,
  onClearPicks,
  onReferencesChange,
  onPickReference,
  onRemoveSuggested,
}: TakeTogetherBarProps) {
  const { references } = view
  return (
    <section
      aria-label={view.label}
      className="sticky top-0 z-10 flex flex-col gap-2 rounded-lg border border-(--accent-primary)/40 bg-(--surface-raised) px-3 py-2.5 shadow-sm"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[12.5px] font-medium text-(--text-primary)">{view.line}</span>
        <span className="flex min-w-0 flex-wrap gap-1">
          {view.keys.map((key) => (
            <span key={key} className="chip">
              {key}
            </span>
          ))}
        </span>
        {view.hint ? <span className="text-[11.5px] text-(--text-muted)">{view.hint}</span> : null}
        <span className="grow" />
        <Button size="sm" variant="ghost" disabled={view.taking} onClick={onClearPicks}>
          {view.clear}
        </Button>
        <Button
          size="sm"
          variant="primary"
          loading={view.taking}
          disabled={!view.canTake}
          onClick={onTakePicked}
        >
          {view.button}
        </Button>
      </div>
      <div className="flex flex-col gap-1">
        <span className="text-[11.5px] font-medium text-(--text-secondary)">
          {references.label}
        </span>
        {references.suggested.length > 0 ? (
          <span className="flex flex-wrap gap-1">
            {references.suggested.map((key) => (
              <Button
                key={key}
                size="sm"
                variant="secondary"
                aria-label={TAKE_TOGETHER_TEXT.removeReference(key)}
                title={TAKE_TOGETHER_TEXT.removeReference(key)}
                disabled={view.taking}
                onClick={() => onRemoveSuggested(key)}
              >
                {key} ×
              </Button>
            ))}
          </span>
        ) : null}
        <Input
          aria-label={references.label}
          value={references.text}
          placeholder={references.placeholder}
          disabled={view.taking}
          onChange={(e) => onReferencesChange(e.target.value)}
        />
      </div>
      {references.suggestions.length > 0 ? (
        <div className="flex flex-wrap gap-1">
          {references.suggestions.map((key) => (
            <Button
              key={key}
              size="sm"
              variant="secondary"
              disabled={view.taking}
              onClick={() => onPickReference(key)}
            >
              {key}
            </Button>
          ))}
        </div>
      ) : null}
      <span className="text-[11.5px] text-(--text-muted)">{references.note}</span>
    </section>
  )
}
