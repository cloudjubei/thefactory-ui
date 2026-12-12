import type { TicketMoveFieldView } from '../../../headless'
import TicketMoveField from './TicketMoveField'

export type TicketMoveFieldsProps = {
  fields: readonly TicketMoveFieldView[]
  /** The tickets the person unticked, by key: every offered move is made unless it is here. */
  unticked: Readonly<Record<string, boolean>>
  onToggle: (ticketKey: string, ticked: boolean) => void
  disabled?: boolean
}

/** A launch's tickets, one field each in the order linked: every ticket the group story takes. */
export default function TicketMoveFields({
  fields,
  unticked,
  onToggle,
  disabled = false,
}: TicketMoveFieldsProps) {
  if (fields.length === 0) return null
  return (
    <div className="flex flex-col gap-1.5">
      {fields.map((field) => (
        <TicketMoveField
          key={field.ticketKey}
          field={field}
          ticked={!unticked[field.ticketKey]}
          onToggle={(ticked) => onToggle(field.ticketKey, ticked)}
          disabled={disabled}
        />
      ))}
    </div>
  )
}
