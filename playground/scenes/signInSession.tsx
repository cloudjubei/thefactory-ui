import { useState, type ReactNode } from 'react'
import {
  recordingSitesView,
  type SignInReturnState,
  type SignInSessionView,
} from 'thefactory-ui/headless'
import {
  Button,
  RecordingSitesPanel,
  SignInReturnPage,
  SignInSessionDialog,
  SignInSessionPage,
  SignInSessionPanel,
} from 'thefactory-ui/web'
import type { Scene } from '../showcase/types'
import { RECORDINGS_NOW, recordingSites } from './recordingSitesFixtures'
import {
  CLIPS_VIEW,
  SIGN_IN_PROMPTS,
  useSignInPageScene,
  type SignInPageStep,
} from './signInSessionFixtures'

const noop = () => {}

type Device = 'desktop' | 'phone'

const SIZE: Record<Device, string> = {
  desktop: 'h-[640px] w-[1000px]',
  phone: 'h-[640px] w-[390px]',
}

const frame = (device: Device, children: ReactNode) => (
  <div
    className={`${SIZE[device]} flex max-w-full flex-col overflow-hidden rounded-lg border border-(--border-subtle)`}
  >
    {children}
  </div>
)

function LivePage({ device, step }: { device: Device; step: SignInPageStep }) {
  const { state, store } = useSignInPageScene(device, step)
  return <SignInSessionPage state={state} store={store} compact={device === 'phone'} />
}

function PageScene({ device, step = 'live' }: { device: Device; step?: SignInPageStep }) {
  return frame(
    device,
    <SignInSessionPanel
      view={CLIPS_VIEW}
      page={<LivePage device={device} step={step} />}
      onClose={noop}
      onAnswer={noop}
      onOpenPage={noop}
      onAlternative={noop}
    />,
  )
}

const CARD: Record<Device, string> = {
  desktop: 'h-[460px] w-[512px]',
  phone: 'h-[640px] w-[390px]',
}

function PromptScene({
  view,
  device = 'desktop',
  onAnswer = noop,
}: {
  view: SignInSessionView
  device?: Device
  onAnswer?: () => void
}) {
  return (
    <div
      className={`${CARD[device]} flex max-w-full flex-col overflow-hidden rounded-lg border border-(--border-subtle)`}
    >
      <SignInSessionPanel
        view={view}
        onClose={noop}
        onAnswer={onAnswer}
        onOpenPage={noop}
        onAlternative={noop}
      />
    </div>
  )
}

function ChoiceScene({ view }: { view: SignInSessionView }) {
  const [answering, setAnswering] = useState(false)
  return <PromptScene view={{ ...view, answering }} onAnswer={() => setAnswering(true)} />
}

function ReturnScene({ state }: { state: SignInReturnState }) {
  return (
    <div className="flex h-[320px] w-[640px] max-w-full overflow-hidden rounded-lg border border-(--border-subtle)">
      <SignInReturnPage state={state} />
    </div>
  )
}

const CLIPS = { id: 'clips', name: 'Clips' }
const CHECKED = '2026-11-26T11:57:00.000Z'

type Stage = 'signed-out' | 'starting' | 'open' | 'hidden' | 'signed-in'

function sitesAt(stage: Stage) {
  const signedIn = stage === 'signed-in'
  return recordingSitesView(
    recordingSites(
      {
        ...CLIPS,
        state: signedIn ? 'signed-in' : 'signed-out',
        checkedAt: CHECKED,
        signingIn: stage === 'open' || stage === 'hidden',
      },
      { starting: stage === 'starting' ? ['clips'] : [] },
    ),
    RECORDINGS_NOW,
  )
}

/** The whole way through on made-up data: press, sign in on the page, back on the row. */
function Flow({ start }: { start: Stage }) {
  const [stage, setStage] = useState<Stage>(start)
  return (
    <div className="flex w-[760px] max-w-full flex-col gap-4 p-4">
      <RecordingSitesPanel view={sitesAt(stage)} onSignIn={() => setStage('open')} />
      {stage === 'open' ? (
        <SignInSessionDialog
          view={CLIPS_VIEW}
          page={
            <>
              <LivePage device="desktop" step="live" />
              <div className="flex shrink-0 items-center gap-2 border-t border-(--border-subtle) bg-(--surface-raised) px-3 py-2 text-[12px] text-(--text-muted)">
                Showcase only:
                <Button size="sm" variant="ghost" onClick={() => setStage('signed-in')}>
                  The site shows you signed in
                </Button>
              </div>
            </>
          }
          onClose={() => setStage('hidden')}
          onAnswer={noop}
          onOpenPage={noop}
          onAlternative={noop}
        />
      ) : null}
    </div>
  )
}

