import {
  GROUP_RUN_ADD_LEG_NO_AFTER,
  GROUP_RUN_ADD_LEG_TEXT,
  type GroupRunAddLegButtonView,
  type GroupRunAddLegOption,
  type GroupRunAddLegView,
} from '../../../headless'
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

/**
 * "Add a repo" on a group run's page: any project — one outside the group
 * joins it — on one of its stories or one started from the group story, and
 * the leg it starts after. Native peer: `native/compound/process/GroupRunAddLegDialog`.
 */
export default function GroupRunAddLegDialog({
  view,
  picked,
  onClose,
  onPickProject,
  onPickStory,
  onPickAfter,
  onConfirm,
}: GroupRunAddLegDialogProps) {
  return (
    <Modal
      isOpen
      onClose={onClose}
      title={view.title}
      size="md"
      footer={
        <div className="flex justify-end gap-2">
          <Button size="sm" variant="ghost" onClick={onClose}>
            {view.cancel}
          </Button>
          <Button
            size="sm"
            variant="primary"
            disabled={!view.canConfirm}
            onClick={() => void onConfirm()}
          >
            {view.confirm}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-3">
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
          <p className="m-0 text-[12.5px] text-(--text-secondary)">{view.storiesNote}</p>
        ) : null}
        <Field label={view.afterLabel}>
          <Choice
            value={picked.after ?? GROUP_RUN_ADD_LEG_NO_AFTER}
            placeholder={GROUP_RUN_ADD_LEG_TEXT.afterNone}
            options={view.after}
            onPick={onPickAfter}
          />
        </Field>
        {view.summary ? (
          <p className="m-0 text-[12.5px] text-(--text-secondary)">{view.summary}</p>
        ) : null}
      </div>
    </Modal>
  )
}

/** The page's "Add a repo": off with the run's reason when it takes none. */
export function GroupRunAddLegButton({
  view,
  onOpen,
}: {
  view: GroupRunAddLegButtonView
  onOpen: () => void
}) {
  return (
    <span title={view.closed}>
      <Button
        size="sm"
        variant="secondary"
        disabled={view.closed !== undefined || view.adding !== undefined}
        loading={view.adding !== undefined}
        onClick={onOpen}
      >
        {view.label}
      </Button>
    </span>
  )
}
