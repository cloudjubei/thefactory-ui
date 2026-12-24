import { useEffect, useMemo, type ReactNode } from 'react'
import { CliConfigsProvider, useCliConfigs } from '../../src/headless/contexts/CliConfigsContext'
import {
  CLI_AGENT_CARDS_SIGN_IN,
  cliAgentCardsFixture,
  type CliAgentCardsState,
} from './cliAgentCardsFixtures'
import { HearSocket } from './cliImageUpdateLive'
import { EndsLater } from './cliSignInEndsLater'
import { Acted, OnFixtures } from './onFixtures'
import { usePageBusy } from './pageBusy'

/** Long enough for the view to have seen the build running, so it confirms it. */
const BUILD_SEEN_MS = 150

/** Finishes the running build once the view shows it, as the backend would tell it. */
function EndBuild({ end }: { end: () => void }) {
  const { cliImageVersions, cliImagesLoading } = useCliConfigs()
  const running = cliImageVersions.some((row) => row.state === 'updating')
  usePageBusy(cliImagesLoading || running)
  useEffect(() => {
    if (!running) return
    const timer = setTimeout(end, BUILD_SEEN_MS)
    return () => clearTimeout(timer)
  }, [running, end])
  return null
}

/** The CLI settings on the fixture of `state`, with what the state presses pressed. */
export function CliAgentCardsLive({
  state,
  children,
}: {
  state: CliAgentCardsState
  children: ReactNode
}) {
  const fixture = useMemo(() => cliAgentCardsFixture(state), [state])
  const ending = state.signIn === 'failed' ? 'failed' : 'open'
  return (
    <OnFixtures routes={fixture.routes}>
      <HearSocket socket={fixture.socket} />
      <CliConfigsProvider>
        {state.buildEnds ? <EndBuild end={fixture.endBuild} /> : null}
        <EndsLater ending={ending} request={CLI_AGENT_CARDS_SIGN_IN}>
          <Acted steps={state.steps ?? []}>{children}</Acted>
        </EndsLater>
      </CliConfigsProvider>
    </OnFixtures>
  )
}
