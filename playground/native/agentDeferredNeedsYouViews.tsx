import { View } from 'react-native'
import { RunNeedsYouProvider, type RunNeedsYouActions } from 'thefactory-ui/headless'

import NeedsYouSection from '../../src/native/compound/process/signoff/NeedsYouSection'
import {
  AGENT_DEFERRED_NEEDS_YOU_ITEMS,
  AGENT_DEFERRED_NEEDS_YOU_PROJECT_ID,
  AGENT_DEFERRED_NEEDS_YOU_RESOLUTIONS,
} from '../scenes/agentDeferredNeedsYouFixtures'
import type { NativeView } from './views'

const noop = () => {}

const ACTIONS: RunNeedsYouActions = {
  resolutions: AGENT_DEFERRED_NEEDS_YOU_RESOLUTIONS,
  projectId: AGENT_DEFERRED_NEEDS_YOU_PROJECT_ID,
  onDiscuss: noop,
  onResolve: noop,
  onTriage: noop,
}

/**
 * A sign-off's "Needs you" on a phone, two items deferred by the agent itself:
 * `?view=agent-deferred-needs-you` shows them open, each with the agent's line
 * and "yours to confirm", counted in the decisions left; their ✓ is "Keep for
 * later", which records the deferral as the person's.
 */
export const AGENT_DEFERRED_NEEDS_YOU_VIEWS: NativeView[] = [
  {
    id: 'agent-deferred-needs-you',
    title: 'Deferred by the agent: Keep for later or Discuss',
    render: () => (
      <RunNeedsYouProvider value={ACTIONS}>
        <View style={{ width: 390, maxWidth: '100%', padding: 12 }}>
          <NeedsYouSection
            section={{
              title: 'Needs you',
              summary: '',
              body: AGENT_DEFERRED_NEEDS_YOU_ITEMS,
              open: true,
              attention: true,
            }}
          />
        </View>
      </RunNeedsYouProvider>
    ),
  },
]
