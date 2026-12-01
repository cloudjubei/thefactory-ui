import { useState } from 'react'
import { TRY_IT_TEXT, type CheckMethodRow, type TryItView } from 'thefactory-ui/headless'
import { CheckChip } from 'thefactory-ui/web'
// Not on the package's public surface: the sign-off draws its tabs itself. The showcase reaches
// into the source for it, as the playground renders from source.
import TryItTab, { TryItFullScreen } from '../../src/web/compound/chat/signoff/TryItTab'
import type { Scene } from '../showcase/types'
import { OnFixtures } from './onFixtures'
import {
  TRY_IT_CASES,
  TRY_IT_PAGE_URL,
  TRY_IT_PROJECT,
  TRY_IT_ROUTES,
  tryItFixtureView,
  type TryItCase,
} from './tryItFixtures'

type Chip = Pick<CheckMethodRow, 'id' | 'label' | 'state'>

/** The sign-off's evidence card: its chips, Try it right after Walkthrough, and its tab open under them. */
function SignoffEvidence({ view }: { view: TryItView }) {
  const [open, setOpen] = useState(true)
  const chips: Chip[] = [
    { id: 'tests', label: 'Tests', state: 'passed' },
    { id: 'build', label: 'Checks', state: 'passed' },
    { id: 'walkthrough', label: 'Walkthrough', state: 'passed' },
    { id: 'try-it', label: TRY_IT_TEXT.label, state: view.state },
    { id: 'report', label: 'Report', state: 'passed' },
  ]
  return (
    <OnFixtures routes={TRY_IT_ROUTES}>
      <div className="flex flex-col gap-3">
        <div className="text-[12.5px] text-(--text-secondary)">
          <b className="text-(--text-primary)">Sign-off</b> · Hot-seat play · story run
        </div>
        <section className="overflow-hidden rounded-xl border border-(--border-subtle) bg-(--surface-raised)">
          <div
            role="tablist"
            className="flex flex-wrap items-center gap-2 border-b border-(--border-subtle) px-5 py-3.5"
          >
            {chips.map((chip) => (
              <CheckChip
                key={chip.id}
                row={chip}
                role="tab"
                selected={chip.id === 'try-it' && open}
                onClick={() => setOpen(chip.id === 'try-it')}
              />
            ))}
          </div>
          <div className="flex flex-col px-5 pb-5 pt-3">
            {open ? <TryItTab projectId={TRY_IT_PROJECT} view={view} /> : null}
          </div>
        </section>
      </div>
    </OnFixtures>
  )
}

const DESKTOP = 'w-[1100px]'
const PHONE = 'w-[390px]'

const frame = (which: TryItCase, width: string) => (
  <div className={`${width} max-w-full p-4`}>
    <SignoffEvidence view={tryItFixtureView(which)} />
  </div>
)

const noop = () => {}

export const TRY_IT_SCENES: Scene[] = [
  {
    id: 'try-it-tab',
    title: 'Try it tab',
    component:
      'TryItTab (StorySignoffReview, FeatureReviewSection, CliRunArtifactPanel, ProcessVariantReport)',
    group: 'Process',
    wide: true,
    description:
      'A run can file a small page built from the project’s real pieces for the person to try at sign-off. Its tab sits right after Walkthrough and shows only when a page was filed. Its chip says how the host’s headless load went: ✓ every page loaded without errors, ? one was not checked, ✕ one did not load. Each page shows its label, what it shows and its check line, then the page itself in a 480px frame that may only run scripts, with a full-screen button. Several pages are picked from a list, newest first. A run panel and a run report show the same tab or card.',
    states: [
      {
        id: 'loaded',
        title: 'Loaded without errors',
        description: 'One page the host loaded clean; the chip passes. The End turn button works.',
        render: () => frame('loaded', DESKTOP),
      },
      {
        id: 'several',
        title: 'Several pages',
        description:
          'Three pages, newest first, picked from the list; one did not load, so the chip fails.',
        render: () => frame('several', DESKTOP),
      },
      {
        id: 'did-not-load',
        title: 'Did not load',
        description: 'The check line names the first error the host saw; the chip fails.',
        render: () => frame('failed', DESKTOP),
      },
      {
        id: 'not-checked',
        title: 'Not checked',
        description: 'The host never loaded it; the chip asks.',
        render: () => frame('unchecked', DESKTOP),
      },
      {
        id: 'opening',
        title: 'Opening',
        description: 'While the link is being made.',
        render: () => frame('opening', DESKTOP),
      },
      {
        id: 'open-failed',
        title: 'Link refused',
        description: 'The link could not be made; Try again asks once more.',
        render: () => frame('refused', DESKTOP),
      },
      {
        id: 'phone',
        title: 'Phone: several pages',
        description:
          'At phone width the chips and the page list wrap. Open with theme=dark for the dark look.',
        render: () => frame('several', PHONE),
      },
      {
        id: 'full-screen',
        title: 'Full screen',
        description: 'The page edge to edge, in the same scripts-only frame.',
        overlay: true,
        render: () => <TryItFullScreen url={TRY_IT_PAGE_URL} label="End turn" onClose={noop} />,
      },
    ],
    controls: [
      { id: 'pages', label: 'Pages', kind: 'choice', options: TRY_IT_CASES, default: 'loaded' },
      { id: 'phone', label: 'Phone width', kind: 'toggle', default: false },
    ],
    presets: [
      { id: 'several', name: 'Several pages', values: { pages: 'several' } },
      {
        id: 'failed-phone',
        name: 'Did not load, on a phone',
        values: { pages: 'failed', phone: 'true' },
      },
    ],
    play: (values) =>
      frame(
        TRY_IT_CASES.find((c) => c.id === values.pages)?.id ?? 'loaded',
        values.phone === 'true' ? PHONE : DESKTOP,
      ),
  },
]