export const SIGN_IN_SESSION_SCENES: Scene[] = [
  {
    id: 'sign-in-session',
    title: 'Sign in through the device’s own browser',
    component:
      'SignInSessionPanel, SignInSessionPage, SignInSessionDialog (SignInSessionHost), SignInReturnPage',
    group: 'Settings',
    wide: true,
    description:
      'One way to sign in to an outside service, used wherever the app needs one. Pressing a sign-in button opens the provider’s page in the device’s own default browser, from that same press: a new tab on the web, the system browser on the desktop and the phone. Saved passwords, passkeys, autocomplete, existing sessions and copying all work there. The app keeps a small card open: "Finish signing in in your browser", Open sign-in page to open it again, a code to type there shown large with Copy (copied as the page opened), a field for a code the page gives back, a row to press for each answer to a question, and under "Not back in Overseer?" the way back when the browser cannot reach this machine: the provider’s own other way when it has one, else a field for the address the browser ended on, with Paste. When the provider sends the browser back, the backend keeps the sign-in and the browser goes back into the app (overseer:// on the desktop, thefactory-overseer:// on the phone; on the web the tab closes itself); the card closes by itself, with nothing to press. A recording site is the one exception: the backend fetches recordings through its own browser profile, so its sign-in stays inside the app as a live page, opened out of sight on the backend and shown here as it paints; clicks, scrolling and typing go to that page, with no address bar and no pick or mark tools. Above either: what is being signed in to, the line "This closes by itself once you’re signed in", and Close. Close ends the sign-in by hand. A press beside the dialog or Escape does not close it. Nobody signing in for 15 minutes closes it too, and whoever started it says so. On a phone it is a screen of its own, pushed over the screen pressed on.',
    states: [
      {
        id: 'page',
        title: 'The site’s own sign-in page, live',
        description:
          'A made-up site stands in for the real one. Click a field and type: it goes to the page.',
        render: () => <PageScene device="desktop" />,
      },
      {
        id: 'page-opening',
        title: 'The page is opening',
        description: 'Shown at once on the press, before the first picture of the page arrives.',
        render: () => <PageScene device="desktop" step="opening" />,
      },
      {
        id: 'page-reconnecting',
        title: 'The connection dropped',
        description: 'The page stays as it was, greyed, and comes back on its own.',
        render: () => <PageScene device="desktop" step="lost" />,
      },
      {
        id: 'prompt-starting',
        title: 'In the browser: starting',
        description: 'Shown at once on the press, before the provider has said where to sign in.',
        render: () => <PromptScene view={SIGN_IN_PROMPTS.starting!} />,
      },
      {
        id: 'prompt-waiting',
        title: 'In the browser: waiting',
        description:
          'The provider’s page opened in the device’s own browser on the press, where saved passwords, passkeys and copying work. The card waits for it and offers it again. Under "Not back in Overseer?" is the way back when the browser cannot reach this machine, from a phone or another computer: the field the sign-in asks for, here the address the browser ended on. Paste reads the clipboard and sends an address at once; once the app is back in front, Paste is the button to press.',
        render: () => <PromptScene view={SIGN_IN_PROMPTS.waiting!} />,
      },
      {
        id: 'prompt-device-code',
        title: 'In the browser: a code to copy',
        description:
          'For a device sign-in: the code shows large with Copy, and was copied as the page opened, so it only needs pasting there. It finishes by itself, so there is nothing to paste back.',
        render: () => <PromptScene view={SIGN_IN_PROMPTS['device-code']!} />,
      },
      {
        id: 'prompt-paste-code',
        title: 'In the browser: a code to bring back',
        description:
          'For a provider whose page shows a code to give back, such as a command-line tool’s: its field sits under "Not back in Overseer?", named as the sign-in names it, with Paste.',
        render: () => <PromptScene view={SIGN_IN_PROMPTS['paste-code']!} />,
      },
      {
        id: 'prompt-code-asked',
        title: 'A value asked for, with no page',
        description:
          'A sign-in that opens no page and only asks for a value: the field, with Send.',
        render: () => <PromptScene view={SIGN_IN_PROMPTS['code-asked']!} />,
      },
      {
        id: 'prompt-choice',
        title: 'A question after the code',
        description:
          'A command-line tool can ask one more thing once its code is taken, such as which plan to use. Each answer is a row, the same row an agent’s question offers, and one press sends it. The pressed row turns while its answer is on its way, and the others wait. Press one to see it.',
        render: () => <ChoiceScene view={SIGN_IN_PROMPTS.choice!} />,
      },
      {
        id: 'prompt-choices',
        title: 'A question after the code: several answers',
        description: 'One row each, in the order the tool gives them.',
        render: () => <ChoiceScene view={SIGN_IN_PROMPTS.choices!} />,
      },
      {
        id: 'prompt-choice-refused',
        title: 'A question after the code: the answer was not taken',
        description: 'Why, above the question; the rows can be pressed again.',
        render: () => <ChoiceScene view={SIGN_IN_PROMPTS['choice-refused']!} />,
      },
      {
        id: 'prompt-finishing',
        title: 'Finishing',
        description: 'No page, nothing to give: it waits for the provider.',
        render: () => <PromptScene view={SIGN_IN_PROMPTS.finishing!} />,
      },
      {
        id: 'prompt-alternative',
        title: 'Not back: the provider’s other way',
        description:
          'When the provider has a way of its own to finish without coming back, such as a code, the fallback is its button in place of the field, named as the sign-in names it. Pressing it switches the sign-in over and shows what it asks next.',
        render: () => <PromptScene view={SIGN_IN_PROMPTS.alternative!} />,
      },
      {
        id: 'prompt-switching',
        title: 'Not back: switching to the other way',
        description: 'Busy at once on the press; pressing again sends nothing more.',
        render: () => <PromptScene view={SIGN_IN_PROMPTS.switching!} />,
      },
      {
        id: 'prompt-paste',
        title: 'Not back: the pasted address on its way',
        render: () => <PromptScene view={SIGN_IN_PROMPTS.paste!} />,
      },
      {
        id: 'prompt-failed',
        title: 'Not back: the address was not taken',
        description: 'Why, under the field; the field is empty again for another try.',
        render: () => <PromptScene view={SIGN_IN_PROMPTS.failed!} />,
      },
      {
        id: 'phone-page',
        title: 'The page, at a phone’s width',
        render: () => <PageScene device="phone" />,
      },
      {
        id: 'phone-prompt',
        title: 'In the browser, at a phone’s width',
        render: () => <PromptScene view={SIGN_IN_PROMPTS.waiting!} device="phone" />,
      },
      {
        id: 'return-sending',
        title: 'Back on the app’s own address: handing it over',
        description:
          'The page a provider sends the browser back to, in the tab the sign-in opened, when it was registered to come back to the app’s own address. It hands the address to the backend.',
        render: () => <ReturnScene state="sending" />,
      },
      {
        id: 'return-signed-in',
        title: 'Back on the app’s own address: signed in',
        description:
          'The tab closes itself; where the browser keeps it open it says so. The card in the app has already closed.',
        render: () => <ReturnScene state="signed-in" />,
      },
      {
        id: 'return-unmatched',
        title: 'Back on the app’s own address: nothing waiting',
        description: 'No open sign-in matched the address, so the tab stays.',
        render: () => <ReturnScene state="unmatched" />,
      },
      {
        id: 'flow',
        title: 'From the row and back',
        description:
          'Press Sign in to Clips: the sign-in opens over the settings. "The site shows you signed in" stands in for signing in; the view goes and the row reads Signed in. Close instead leaves the row offering Show sign-in in this showcase; in the app closing ends the sign-in.',
        render: () => <Flow start="signed-out" />,
      },
      {
        id: 'over-settings',
        title: 'Open over the settings',
        description: 'The dialog as it sits over the page the person pressed on.',
        overlay: true,
        render: () => <Flow start="open" />,
      },
    ],
  },
]
