import type { ReactNode } from 'react'
import { ScrollView, View } from 'react-native'
import type { ProcessRun } from 'thefactory-tools/types'
import { FilesProvider, signoffCarriedView } from 'thefactory-ui/headless'
import { ParkBlock } from '../../src/native/compound/process/ProcessPipeline'
import SignoffCarriedCard from '../../src/native/compound/process/signoff/SignoffCarriedCard'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import {
  REVIEW_GAP_BLOCKED_RUN,
  REVIEW_GAP_CARRIED_RUN,
  REVIEW_GAP_FOLLOW_UPS_RUN,
  reviewGapRun,
} from '../scenes/reviewGapFixtures'
import { ClickBeside } from '../scenes/clickOnce'
import { OnFixtures } from '../scenes/onFixtures'
import type { NativeView } from './views'

const noop = () => {}
const handedOn = async () => true

function Phone({ children }: { children: ReactNode }) {
  const { theme } = useNativeTheme()
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.surface.base }}
      contentContainerStyle={{ paddingBottom: 24 }}
    >
      <View style={{ width: 390, maxWidth: '100%', padding: 12, gap: 12 }}>{children}</View>
    </ScrollView>
  )
}

/** The code review's stop on mobile, with the note beside one answer open when named. */
function Stop({ run, noted }: { run: ProcessRun; noted?: string }) {
  const stop = (
    <ParkBlock
      run={run}
      managerLine={undefined}
      onChoose={noop}
      onChangeProof={noop}
      onAnswerRequest={noop}
      onDelegate={handedOn}
      onDrill={noop}
    />
  )
  return (
    <OnFixtures>
      <FilesProvider>
        <Phone>{noted ? <ClickBeside answer={noted}>{stop}</ClickBeside> : stop}</Phone>
      </FilesProvider>
    </OnFixtures>
  )
}

function Carried() {
  const carried = signoffCarriedView([REVIEW_GAP_CARRIED_RUN])
  return <Phone>{carried ? <SignoffCarriedCard view={carried} /> : null}</Phone>
}

const STOPS: Record<string, ProcessRun> = {
  'capture-blocked': REVIEW_GAP_BLOCKED_RUN,
  'follow-ups-only': REVIEW_GAP_FOLLOW_UPS_RUN,
}

/** The code review's stop on mobile, at `?view=review-gap-stop&state=…`, the same states as the web scene. */
export const REVIEW_GAP_VIEWS: readonly NativeView[] = [
  {
    id: 'review-gap-stop',
    title: 'Code review asks for changes nothing sends back',
    render: (address) => {
      const state = address.get('state') ?? 'missing-proof'
      if (state === 'carried-to-sign-off') return <Carried />
      if (state === 'note-beside-accepting') {
        return <Stop run={REVIEW_GAP_FOLLOW_UPS_RUN} noted="accept-with-follow-ups" />
      }
      return <Stop run={STOPS[state] ?? reviewGapRun()} />
    },
  },
]
