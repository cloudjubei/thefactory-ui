import type { ReactNode } from 'react'
import { CliAddCredentialForm, CliConfigForm, SignInSessionHost } from 'thefactory-ui/web'
import { CliConfigsProvider } from '../../src/headless/contexts/CliConfigsContext'
import type { StartCliAuthLoginData } from '../../src/headless/api/generated/types.gen'
import CredentialCaptureCard from '../../src/web/compound/chat/CredentialCaptureCard'
import type { Scene } from '../showcase/types'
import { Dock } from './askRows'
import { expandSteps } from './cliAgentCardSteps'
import { EndsLater } from './cliSignInEndsLater'
import {
  CLI_SIGN_IN_ANTIGRAVITY_BUILT,
  CLI_SIGN_IN_ANTIGRAVITY_INSTALLING,
  CLI_SIGN_IN_ANTIGRAVITY_MISSING,
  CLI_SIGN_IN_CARD,
  CLI_SIGN_IN_CARD_ANTIGRAVITY,
  CLI_SIGN_IN_STORED_ANTIGRAVITY,
  cliSignInRoutes,
  type CliSignInEnding,
} from './cliSignInFixtures'
import type {
  ListCliImageVersionsResponse,
  RedactedCliAuthCacheEntry,
} from '../../src/headless/api/generated/types.gen'
import type { CliTool } from '../../src/headless/api'
import { SHOWCASE_SIGN_IN_OPENER } from './signInSessionFixtures'
import { Acted, OnFixtures, type SceneStep } from './onFixtures'

const never = () => new Promise<void>(() => {})

/** A connected CLI view on made-up logins, its press made for the state, with the app's sign-in view over it. */
function Connected({
  ending = 'open',
  request,
  steps = [],
  images,
  stored,
  children,
}: {
  ending?: CliSignInEnding
  request: StartCliAuthLoginData['body']
  steps?: readonly SceneStep[]
  images?: ListCliImageVersionsResponse
  stored?: readonly RedactedCliAuthCacheEntry[]
  children: ReactNode
}) {
  return (
    <OnFixtures
      key={`${ending}-${steps.length}-${request.cli}-${images?.images[0]?.state ?? 'default'}`}
      routes={cliSignInRoutes(ending, images, stored)}
    >
      <CliConfigsProvider>
        <EndsLater ending={steps.length ? ending : 'open'} request={request}>
          <Acted steps={steps}>{children}</Acted>
          <SignInSessionHost opener={SHOWCASE_SIGN_IN_OPENER} />
        </EndsLater>
      </CliConfigsProvider>
    </OnFixtures>
  )
}

const NEW_CLAUDE = { cli: 'claude-code' as const, label: 'Claude Code' }
const NEW_ANTIGRAVITY = { cli: 'antigravity' as const, label: 'Antigravity' }
const AGAIN_CLAUDE = {
  cli: 'claude-code' as const,
  label: 'Claude Code (work)',
  credentialId: 'claude-work',
}
const AGAIN_ANTIGRAVITY = {
  cli: 'antigravity' as const,
  label: 'Antigravity (personal)',
  credentialId: 'antigravity-personal',
}
const CARD_CODEX = {
  cli: 'codex' as const,
  label: 'Codex (home)',
  credentialId: 'codex-home',
  captureId: 'cap-cli',
}
const CARD_ANTIGRAVITY = { ...AGAIN_ANTIGRAVITY, captureId: 'cap-cli' }

const AUTHORIZE: SceneStep[] = [{ press: 'Authorize' }]
const SIGN_IN_AGAIN: SceneStep[] = [{ press: 'Re-authenticate' }]
const OPENED = expandSteps(['Claude Code', 'Codex'])
const OPENED_ANTIGRAVITY = expandSteps(['Antigravity'])
const CARD_SIGN_IN: SceneStep[] = [{ press: 'Sign in' }]

