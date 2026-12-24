import { useCallback, useRef, useState } from 'react'

import { useOptionalAppSettings } from '../contexts/AppSettingsContext'
import { cliAgentCardOpen, withCliAgentCardOpen } from '../utils/cliAgentCardUtils'

export type UseCliAgentCardsOpen = {
  isOpen: (cli: string) => boolean
  toggle: (cli: string) => void
}

/**
 * Which CLI agent cards are open in Settings. Remembered per CLI on the device
 * in the app settings; without them it lasts while the view is open.
 */
export function useCliAgentCardsOpen(): UseCliAgentCardsOpen {
  const app = useOptionalAppSettings()
  const [session, setSession] = useState<Record<string, boolean>>({})
  const saved = app ? app.settings.userPreferences.openCliAgentCards : session
  const latest = useRef(saved)
  latest.current = saved
  const setUserPreferences = app?.setUserPreferences

  const isOpen = useCallback((cli: string) => cliAgentCardOpen(saved, cli), [saved])
  const toggle = useCallback(
    (cli: string) => {
      const next = withCliAgentCardOpen(latest.current, cli, !cliAgentCardOpen(latest.current, cli))
      latest.current = next
      if (setUserPreferences) setUserPreferences({ openCliAgentCards: next })
      else setSession(next)
    },
    [setUserPreferences],
  )
  return { isOpen, toggle }
}
