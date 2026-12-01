import type { ReactNode } from 'react'
import { ScrollView, View } from 'react-native'
import { BACKGROUND_JOB_TEXT, type BackgroundJobLineLayout } from 'thefactory-ui/headless'
import BackgroundJobLine from '../../src/native/compound/chat/ToolCall/BackgroundJobLine'
import ToolCallCard from '../../src/native/compound/chat/ToolCall/ToolCallCard'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import { CancelledOnce } from '../scenes/backgroundJobCancelledOnce'
import {
  BG_JOB_IDS,
  BG_JOB_ROUTES,
  bgCall,
  bgLineView,
  bgResult,
  bgWaitCall,
  bgWaitGuardResult,
  bgWaitRunningResult,
} from '../scenes/backgroundJobFixtures'
import { Acted, OnFixtures } from '../scenes/onFixtures'
import type { NativeView } from './views'

const noop = () => {}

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

function BackgroundRow({ jobId, cancelled = false }: { jobId: string; cancelled?: boolean }) {
  return (
    <OnFixtures routes={BG_JOB_ROUTES}>
      {cancelled ? <CancelledOnce jobId={jobId} /> : null}
      <ToolCallCard
        toolCall={bgCall(jobId)}
        result={bgResult(jobId)}
        resultType="background"
        durationMs={120}
      />
    </OnFixtures>
  )
}

function WaitRow({ jobId, result }: { jobId: string; result: string }) {
  return (
    <OnFixtures routes={BG_JOB_ROUTES}>
      <ToolCallCard
        toolCall={bgWaitCall(jobId)}
        result={result}
        resultType="success"
        durationMs={30_000}
      />
    </OnFixtures>
  )
}

function Line({
  which,
  layout,
}: {
  which: Parameters<typeof bgLineView>[0]
  layout: BackgroundJobLineLayout
}) {
  const { theme } = useNativeTheme()
  return (
    <View
      style={{
        borderWidth: 1,
        borderColor: theme.border.subtle,
        borderRadius: 8,
        paddingTop: 12,
        backgroundColor: theme.surface.overlay,
      }}
    >
      <BackgroundJobLine view={bgLineView(which)} onCancel={noop} layout={layout} />
    </View>
  )
}

function Shown({ state }: { state: string }) {
  switch (state) {
    case 'confirm':
      return (
        <Acted steps={[{ press: BACKGROUND_JOB_TEXT.cancelLabel }]}>
          <BackgroundRow jobId={BG_JOB_IDS.running} />
        </Acted>
      )
    case 'cancelling':
      return <BackgroundRow jobId={BG_JOB_IDS.cancelling} cancelled />
    case 'cancelled-by-you':
      return <BackgroundRow jobId={BG_JOB_IDS.cancelledByYou} />
    case 'ended-by-guard':
      return <BackgroundRow jobId={BG_JOB_IDS.endedByGuard} />
    case 'already-ended':
      return <BackgroundRow jobId={BG_JOB_IDS.alreadyEnded} cancelled />
    case 'cancel-failed':
      return <Line which="cancel-failed" layout="chips" />
    case 'wait-running':
      return <WaitRow jobId={BG_JOB_IDS.running} result={bgWaitRunningResult(BG_JOB_IDS.running)} />
    case 'wait-ended-by-guard':
      return <WaitRow jobId={BG_JOB_IDS.gone} result={bgWaitGuardResult(BG_JOB_IDS.gone)} />
    case 'layout-chips':
    case 'layout-bar': {
      const layout: BackgroundJobLineLayout = state === 'layout-bar' ? 'bar' : 'chips'
      return (
        <>
          <Line which="running" layout={layout} />
          <Line which="no-total" layout={layout} />
        </>
      )
    }
    default:
      return <BackgroundRow jobId={BG_JOB_IDS.running} />
  }
}

/** A background job on its tool row on mobile, at `?view=background-job-row&state=…`, the same states as the web scene. */
export const BACKGROUND_JOB_VIEWS: readonly NativeView[] = [
  {
    id: 'background-job-row',
    title: 'A background job on its tool row',
    render: (address) => (
      <Phone>
        <Shown state={address.get('state') ?? 'running'} />
      </Phone>
    ),
  },
]
