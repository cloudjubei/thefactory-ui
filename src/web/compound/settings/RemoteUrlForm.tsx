import type { FormEvent } from 'react'

import { Alert, Button, Field, Input, Surface } from '../..'
import { IconSave } from '../../icons'

export type RemoteUrlFormProps = {
  url: string
  onUrlChange: (url: string) => void
  /** `Save` draws the save icon; anything else is the button's words. */
  submitLabel: string
  hint: string
  placeholder: string
  error?: string | null
  busy?: boolean
  onSubmit: (url: string) => void
  onCancel?: () => void
}

/** A git remote's URL to set: the field, why it was refused, and the buttons. */
export default function RemoteUrlForm({
  url,
  onUrlChange,
  submitLabel,
  hint,
  placeholder,
  error,
  busy = false,
  onSubmit,
  onCancel,
}: RemoteUrlFormProps) {
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = url.trim()
    if (!trimmed || busy) return
    onSubmit(trimmed)
  }

  return (
    <Surface className="flex flex-col gap-3 p-4" as="form" onSubmit={submit}>
      <Field label="Remote URL" hint={hint}>
        <Input
          value={url}
          onChange={(e) => onUrlChange(e.target.value)}
          placeholder={placeholder}
          autoFocus
        />
      </Field>
      {error && <Alert variant="error">{error}</Alert>}
      <div className="flex gap-2">
        {submitLabel === 'Save' ? (
          <Button
            type="submit"
            variant="secondary"
            size="icon"
            loading={busy}
            disabled={!url.trim()}
            title="Save"
            aria-label="Save"
          >
            <IconSave className="w-4 h-4" />
          </Button>
        ) : (
          <Button type="submit" loading={busy} disabled={!url.trim()}>
            {submitLabel}
          </Button>
        )}
        {onCancel && (
          <Button type="button" variant="secondary" onClick={onCancel} disabled={busy}>
            Cancel
          </Button>
        )}
      </div>
    </Surface>
  )
}
