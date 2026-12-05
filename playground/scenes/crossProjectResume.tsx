import { CrossProjectSettings } from 'thefactory-ui/web'
import { OnFixtures, type FixtureRoutes } from './onFixtures'
import type { Scene } from '../showcase/types'

const RESUME_KEY = 'crossProjectResumeMode'
const ACCEPTANCE_KEY = 'crossProjectAcceptance'

/** The user-global default the settings read for `key`, set to this mode. */
const globalDefault = (mode: string, key = RESUME_KEY): FixtureRoutes => ({
  [`/api/v1/settings/${key}`]: () => ({ key, value: { mode } }),
})

/** The open project's record for `key`, set to this mode. */
const projectOverride = (mode: string, key = RESUME_KEY): FixtureRoutes => ({
  '/api/v1/projects/{projectId}/data': (_, query) =>
    query.get('key') === key ? [{ key, content: { mode } }] : [],
})

function Settings({ routes }: { routes?: FixtureRoutes }) {
  return (
    <OnFixtures {...(routes ? { routes } : {})}>
      <div className="w-[560px] max-w-full p-4">
        <CrossProjectSettings />
      </div>
    </OnFixtures>
  )
}

const CHANGED_DEFAULT = globalDefault('notify')
const THIS_PROJECT = { ...globalDefault('notify'), ...projectOverride('auto') }
const AUTONOMOUS_DEFAULT = globalDefault('autonomous', ACCEPTANCE_KEY)
const AUTONOMOUS_PROJECT = {
  ...globalDefault('manual', ACCEPTANCE_KEY),
  ...projectOverride('autonomous', ACCEPTANCE_KEY),
}

export const CROSS_PROJECT_RESUME_SCENES: Scene[] = [
  {
    id: 'cross-project-resume',
    title: 'When a sent request finishes',
    component: 'CrossProjectSettings',
    group: 'Settings',
    description:
      'What the sending chat does when a feature request it sent finishes: ask first, only say so in the chat, or carry on by itself. A default for every project, and an override for the open one, read in the backend’s order.',
    states: [
      {
        id: 'nothing-set',
        title: 'Nothing set',
        description: 'Neither layer is set, so it asks first.',
        render: () => <Settings />,
      },
      {
        id: 'default-changed',
        title: 'Default changed',
        description: 'The default is Notify, and the project follows it.',
        render: () => <Settings routes={CHANGED_DEFAULT} />,
      },
      {
        id: 'project-override',
        title: 'Project override',
        description: 'This project wakes its agent by itself, over a default of Notify.',
        render: () => <Settings routes={THIS_PROJECT} />,
      },
    ],
  },
  {
    id: 'cross-project-acceptance',
    title: 'Accepting requests',
    component: 'CrossProjectSettings',
    group: 'Settings',
    description:
      'How a project takes the feature requests other projects send it: hold each for approval, accept each as it arrives and start its work with the plan approved by itself — the sign-off stays the person’s — or decline them. A default for every project, and an override for the open one.',
    states: [
      {
        id: 'autonomous-default',
        title: 'Autonomous default',
        description: 'Every project accepts requests as they arrive, and this one follows it.',
        render: () => <Settings routes={AUTONOMOUS_DEFAULT} />,
      },
      {
        id: 'autonomous-project',
        title: 'Autonomous for this project',
        description: 'This project accepts requests as they arrive, over a default of Manual.',
        render: () => <Settings routes={AUTONOMOUS_PROJECT} />,
      },
    ],
  },
]
