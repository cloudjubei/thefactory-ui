import { View } from 'react-native'

import type { TicketMoveFieldView } from '../../../headless'
import { nativeSpace } from '../../../tokens/native'
import TicketMoveField from './TicketMoveField'

export type TicketMoveFieldsProps = {
  fields: readonly TicketMoveFieldView[]
  /** The tickets the person unticked, by key: every offered move is made unless it is here. */
  unticked: Readonly<Record<string, boolean>>
  onToggle: (ticketKey: string, ticked: boolean) => void
  disabled?: boolean
}

/**
 * Native peer of [web's `TicketMoveFields`](../../../web/compound/chat/TicketMoveFields.tsx):
 * a launch's tickets, one field each in the order linked.
 */
export default function TicketMoveFields({
  fields,
  unticked,
  onToggle,
  disabled = false,
}: TicketMoveFieldsProps) {
  if (fields.length === 0) return null
  return (
    <View style={{ gap: nativeSpace[2] }}>
      {fields.map((field) => (
        <TicketMoveField
          key={field.ticketKey}
          field={field}
          ticked={!unticked[field.ticketKey]}
          onToggle={(ticked) => onToggle(field.ticketKey, ticked)}
          disabled={disabled}
        />
      ))}
    </View>
  )
}
