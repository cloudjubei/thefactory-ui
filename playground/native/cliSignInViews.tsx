import type { ReactNode } from 'react'
import { ScrollView, View } from 'react-native'
import { CliConfigsProvider } from '../../src/headless/contexts/CliConfigsContext'
import type {
  ListCliImageVersionsResponse,
  RedactedCliAuthCacheEntry,
  StartCliAuthLoginData,
} from '../../src/headless/api/generated/types.gen'
import CliAddCredentialForm from '../../src/native/compound/settings/CliAddCredentialForm'
import CliConfigForm from '../../src/native/compound/settings/CliConfigForm'
import CredentialCaptureCard from '../../src/native/compound/chat/CredentialCaptureCard'
import SignInSessionScreen from '../../src/native/compound/signIn/SignInSessionScreen'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import { expandSteps } from '../scenes/cliAgentCardSteps'
import { EndsLater } from '../scenes/cliSignInEndsLater'
import {
  CLI_SIGN_IN_ANTIGRAVITY_BUILT,
  CLI_SIGN_IN_ANTIGRAVITY_INSTALLING,
  CLI_SIGN_IN_ANTIGRAVITY_MISSING,
  CLI_SIGN_IN_CARD,
  CLI_SIGN_IN_CARD_ANTIGRAVITY,
  CLI_SIGN_IN_STORED_ANTIGRAVITY,
  cliSignInRoutes,
  type CliSignInEnding,
} from '../scenes/cliSignInFixtures'
import { Acted, OnFixtures, type SceneStep } from '../scenes/onFixtures'
import type { NativeView } from './views'

const noop = () => {}
const never = () => new Promise<void>(() => {})

type Place = {
  request: StartCliAuthLoginData['body']
  press: string
  render: () => ReactNode
  /** The CLI cards opened before the press. */
  open?: readonly string[]
  stored?: readonly RedactedCliAuthCacheEntry[]
}

const PLACES: Record<string, Place> = {
  add: {
    request: { cli: 'claude-code', label: 'Claude Code' },
    press: 'Authorize',
    render: () => <CliAddCredentialForm onClose={noop} />,
  },
  antigravity: {
    request: { cli: 'antigravity', label: 'Antigravity' },
    press: 'Authorize',
    render: () => <CliAddCredentialForm onClose={noop} initialCli="antigravity" />,
  },
  missing: {
    request: { cli: 'antigravity', label: 'Antigravity' },
    press: 'Install',
    render: () => <CliAddCredentialForm onClose={noop} initialCli="antigravity" />,
  },
  installing: {
    request: { cli: 'antigravity', label: 'Antigravity' },
    press: 'Install',
    render: () => <CliAddCredentialForm onClose={noop} initialCli="antigravity" />,
  },
  again: {
    request: { cli: 'claude-code', label: 'Claude Code (work)', credentialId: 'claude-work' },
    open: ['Claude Code', 'Codex'],
    press: 'Re-authenticate',
    render: () => <CliConfigForm />,
  },
  personal: {
    request: {
      cli: 'antigravity',
      label: 'Antigravity (personal)',
      credentialId: 'antigravity-personal',
    },
    open: ['Antigravity'],
    press: 'Re-authenticate',
    render: () => <CliConfigForm />,
    stored: CLI_SIGN_IN_STORED_ANTIGRAVITY,
  },
  card: {
    request: {
      cli: 'codex',
      label: 'Codex (home)',
      credentialId: 'codex-home',
      captureId: 'cap-cli',
    },
    press: 'Sign in',
    render: () => (
      <CredentialCaptureCard capture={CLI_SIGN_IN_CARD} onSubmit={never} onCancel={never} />
    ),
  },
  personalCard: {
    request: {
      cli: 'antigravity',
      label: 'Antigravity (personal)',
      credentialId: 'antigravity-personal',
      captureId: 'cap-cli',
    },
    press: 'Sign in',
    render: () => (
      <CredentialCaptureCard
        capture={CLI_SIGN_IN_CARD_ANTIGRAVITY}
        onSubmit={never}
        onCancel={never}
      />
    ),
    stored: CLI_SIGN_IN_STORED_ANTIGRAVITY,
  },
}

/** Where a `-failed-page` state starts: the same place on Antigravity, whose failed sign-in names a page to visit. */
const ON_ANTIGRAVITY: Record<string, string> = {
  add: 'antigravity',
  again: 'personal',
  card: 'personalCard',
}

const PLACE_IMAGES: Record<string, ListCliImageVersionsResponse> = {
  antigravity: CLI_SIGN_IN_ANTIGRAVITY_BUILT,
  missing: CLI_SIGN_IN_ANTIGRAVITY_MISSING,
  installing: CLI_SIGN_IN_ANTIGRAVITY_INSTALLING,
  personal: CLI_SIGN_IN_ANTIGRAVITY_BUILT,
}

const ENDINGS: Record<string, CliSignInEnding> = {
  open: 'open',
  failed: 'failed',
  'failed-page': 'failed',
  'timed-out': 'timed-out',
  refused: 'refused',
}

function Phone({ children }: { children: ReactNode }) {
  const { theme } = useNativeTheme()
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.surface.base }}
      contentContainerStyle={{ paddingBottom: 24 }}
    >
      <View style={{ width: 390, maxWidth: '100%', padding: 12, gap: 16 }}>{children}</View>
    </ScrollView>
  )
}

/**
 * A CLI agent's sign-in on a phone, on made-up logins, by the web scene's state
 * ids: `?state=add|again|card` for where it starts, with `-open`, `-failed`,
 * `-failed-page` (the same place on Antigravity), `-timed-out` or `-refused`
 * for the press made and how it went. The app's sign-in screen shows under the
 * place that started it, where the app would push it.
 */
function CliSignIn({ address }: { address: URLSearchParams }) {
  const [start = 'add', how] = (address.get('state') ?? 'add').split(/-(.+)/)
  const where = how === 'failed-page' ? (ON_ANTIGRAVITY[start] ?? start) : start
  const place = PLACES[where] ?? PLACES.add!
  const ending = how ? (ENDINGS[how] ?? 'open') : 'open'
  const steps: SceneStep[] = [
    ...expandSteps(place.open ?? []),
    ...(how ? [{ press: place.press }] : []),
  ]
  return (
    <OnFixtures
      key={address.get('state') ?? 'add'}
      routes={cliSignInRoutes(ending, PLACE_IMAGES[where], place.stored)}
    >
      <CliConfigsProvider>
        <EndsLater ending={how ? ending : 'open'} request={place.request}>
          <Phone>
            <Acted steps={steps}>{place.render()}</Acted>
            <View style={{ height: 420 }}>
              <SignInSessionScreen onClosed={noop} />
            </View>
          </Phone>
        </EndsLater>
      </CliConfigsProvider>
    </OnFixtures>
  )
}

export const CLI_SIGN_IN_VIEWS: NativeView[] = [
  {
    id: 'cli-sign-in',
    title: 'Sign a CLI agent in',
    render: (address) => <CliSignIn address={address} />,
  },
]