function AddLogin({
  ending,
  pressed,
  initialCli,
  images,
}: {
  ending?: CliSignInEnding
  pressed?: boolean
  initialCli?: CliTool
  images?: ListCliImageVersionsResponse
}) {
  return (
    <Connected
      request={initialCli === 'antigravity' ? NEW_ANTIGRAVITY : NEW_CLAUDE}
      {...(ending ? { ending } : {})}
      {...(pressed ? { steps: AUTHORIZE } : {})}
      {...(images ? { images } : {})}
    >
      <div className="w-[480px] max-w-full rounded-lg border border-(--border-subtle) p-4">
        <CliAddCredentialForm onClose={() => {}} {...(initialCli ? { initialCli } : {})} />
      </div>
    </Connected>
  )
}

function Logins({
  ending,
  pressed,
  antigravity,
}: {
  ending?: CliSignInEnding
  pressed?: boolean
  antigravity?: boolean
}) {
  const opened = antigravity ? OPENED_ANTIGRAVITY : OPENED
  return (
    <Connected
      request={antigravity ? AGAIN_ANTIGRAVITY : AGAIN_CLAUDE}
      {...(ending ? { ending } : {})}
      steps={pressed ? [...opened, ...SIGN_IN_AGAIN] : opened}
      {...(antigravity
        ? { stored: CLI_SIGN_IN_STORED_ANTIGRAVITY, images: CLI_SIGN_IN_ANTIGRAVITY_BUILT }
        : {})}
    >
      <div className="w-full max-w-[1000px]">
        <CliConfigForm />
      </div>
    </Connected>
  )
}

function Card({
  ending,
  pressed,
  antigravity,
}: {
  ending?: CliSignInEnding
  pressed?: boolean
  antigravity?: boolean
}) {
  return (
    <Connected
      request={antigravity ? CARD_ANTIGRAVITY : CARD_CODEX}
      {...(ending ? { ending } : {})}
      {...(pressed ? { steps: CARD_SIGN_IN } : {})}
      {...(antigravity ? { stored: CLI_SIGN_IN_STORED_ANTIGRAVITY } : {})}
    >
      <Dock>
        <CredentialCaptureCard
          capture={antigravity ? CLI_SIGN_IN_CARD_ANTIGRAVITY : CLI_SIGN_IN_CARD}
          onSubmit={never}
          onCancel={never}
        />
      </Dock>
    </Connected>
  )
}

