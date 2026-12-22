import { useState } from 'react'
import type { DeploymentVersionPick } from 'thefactory-tools/types'
import {
  DEPLOYMENT_VERSION_NOTE,
  deploymentVersionAnswer,
  type DeploymentVersionAskView,
} from '../../../headless'
import { Button } from '../../primitives/Button'
import { Input } from '../../primitives/Input'

export type DeploymentVersionAskProps = {
  ask: DeploymentVersionAskView
  /** The amber callout the run's asks are drawn in. */
  className: string
  acting: boolean
  /** Bump to `versions`, or with none build the current versions again. */
  onAnswer: (versions?: DeploymentVersionPick[]) => void
  /** Stop the deployment; absent when it cannot be stopped. */
  onStop?: () => void
}

/**
 * Which version this build is: one field per target, the next patch typed
 * in, its build going up by one; bump to it and build, build the current
 * version again, or stop.
 */
export default function DeploymentVersionAsk({
  ask,
  className,
  acting,
  onAnswer,
  onStop,
}: DeploymentVersionAskProps) {
  const [typed, setTyped] = useState<Record<string, string>>({})
  const answer = deploymentVersionAnswer(ask, typed)
  return (
    <div className={className}>
      <div className="text-[13px] font-semibold text-(--text-primary)">{ask.question}</div>
      <div className="flex flex-col gap-1.5">
        {ask.targets.map((target) => (
          <div key={target.label} className="flex flex-col gap-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="w-28 shrink-0 truncate text-xs font-medium text-(--text-primary)">
                {target.label}
              </span>
              <div className="w-28">
                <Input
                  size="sm"
                  value={typed[target.label] ?? target.proposed}
                  onChange={(e) => setTyped({ ...typed, [target.label]: e.target.value })}
                  aria-label={target.label}
                  invalid={!!answer.problems[target.label]}
                  spellCheck={false}
                  className="font-mono"
                />
              </div>
              <span className="text-xs text-(--text-muted) tabular-nums">
                {DEPLOYMENT_VERSION_NOTE(target.current, target.build)}
              </span>
            </div>
            {answer.problems[target.label] ? (
              <span className="pl-30 text-[11.5px] text-(--status-stuck-soft-fg)">
                {answer.problems[target.label]}
              </span>
            ) : null}
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex flex-wrap items-center gap-2">
        <Button
          variant="primary"
          size="sm"
          disabled={acting || !answer.versions}
          onClick={() => answer.versions && onAnswer(answer.versions)}
        >
          {answer.bump}
        </Button>
        <Button variant="secondary" size="sm" disabled={acting} onClick={() => onAnswer()}>
          {answer.keep}
        </Button>
        {onStop ? (
          <Button variant="ghost" size="sm" onClick={onStop}>
            {ask.stop}
          </Button>
        ) : null}
      </div>
    </div>
  )
}
