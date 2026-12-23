import { useEffect, useMemo, type ReactNode } from 'react'
import { useApi } from 'thefactory-ui/headless'
import { createCliImageUpdateLive, type CliImageUpdateSocket } from './cliImageUpdateFixtures'
import { OnFixtures } from './onFixtures'

type ListenedSocket = { onMessage: (message: { data: string }) => void }

/** Forwards the live fixture's `cli:image-update` events into the page socket. */
function HearCliImageUpdates({ socket }: { socket: CliImageUpdateSocket }) {
  const { ws } = useApi()
  useEffect(() => {
    return socket.onSend(({ event, data }) => {
      ;(ws as unknown as ListenedSocket).onMessage({ data: JSON.stringify({ event, data }) })
    })
  }, [ws, socket])
  return null
}

/** Settings on the available image-update fixture, where a click runs the build. */
export function CliImageUpdateLive({ children }: { children: ReactNode }) {
  const live = useMemo(() => createCliImageUpdateLive(), [])
  return (
    <OnFixtures routes={live.routes}>
      <HearCliImageUpdates socket={live.socket} />
      {children}
    </OnFixtures>
  )
}
