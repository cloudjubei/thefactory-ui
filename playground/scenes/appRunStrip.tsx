import { AppRunStrip } from 'thefactory-ui/web'
import type { Scene, SceneState } from '../showcase/types'
import { STRIP_CASES, STRIP_PROJECT_ID, stripRoutes, type StripCase } from './appRunStripFixtures'
import { Acted, OnFixtures } from './onFixtures'

const noop = () => {}

/** What an embedded app would draw below the strip: a made-up plan's page. */
function MadeUpApp() {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 bg-(--surface-base) p-5 text-(--text-primary)">
      <h1 className="m-0 text-[22px] font-semibold">Market</h1>
      <div className="flex max-w-2xl flex-col gap-3 rounded-xl border border-(--border-subtle) bg-(--surface-raised) p-5 text-[15px] leading-relaxed">
        <p className="m-0">
          About 6,400 people live within ten minutes’ walk. Mornings are busiest, on the way to the
          tram.
        </p>
        <p className="m-0">Three other bakeries sell in the area.</p>
      </div>
    </div>
  )
}

function Strip({ which, phone }: { which: StripCase; phone: boolean }) {
  return (
    <OnFixtures routes={stripRoutes(which.moment)}>
      <div
        className={`flex flex-col overflow-hidden border border-(--border-subtle) ${phone ? 'h-[760px] w-[390px] max-w-full' : 'h-[620px] w-full max-w-[1000px]'}`}
      >
        <Acted steps={which.steps}>
          <AppRunStrip projectId={STRIP_PROJECT_ID} onOpenRun={noop} />
        </Acted>
        <MadeUpApp />
      </div>
    </OnFixtures>
  )
}

const states: SceneState[] = STRIP_CASES.flatMap((which) => [
  {
    id: which.id,
    title: which.title,
    description: which.description,
    ...(which.id === 'stop-confirm' ? { overlay: true } : {}),
    render: () => <Strip which={which} phone={false} />,
  },
  {
    id: `${which.id}-phone`,
    title: `${which.title}, phone`,
    ...(which.id === 'stop-confirm' ? { overlay: true } : {}),
    render: () => <Strip which={which} phone />,
  },
])

export const APP_RUN_STRIP_SCENES: Scene[] = [
  {
    id: 'app-run-strip',
    title: 'Progress above a project’s app',
    component: 'AppRunStrip',
    group: 'Project',
    wide: true,
    description:
      'The newest one-shot run of a project, above its app: a thin bar for how far it is, the step it is on, and what is happening in words anyone can read — no tool names, files, ids or raw errors; what cannot be said plainly is left out. Show all opens its steps and what happened, newest first. When it needs the person the ask is one line with its answers as buttons, the run page’s own answers; one that needs more opens the full run. Overseer draws it, not the app, so every template has it and an app can never allow something for the person. A press shows at once and comes back with a word when it was refused. It stays after the end until dismissed on this device, or until the next run.',
    states,
  },
]
