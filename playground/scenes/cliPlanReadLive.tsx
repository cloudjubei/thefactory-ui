import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useApi } from 'thefactory-ui/headless'
import { CliConfigsProvider, useCliConfigs } from '../../src/headless/contexts/CliConfigsContext'
import { cliAgentName } from '../../src/headless/utils/cliAgentCardUtils'
import { expandSteps } from './cliAgentCardSteps'
import { CliPlanReadFixture, type CliPlanReadSceneState } from './cliPlanReadFixtures'
import { Acted, OnFixtures } from './onFixtures'

type ListenedSocket = { onMessage: (message: { data: string }) => void }

/** Passes what the fixture's backend sends on to the page's socket. */
function HearFixture({ fixture }: { fixture: CliPlanReadFixture }) {
  const { ws } = useApi()
  useEffect(
    () =>
      fixture.hear((told) =>
        (ws as unknown as ListenedSocket).onMessage({ data: JSON.stringify(told) }),
      ),
    [ws, fixture],
  )
  return null
}

/** Presses Check now on one login once, as a person would. */
function PressedCheckNow({ credentialId }: { credentialId: string }) {
  const { checkCliLogin } = useCliConfigs()
  const pressed = useRef(false)
  useEffect(() => {
    if (pressed.current) return
    pressed.current = true
    checkCliLogin(credentialId)
  }, [checkCliLogin, credentialId])
  return null
}

/** The CLI settings on the fixture of `state`, with Check now pressed on its login and that login's card opened. */
export function CliPlanReadLive({
  state,
  children,
}: {
  state: CliPlanReadSceneState
  children: ReactNode
}) {
  const [fixture] = useState(() => new CliPlanReadFixture(state))
  return (
    <OnFixtures routes={fixture.routes}>
      <HearFixture fixture={fixture} />
      <CliConfigsProvider>
        <PressedCheckNow credentialId={fixture.pressed} />
        <Acted steps={expandSteps([cliAgentName(fixture.pressedCli)])}>{children}</Acted>
      </CliConfigsProvider>
    </OnFixtures>
  )
}
