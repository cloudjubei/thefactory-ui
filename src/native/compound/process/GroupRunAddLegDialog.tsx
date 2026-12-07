import { useState } from 'react'
import { Text, View } from 'react-native'
import {
  GROUP_RUN_ADD_LEG_NO_AFTER,
  GROUP_RUN_ADD_LEG_TEXT,
  type GroupRunAddLegButtonView,
  type GroupRunAddLegOption,
  type GroupRunAddLegView,
} from '../../../headless'
import { nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import Alert from '../../primitives/Alert'
import { Button } from '../../primitives/Button'
import Field from '../../primitives/Field'
import { Modal } from '../../primitives/Modal'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../primitives/Select'

export type GroupRunAddLegDialogProps = {
  view: GroupRunAddLegView
  onClose: () => void
  onPickProject: (projectId: string) => void
  onPickStory: (storyId: string) => void
  onPickAfter: (legId: string) => void
  onConfirm: () => unknown
  /** What is picked, so each list shows it. */
  picked: { projectId?: string; storyId?: string; after?: string }
}

const optionText = (option: GroupRunAddLegOption) =>
  option.hint ? `${option.label} · ${option.hint}` : option.label

function Choice({
  value,
  placeholder,
  options,
  onPick,
}: {
  value: string | undefined
  placeholder: string
  options: readonly GroupRunAddLegOption[]
  onPick: (value: string) => void
}) {
  return (
    <Select
      value={value ?? ''}
      onValueChange={(next) => {
        if (next) onPick(next)
      }}
    >
      <SelectTrigger>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {optionText(option)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

/** Native peer of web's `GroupRunAddLegDialog`: "Add a repo" on a group run's page. */
export default function GroupRunAddLegDialog({
  view,
  picked,
  onClose,
  onPickProject,
  onPickStory,
  onPickAfter,
  onConfirm,
}: GroupRunAddLegDialogProps) {
  const { theme } = useNativeTheme()
  const note = { fontSize: 13, color: theme.text.secondary }
  return (
    <Modal
      isOpen
      onClose={onClose}
      title={view.title}
      size="md"
      footer={
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: nativeSpace[2] }}>
          <Button size="sm" variant="ghost" onPress={onClose}>
            {view.cancel}
          </Button>
          <Button
            size="sm"
            variant="primary"
            disabled={!view.canConfirm}
            onPress={() => void onConfirm()}
          >
            {view.confirm}
          </Button>
        </View>
      }
    >
      <View style={{ gap: nativeSpace[3] }}>
        {view.error ? <Alert variant="error">{view.error}</Alert> : null}
        <Field label={view.projectLabel}>
          <Choice
            value={picked.projectId}
            placeholder={GROUP_RUN_ADD_LEG_TEXT.projectPlaceholder}
            options={view.projects}
            onPick={onPickProject}
          />
        </Field>
        {picked.projectId && view.stories.length > 0 ? (
          <Field label={view.storyLabel} {...(view.storiesNote ? { hint: view.storiesNote } : {})}>
            <Choice
              value={picked.storyId}
              placeholder={GROUP_RUN_ADD_LEG_TEXT.storyPlaceholder}
              options={view.stories}
              onPick={onPickStory}
            />
          </Field>
        ) : view.storiesNote ? (
          <Text style={note}>{view.storiesNote}</Text>
        ) : null}
        <Field label={view.afterLabel}>
          <Choice
            value={picked.after ?? GROUP_RUN_ADD_LEG_NO_AFTER}
            placeholder={GROUP_RUN_ADD_LEG_TEXT.afterNone}
            options={view.after}
            onPick={onPickAfter}
          />
        </Field>
        {view.summary ? <Text style={note}>{view.summary}</Text> : null}
      </View>
    </Modal>
  )
}

/**
 * Native peer of web's `GroupRunAddLegButton`. A phone has no hover, so while
 * the run takes no repo a press says why instead of opening the dialog.
 */
export function GroupRunAddLegButton({
  view,
  onOpen,
}: {
  view: GroupRunAddLegButtonView
  onOpen: () => void
}) {
  const { theme } = useNativeTheme()
  const [why, setWhy] = useState(false)
  return (
    <View style={{ gap: nativeSpace[1] }}>
      <Button
        size="sm"
        variant="secondary"
        disabled={view.adding !== undefined}
        loading={view.adding !== undefined}
        style={view.closed ? { opacity: 0.5 } : undefined}
        accessibilityHint={view.closed}
        onPress={() => (view.closed ? setWhy((shown) => !shown) : onOpen())}
      >
        {view.label}
      </Button>
      {why && view.closed ? (
        <Text style={{ fontSize: 12, color: theme.text.secondary }}>{view.closed}</Text>
      ) : null}
    </View>
  )
}
