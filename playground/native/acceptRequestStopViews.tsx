import { View } from 'react-native'
import { DEFAULT_APP_SETTINGS, type ProcessRunAttentionSection } from 'thefactory-ui/headless'
import { RunSection } from '../../src/native/screens/ProcessRunsView'
import {
  ACCEPT_REQUEST_HANDED_ON_SECTIONS,
  ACCEPT_REQUEST_HANDED_ON_UNREAD_SECTIONS,
  ACCEPT_REQUEST_NOW,
  ACCEPT_REQUEST_SECTIONS,
  ACCEPT_REQUEST_UNREAD_SECTIONS,
} from '../scenes/acceptRequestStopFixtures'
import type { NativeView } from './views'

const noop = () => {}
const home = () => undefined

const SECTIONS_BY_STATE: Readonly<Record<string, ProcessRunAttentionSection[]>> = {
  'request-not-read': ACCEPT_REQUEST_UNREAD_SECTIONS,
  'handed-on': ACCEPT_REQUEST_HANDED_ON_SECTIONS,
  'handed-on-unread': ACCEPT_REQUEST_HANDED_ON_UNREAD_SECTIONS,
}

function List({ sections }: { sections: ProcessRunAttentionSection[] }) {
  return (
    <View style={{ width: 390, maxWidth: '100%', padding: 8 }}>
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
          homeOf={home}
          onOpenChat={noop}
        />
      ))}
    </View>
  )
}

/** A stop waiting on accepting a request, on mobile, at `?view=accept-request-stop&state=needs-you|request-not-read|handed-on|handed-on-unread`. */
export const ACCEPT_REQUEST_STOP_VIEWS: readonly NativeView[] = [
  {
    id: 'accept-request-stop',
    title: 'A stop that waits on accepting a request',
    render: (address) => (
      <List sections={SECTIONS_BY_STATE[address.get('state') ?? ''] ?? ACCEPT_REQUEST_SECTIONS} />
    ),
  },
]
