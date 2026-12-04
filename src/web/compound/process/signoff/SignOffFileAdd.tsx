import { useRef } from 'react'

import {
  SIGN_OFF_FILE_TEXT,
  type SignOffFilePlace,
  type SignOffFileTarget,
  type UseSignOffFiles,
} from '../../../../headless'
import { IconAttach } from '../../../icons'
import Alert from '../../../primitives/Alert'
import { Button } from '../../../primitives/Button'

export type SignOffFileAddProps = {
  /** Where a file can go: one button each. Nothing shows without one. */
  places: readonly SignOffFilePlace[]
  files: UseSignOffFiles
}

/**
 * "Add a file" at a sign-off: a screenshot, an email render or any file of the
 * person's own, filed as theirs so the sign-off and the ticket update see it.
 * Says at once which file is on its way. Native peer: `native/…/SignOffFileAdd`.
 */
export default function SignOffFileAdd({ places, files }: SignOffFileAddProps) {
  const input = useRef<HTMLInputElement>(null)
  const chosen = useRef<SignOffFileTarget | null>(null)
  if (places.length === 0) return null
  const last = files.added.at(-1)

  const onFile = (file: File | undefined) => {
    if (input.current) input.current.value = ''
    const target = chosen.current
    if (!file || !target) return
    void files.add(target, { name: file.name, size: file.size, blob: file })
  }

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className="flex flex-wrap items-center gap-2">
        {places.map((place) => (
          <Button
            key={place.key}
            size="sm"
            variant="secondary"
            disabled={files.adding !== null}
            onClick={() => {
              chosen.current = place.target
              input.current?.click()
            }}
          >
            <IconAttach className="size-3.5" />
            {place.label}
          </Button>
        ))}
        <input
          ref={input}
          type="file"
          hidden
          aria-hidden
          tabIndex={-1}
          onChange={(e) => onFile(e.target.files?.[0])}
        />
      </div>
      {files.adding ? (
        <span className="text-[11.5px] text-(--text-secondary)" aria-live="polite">
          {SIGN_OFF_FILE_TEXT.adding(files.adding)}
        </span>
      ) : last ? (
        <span className="text-[11.5px] text-(--text-secondary)" aria-live="polite">
          {SIGN_OFF_FILE_TEXT.added(last.name)}
        </span>
      ) : null}
      {files.error ? <Alert variant="error">{files.error}</Alert> : null}
    </div>
  )
}
