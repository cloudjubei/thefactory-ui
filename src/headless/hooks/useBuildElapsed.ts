import { useEffect, useState } from 'react'

import { formatBuildElapsed } from '../utils/cliImageView'

/**
 * How long an image build has run, as m:ss, counted each second; read once
 * against `fixedNow` (epoch ms) when given, with no timer.
 */
export function useBuildElapsed(startedAt: string, fixedNow?: number): string {
  const [clock, setClock] = useState(() => Date.now())
  const ticking = fixedNow === undefined
  useEffect(() => {
    if (!ticking) return
    const id = setInterval(() => setClock(Date.now()), 1000)
    return () => clearInterval(id)
  }, [ticking])
  return formatBuildElapsed((fixedNow ?? clock) - Date.parse(startedAt))
}
