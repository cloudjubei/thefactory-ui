import type { ReactNode } from 'react'
import { ScrollView, View } from 'react-native'
import { processHandFinishView, type ProcessRunWithPause } from 'thefactory-ui/headless'
import { HandFinishOffer } from '../../src/native/compound/process/HandFinishOffer'
import {
  HAND_FINISH_FEATURE_LAST_RUN,
  HAND_FINISH_FEATURE_RUN,
  HAND_FINISH_LATE_RUN,
  HAND_FINISH_RUN,
  HAND_FINISH_STORY_RUN,
} from '../scenes/handFinishFixtures'
import type { NativeView } from './views'

const sent = async () => true

function Phone({ children }: { children: ReactNode }) {
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }}>
      <View style={{ width: 390, maxWidth: '100%', padding: 12, gap: 12 }}>{children}</View>
    </ScrollView>
  )
}

function Offer({
  run,
  whole,
  start,
}: {
  run: ProcessRunWithPause
  whole?: ProcessRunWithPause
  start?: 'form' | 'confirm'
}) {
  const view = processHandFinishView(run, whole)
  if (!view) return null
  return (
    <Phone>
      <HandFinishOffer view={view} onSend={sent} {...(start ? { start } : {})} />
    </Phone>
  )
}

/** "Finished it myself" on mobile, at `?view=stop-hand-finish&state=…`, the same states as the web scene. */
export const HAND_FINISH_VIEWS: readonly NativeView[] = [
  {
    id: 'stop-hand-finish',
    title: 'Finished it myself',
    render: (address) => {
      const state = address.get('state')
      if (state === 'form') return <Offer run={HAND_FINISH_RUN} start="form" />
      if (state === 'later-steps-only') return <Offer run={HAND_FINISH_LATE_RUN} start="form" />
      if (state === 'confirm') return <Offer run={HAND_FINISH_RUN} start="confirm" />
      if (state === 'whole-run') {
        return <Offer run={HAND_FINISH_FEATURE_RUN} whole={HAND_FINISH_STORY_RUN} start="form" />
      }
      if (state === 'whole-run-only') {
        return (
          <Offer run={HAND_FINISH_FEATURE_LAST_RUN} whole={HAND_FINISH_STORY_RUN} start="form" />
        )
      }
      if (state === 'whole-run-asked') {
        return (
          <Offer run={HAND_FINISH_FEATURE_LAST_RUN} whole={HAND_FINISH_STORY_RUN} start="confirm" />
        )
      }
      return <Offer run={HAND_FINISH_RUN} />
    },
  },
]
