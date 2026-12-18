import { useState } from 'react'
import { ScrollView, Text, View } from 'react-native'
import LaunchManagerChip from '../../src/native/compound/chat/LaunchManagerChip'
import { RunManagerChip } from '../../src/native/compound/process/RunManagerChip'
import StopFindingCard from '../../src/native/compound/supervisor/StopFindingCard'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import {
  HEAD_RUN,
  STOP_FINDING_CASES,
  headManagerBudget,
  headManagerView,
  stopFindingCase,
  stopFindingOf,
} from '../scenes/managerFindingsFixtures'
import { useBoardManagerDefaults } from '../scenes/supervisorQueueFixtures'
import type { NativeView } from './views'

function Findings({ only }: { only?: string | null }) {
  const cases = only ? [stopFindingCase(only)] : STOP_FINDING_CASES.map((c) => c.id)
  return (
    <ScrollView contentContainerStyle={{ gap: 8, padding: 12, width: 390, maxWidth: '100%' }}>
      {cases.map((id) => (
        <StopFindingCard key={id} finding={stopFindingOf(id)} />
      ))}
    </ScrollView>
  )
}

function Head() {
  const { theme } = useNativeTheme()
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        padding: 12,
        width: 390,
        maxWidth: '100%',
      }}
    >
      <Text style={{ flex: 1, fontSize: 14, fontWeight: '600', color: theme.text.primary }}>
        {HEAD_RUN.title}
      </Text>
      <RunManagerChip view={headManagerView()} budget={headManagerBudget()} />
    </View>
  )
}

function Defaults({ open }: { open: boolean }) {
  const defaults = useBoardManagerDefaults()
  const [key] = useState(open ? 'open' : 'folded')
  return (
    <View style={{ padding: 12, width: 390, maxWidth: '100%' }}>
      <LaunchManagerChip
        key={key}
        view={defaults.view}
        modelSlot={defaults.modelSlot}
        defaultOpen={open}
        onLimit={defaults.onLimit}
        onAutonomy={defaults.onAutonomy}
        fallback={{
          slot: defaults.fallbackSlot,
          line: defaults.fallbackLine,
          ...(defaults.hasFallback ? { onClear: defaults.clearFallback } : {}),
        }}
      />
    </View>
  )
}

export const MANAGER_FINDING_VIEWS: NativeView[] = [
  {
    id: 'stop-finding-card',
    title: 'What was found on a stop',
    render: (address) => <Findings only={address.get('case')} />,
  },
  { id: 'run-head-manager-chip', title: 'Run head: one manager chip', render: () => <Head /> },
  {
    id: 'scope-manager-defaults',
    title: 'Manager defaults (supervisor drawer)',
    render: (address) => <Defaults open={address.get('state') !== 'folded'} />,
  },
]
