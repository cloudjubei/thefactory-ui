import { useCallback, useEffect, useState } from 'react'
import {
  ATTACHED_HTML_SETTINGS_KEY,
  ATTACHED_HTML_SETTING_LABELS,
} from 'thefactory-tools/constants'
import type { AttachedHtmlSettings } from 'thefactory-tools/types'
import { attachedHtmlSettingsOf } from 'thefactory-tools/utils'
import { getUserSetting, putUserSetting, type PutUserSettingData } from '../api'
import { useAuth } from '../api/AuthContext'

/** The setting as the person's Settings read it: on unless stored off. */
export async function readAttachedHtmlSettings(): Promise<AttachedHtmlSettings> {
  const { data } = await getUserSetting({
    path: { key: ATTACHED_HTML_SETTINGS_KEY },
    throwOnError: true,
  })
  return attachedHtmlSettingsOf(data?.value)
}

/** Stores the setting; the backend serves attached HTML files, and the agent's session, by it. */
export async function writeAttachedHtmlSettings(settings: AttachedHtmlSettings): Promise<void> {
  await putUserSetting({
    path: { key: ATTACHED_HTML_SETTINGS_KEY },
    body: { value: settings as unknown as PutUserSettingData['body']['value'] },
    throwOnError: true,
  })
}

export type UseAttachedHtmlSettings = {
  /**
   * Whether attached HTML files run their own scripts, for the account signed in: null until the
   * first answer, and while the read failed (see `readError`).
   */
  runScripts: boolean | null
  /**
   * The read failed: the stored value is unknown and the backend serves attached HTML files with
   * scripts off meanwhile, so show this, never the default.
   */
  readError: Error | null
  /** `Run scripts in attached HTML files`. */
  label: string
  /** The last write that failed; the switch went back. */
  saveError: Error | null
  /** Changes it at once, writes it, and goes back if the write fails. */
  setRunScripts: (runScripts: boolean) => Promise<void>
}

type AccountSetting = {
  token: string | null
  runScripts: boolean | null
  readError: Error | null
  /** Changed here before the read answered: the read does not overwrite it. */
  changed: boolean
}

const blank = (token: string | null): AccountSetting => ({
  token,
  runScripts: null,
  readError: null,
  changed: false,
})

const asError = (err: unknown) => (err instanceof Error ? err : new Error(String(err)))

/**
 * The one setting "Run scripts in attached HTML files", read for each account signed in (again
 * when the account changes), changed optimistically.
 */
export function useAttachedHtmlSettings(): UseAttachedHtmlSettings {
  const { token } = useAuth()
  const [setting, setSetting] = useState<AccountSetting>(() => blank(token))
  const [saveError, setSaveError] = useState<Error | null>(null)
  const current = setting.token === token ? setting : blank(token)

  useEffect(() => {
    setSetting((now) => (now.token === token ? now : blank(token)))
    if (!token) return
    let live = true
    readAttachedHtmlSettings().then(
      (settings) => {
        if (!live) return
        setSetting((now) =>
          now.token !== token || now.changed
            ? now
            : { ...now, runScripts: settings.runScripts, readError: null },
        )
      },
      (err: unknown) => {
        if (!live) return
        setSetting((now) =>
          now.token !== token || now.changed ? now : { ...now, readError: asError(err) },
        )
      },
    )
    return () => {
      live = false
    }
  }, [token])

  const setRunScripts = useCallback(
    async (next: boolean) => {
      const before = current
      setSetting({ ...current, runScripts: next, readError: null, changed: true })
      setSaveError(null)
      try {
        await writeAttachedHtmlSettings({ runScripts: next })
      } catch (err) {
        setSetting((now) => (now.token === before.token ? before : now))
        setSaveError(asError(err))
      }
    },
    [current],
  )

  return {
    runScripts: current.runScripts,
    readError: current.readError,
    label: ATTACHED_HTML_SETTING_LABELS.runScripts,
    saveError,
    setRunScripts,
  }
}
