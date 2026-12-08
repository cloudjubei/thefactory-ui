import { DEPLOYMENT_STEP_KINDS } from 'thefactory-tools/constants'
import type { DeploymentStepKind } from 'thefactory-tools/types'
import {
  DEPLOYMENT_ADD_STEP,
  DEPLOYMENT_CANCEL_EDIT,
  DEPLOYMENT_FLAG_CONFIRM,
  DEPLOYMENT_FLAG_FIX,
  DEPLOYMENT_FLAG_OPTIONAL,
  DEPLOYMENT_KIND_LABEL,
  DEPLOYMENT_MOVE_DOWN,
  DEPLOYMENT_MOVE_UP,
  DEPLOYMENT_NEEDS_RUNNING,
  DEPLOYMENT_NEEDS_RUNNING_ADD,
  DEPLOYMENT_NEEDS_RUNNING_PICK,
  DEPLOYMENT_NEEDS_RUNNING_PROJECT,
  DEPLOYMENT_NEEDS_RUNNING_URL,
  DEPLOYMENT_NEEDS_RUNNING_URL_PLACEHOLDER,
  DEPLOYMENT_REMOVE_STEP,
  DEPLOYMENT_SAVE_RECIPE,
  DEPLOYMENT_STEP_KIND_FIELD,
  DEPLOYMENT_STEP_LABEL_FIELD,
  type UseDeploymentRecipeDraft,
} from '../../../headless'
import { IconArrowDown, IconArrowUp, IconDelete, IconPlus } from '../../icons'
import { Button } from '../../primitives/Button'
import { Input } from '../../primitives/Input'
import { NativeSelect } from '../../primitives/NativeSelect'
import { Switch } from '../../primitives/Switch'

export type DeploymentRecipeEditorProps = {
  draft: UseDeploymentRecipeDraft
}

function Problems({ problems }: { problems: readonly string[] }) {
  if (problems.length === 0) return null
  return (
    <ul className="flex flex-col gap-0.5 text-xs text-(--status-stuck-soft-fg)">
      {problems.map((p) => (
        <li key={p}>{p}</li>
      ))}
    </ul>
  )
}

/**
 * The recipe's steps to edit in place: each step's kind, name, the fields its
 * kind takes and its flags, moved, removed or added; a command's projects it
 * needs running, each a project of the group and its url; what is wrong shown
 * on the step it is about, the rest above Save.
 */