export const CLI_SIGN_IN_SCENES: Scene[] = [
  {
    id: 'cli-sign-in',
    title: 'Sign a CLI agent in',
    component: 'CliAddCredentialForm, CliConfigForm, CredentialCaptureCard (cli-login)',
    group: 'Settings',
    wide: true,
    description:
      'Claude Code, Cursor Agent, Codex and Antigravity are signed in inside the app, through the same sign-in view as every other sign-in (see "Sign in inside the app"); the sign-in itself never opens the person’s own browser, and no sign-in link or code box is drawn here any more. Three places start it: Authorize in Settings → LLM → CLI agents → Add credential (a new login), Re-authenticate on a stored login (the same login signed in again, so everything using it keeps working), and Sign in on the agent’s sign-in card in a chat. The press is busy at once, and the sign-in view opens with the provider’s page and what it asks for: for Claude Code a Code field (filled by itself once the page shows the code), for Codex a one-time code to enter on the page, for Cursor Agent the page alone. A second press while the first is on its way asks for nothing; pressed again once it is open, the same sign-in shows again. While it is open the place that started it reads Signing in…. Once the login is saved the view goes by itself, the login list reads it again (the add dialog closes, the card turns Signed in). A sign-in that failed or was open too long leaves why where it was pressed; one closed by hand leaves nothing. Decided 2026-12-24: a reason that names a page, such as Google asking for Antigravity’s account to be verified, shows that page as a link named by its site, opening in the device’s own browser, in all three places; every other failure line on a stored login (Check now’s plan line, the tests, the image update) does the same, and so does an image install that failed or did not start. A link opens the address a browser reads from the words and is named by the site that address is on; an address cut short with …, or whose site is written in look-alike letters, stays as words. The stored logins’ cards are opened here; Re-authenticate on a collapsed card is in Collapsed CLI agent cards. Fixed made-up data: the states that end do so a moment after the press.',
    states: [
      {
        id: 'add',
        title: 'Add a login',
        description: 'Pick the CLI and a name, then Authorize.',
        render: () => <AddLogin />,
      },
      {
        id: 'add-open',
        title: 'Add a login: signing in',
        description:
          'Authorize pressed: the sign-in view shows Claude Code’s prompt, the form reads Signing in….',
        render: () => <AddLogin pressed />,
      },
      {
        id: 'add-failed',
        title: 'Add a login: the sign-in failed',
        description: 'The view went; the login’s own reason stays above the form.',
        render: () => <AddLogin pressed ending="failed" />,
      },
      {
        id: 'add-failed-page',
        title: 'Add a login: the sign-in failed, naming a page to visit',
        description:
          'Antigravity’s login stopped on Google’s account check: its reason stays above the form, and the page it names is a link, named by its site, that opens in the device’s own browser.',
        render: () => (
          <AddLogin
            pressed
            ending="failed"
            initialCli="antigravity"
            images={CLI_SIGN_IN_ANTIGRAVITY_BUILT}
          />
        ),
      },
      {
        id: 'add-timed-out',
        title: 'Add a login: open too long',
        render: () => <AddLogin pressed ending="timed-out" />,
      },
      {
        id: 'add-refused',
        title: 'Add a login: the sign-in did not start',
        description:
          'The backend refused the press; the form is back as it was, with the backend’s reason (the showcase’s stand-in can only refuse as not found).',
        render: () => <AddLogin pressed ending="refused" />,
      },
      {
        id: 'antigravity',
        title: 'Add an Antigravity login',
        description: 'Antigravity is selected, its image is present, and Authorize starts sign-in.',
        render: () => <AddLogin initialCli="antigravity" images={CLI_SIGN_IN_ANTIGRAVITY_BUILT} />,
      },
      {
        id: 'missing',
        title: 'Add a login: Antigravity is not installed',
        description:
          'Antigravity is selected and its image is not built. The form asks to install it before signing in.',
        render: () => (
          <AddLogin initialCli="antigravity" images={CLI_SIGN_IN_ANTIGRAVITY_MISSING} />
        ),
      },
      {
        id: 'installing',
        title: 'Add a login: installing Antigravity',
        description: 'Install is running; the form shows the image build progress.',
        render: () => (
          <AddLogin initialCli="antigravity" images={CLI_SIGN_IN_ANTIGRAVITY_INSTALLING} />
        ),
      },
      {
        id: 'again',
        title: 'Sign a stored login in again',
        description: 'Re-authenticate on each stored login.',
        render: () => <Logins />,
      },
      {
        id: 'again-open',
        title: 'Signing a stored login in again',
        description:
          'Re-authenticate pressed on the first login: the sign-in view shows; the row reads Signing in….',
        render: () => <Logins pressed />,
      },
      {
        id: 'again-failed',
        title: 'Signing in again failed',
        description: 'Why stays under the row it was pressed on.',
        render: () => <Logins pressed ending="failed" />,
      },
      {
        id: 'again-failed-page',
        title: 'Signing in again failed, naming a page to visit',
        description:
          'Re-authenticate on a stored Antigravity login stopped on Google’s account check: why stays under its row, and the page it names is a link, named by its site, that opens in the device’s own browser.',
        render: () => <Logins pressed ending="failed" antigravity />,
      },
      {
        id: 'card',
        title: 'The agent’s sign-in card',
        description: 'A chat run needs Codex signed in again.',
        render: () => <Card />,
      },
      {
        id: 'card-open',
        title: 'The card: signing in',
        description:
          'Sign in pressed: the sign-in view shows Codex’s code; the card reads Signing in….',
        render: () => <Card pressed />,
      },
      {
        id: 'card-failed',
        title: 'The card: the sign-in failed',
        description: 'The card stays open with why, so the person can try again.',
        render: () => <Card pressed ending="failed" />,
      },
      {
        id: 'card-failed-page',
        title: 'The card: the sign-in failed, naming a page to visit',
        description:
          'A chat run needs the stored Antigravity login signed in again, and its login stopped on Google’s account check: the card stays open with why, and the page it names is a link, named by its site, that opens in the device’s own browser.',
        render: () => <Card pressed ending="failed" antigravity />,
      },
    ],
  },
]
