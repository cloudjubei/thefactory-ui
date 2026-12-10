import { DEFAULT_APP_SETTINGS, type ProcessRunAttentionSection } from 'thefactory-ui/headless'
import {
  PROCESS_RUN_NEED_ACCEPT_HANDED_ON,
  PROCESS_RUN_NEED_ACCEPT_REQUEST,
  PROCESS_RUN_NEED_VERBS,
} from '../../src/headless/utils/processRunAttentionConstants'
import { RunSection } from '../../src/web/screens/ProcessRunsView'
import type { Scene } from '../showcase/types'
import {
  ACCEPT_REQUEST_HANDED_ON,
  ACCEPT_REQUEST_HANDED_ON_SECTIONS,
  ACCEPT_REQUEST_HANDED_ON_UNREAD_SECTIONS,
  ACCEPT_REQUEST_NOW,
  ACCEPT_REQUEST_ORIGINAL,
  ACCEPT_REQUEST_SECTIONS,
  ACCEPT_REQUEST_UNREAD_SECTIONS,
} from './acceptRequestStopFixtures'

const handedOnLine = (originalTitle?: string): string =>
  `“${PROCESS_RUN_NEED_VERBS.accept}: ${PROCESS_RUN_NEED_ACCEPT_REQUEST(
    ACCEPT_REQUEST_HANDED_ON.title,
    ACCEPT_REQUEST_HANDED_ON.targetProjectId,
  )} ${PROCESS_RUN_NEED_ACCEPT_HANDED_ON(1, originalTitle)}”`

const noop = () => {}

function List({ sections }: { sections: ProcessRunAttentionSection[] }) {
  return (
    <div className="w-[320px] bg-(--surface-base) p-2">
      {sections.map((section) => (
        <RunSection
          key={section.id}
          section={section}
          badgeColor={DEFAULT_APP_SETTINGS.notifications.badgeColors.processes}
          now={ACCEPT_REQUEST_NOW}
          stopNow={ACCEPT_REQUEST_NOW}
          chatNews={new Map()}
          selectedRunId={undefined}
          onSelectRun={noop}
          onOpenChat={noop}
        />
      ))}
    </div>
  )
}

export const ACCEPT_REQUEST_STOP_SCENES: Scene[] = [
  {
    id: 'accept-request-stop',
    title: 'A stop that waits on accepting a request',
    component: 'RunSection · RunRow (ProcessRunsView)',
    group: 'Process',
    description:
      'A run’s manager held its stop on a request to another project, but that project accepts requests by hand, so the hold would never end by itself. The hold is let go and the stop comes to the person: in Needs you, its line reads “Accept: request “<title>” in <project>” — with where it came from, when it took over another request’s work — and opens the request’s card, where it is accepted. The same line on web, desktop and mobile.',
    states: [
      {
        id: 'needs-you',
        title: 'In Needs you',
        description:
          '“Accept: request “Export API for reports” in shop-api”, underlined on hover — pressing the line opens the request — above a question that reads as before.',
        render: () => <List sections={ACCEPT_REQUEST_SECTIONS} />,
      },
      {
        id: 'request-not-read',
        title: 'Before the request is read',
        description:
          'Until the request feed has it: “Accept: a request in shop-api”, still a link.',
        render: () => <List sections={ACCEPT_REQUEST_UNREAD_SECTIONS} />,
      },
      {
        id: 'handed-on',
        title: 'Handed on from another request',
        description: `The request took over another request’s work, so the line says where it came from: ${handedOnLine(ACCEPT_REQUEST_ORIGINAL.title)}. Several handed on: ${PROCESS_RUN_NEED_ACCEPT_HANDED_ON(2)}.`,
        render: () => <List sections={ACCEPT_REQUEST_HANDED_ON_SECTIONS} />,
      },
      {
        id: 'handed-on-unread',
        title: 'Handed on, original not read',
        description: `Until the feed has the original: ${handedOnLine()}.`,
        render: () => <List sections={ACCEPT_REQUEST_HANDED_ON_UNREAD_SECTIONS} />,
      },
    ],
  },
]