export default function DeploymentRecipeEditor({ draft }: DeploymentRecipeEditorProps) {
  return (
    <div className="flex flex-col gap-2.5">
      {draft.steps.map((step, index) => (
        <div
          key={step.id}
          className={`flex flex-col gap-2 rounded-[10px] border bg-(--surface-raised) p-3 ${
            step.problems.length > 0
              ? 'border-(--status-stuck-soft-border)'
              : 'border-(--border-subtle)'
          }`}
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-5 text-right text-[11px] text-(--text-muted) tabular-nums">
              {step.number}
            </span>
            <NativeSelect
              size="sm"
              className="w-40"
              aria-label={DEPLOYMENT_STEP_KIND_FIELD}
              value={step.kind}
              onChange={(e) => draft.setKind(index, e.target.value as DeploymentStepKind)}
            >
              {DEPLOYMENT_STEP_KINDS.map((kind) => (
                <option key={kind} value={kind}>
                  {DEPLOYMENT_KIND_LABEL[kind]}
                </option>
              ))}
            </NativeSelect>
            <Input
              size="sm"
              className="min-w-40 flex-1"
              aria-label={DEPLOYMENT_STEP_LABEL_FIELD}
              placeholder={DEPLOYMENT_STEP_LABEL_FIELD}
              value={step.label}
              onChange={(e) => draft.setField(index, 'label', e.target.value)}
            />
            <Button
              variant="ghost"
              size="icon"
              aria-label={DEPLOYMENT_MOVE_UP}
              disabled={index === 0}
              onClick={() => draft.move(index, -1)}
            >
              <IconArrowUp className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label={DEPLOYMENT_MOVE_DOWN}
              disabled={index === draft.steps.length - 1}
              onClick={() => draft.move(index, 1)}
            >
              <IconArrowDown className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label={DEPLOYMENT_REMOVE_STEP}
              onClick={() => draft.remove(index)}
            >
              <IconDelete className="h-4 w-4" />
            </Button>
          </div>
          <div className="grid grid-cols-1 gap-2 pl-7 sm:grid-cols-2">
            {step.fields.map((field) => (
              <label
                key={field.key}
                className="flex flex-col gap-1 text-[11px] text-(--text-muted)"
              >
                {field.label}
                <Input
                  size="sm"
                  className={field.mono ? 'font-mono' : undefined}
                  placeholder={field.placeholder}
                  value={field.value}
                  inputMode={field.key === 'timeoutMinutes' ? 'numeric' : undefined}
                  onChange={(e) => draft.setField(index, field.key, e.target.value)}
                />
              </label>
            ))}
          </div>
          {step.takesNeedsRunning ? (
            <div className="flex flex-col gap-1.5 pl-7">
              <span className="text-[11px] text-(--text-muted)">{DEPLOYMENT_NEEDS_RUNNING}</span>
              {step.needsRunning.map((need, i) => (
                <div key={i} className="flex flex-wrap items-center gap-2">
                  <NativeSelect
                    size="sm"
                    className="w-48"
                    aria-label={DEPLOYMENT_NEEDS_RUNNING_PROJECT}
                    value={need.projectId}
                    onChange={(e) => draft.setNeed(index, i, 'projectId', e.target.value)}
                  >
                    <option value="">{DEPLOYMENT_NEEDS_RUNNING_PICK}</option>
                    {need.projectId &&
                    !draft.neededProjects.some((p) => p.id === need.projectId) ? (
                      <option value={need.projectId}>{need.projectId}</option>
                    ) : null}
                    {draft.neededProjects.map((project) => (
                      <option key={project.id} value={project.id}>
                        {project.title}
                      </option>
                    ))}
                  </NativeSelect>
                  <Input
                    size="sm"
                    className="min-w-48 flex-1 font-mono"
                    aria-label={DEPLOYMENT_NEEDS_RUNNING_URL}
                    placeholder={DEPLOYMENT_NEEDS_RUNNING_URL_PLACEHOLDER}
                    value={need.url}
                    onChange={(e) => draft.setNeed(index, i, 'url', e.target.value)}
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={DEPLOYMENT_REMOVE_STEP}
                    onClick={() => draft.removeNeed(index, i)}
                  >
                    <IconDelete className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              <Button
                variant="ghost"
                size="sm"
                className="self-start"
                onClick={() => draft.addNeed(index)}
              >
                <IconPlus className="h-4 w-4" />
                {DEPLOYMENT_NEEDS_RUNNING_ADD}
              </Button>
            </div>
          ) : null}
          <div className="flex flex-wrap items-center gap-4 pl-7">
            <Switch
              checked={step.optional}
              onCheckedChange={(on) => draft.setFlag(index, 'optional', on)}
              label={DEPLOYMENT_FLAG_OPTIONAL}
            />
            {step.takesFixWithAgent ? (
              <Switch
                checked={step.fixWithAgent}
                onCheckedChange={(on) => draft.setFlag(index, 'fixWithAgent', on)}
                label={DEPLOYMENT_FLAG_FIX}
              />
            ) : null}
            {step.takesConfirm ? (
              <Switch
                checked={step.confirm}
                onCheckedChange={(on) => draft.setFlag(index, 'confirm', on)}
                label={DEPLOYMENT_FLAG_CONFIRM}
              />
            ) : null}
          </div>
          <div className="pl-7">
            <Problems problems={step.problems} />
          </div>
        </div>
      ))}
      <Problems problems={draft.recipeProblems} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="ghost" size="sm" onClick={draft.add}>
          <IconPlus className="h-4 w-4" />
          {DEPLOYMENT_ADD_STEP}
        </Button>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={draft.cancel} disabled={draft.saving}>
            {DEPLOYMENT_CANCEL_EDIT}
          </Button>
          <Button
            variant="primary"
            size="sm"
            loading={draft.saving}
            onClick={() => void draft.save()}
          >
            {DEPLOYMENT_SAVE_RECIPE}
          </Button>
        </div>
      </div>
    </div>
  )
}
