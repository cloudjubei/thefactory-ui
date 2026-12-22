import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'

import type { GetProcessRunSlotsResponse } from '../../../headless/api/generated/types.gen'
import { useRunSlots } from '../../../headless/hooks/useRunSlots'
import { RUN_SLOTS_COPY } from '../../../headless/utils/runSlotsConstants'
import {
  runSlotsChipText,
  runSlotsChipView,
  runSlotsPanelView,
} from '../../../headless/utils/runSlots'
import type { RunSlotsPanelView, RunSlotsRowView } from '../../../headless/utils/runSlotsTypes'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import BottomSheet from '../../primitives/BottomSheet'

type Fixture = {
  snapshot?: GetProcessRunSlotsResponse
  loading?: boolean
  error?: string
}

function Row({ row }: { row: RunSlotsRowView }) {
  const { theme, status } = useNativeTheme()
  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'baseline',
        gap: 8,
        borderRadius: 6,
        paddingHorizontal: 8,
        paddingVertical: 6,
        backgroundColor: row.highlighted ? status.queued.softBg : 'transparent',
      }}
      accessibilityLabel={row.highlighted ? RUN_SLOTS_COPY.thisRun : undefined}
    >
      <Text style={{ fontSize: 12, color: theme.text.secondary }}>{row.place}</Text>
      <Text style={{ fontSize: 12, fontWeight: '600', color: theme.text.primary }}>
        {row.title}
      </Text>
      <Text style={{ fontSize: 12, color: theme.text.muted }}>{row.where}</Text>
      {row.highlighted ? (
        <Text style={{ fontSize: 12, color: theme.text.secondary }}>{RUN_SLOTS_COPY.thisRun}</Text>
      ) : null}
    </View>
  )
}

function Section({ heading, rows }: { heading: string; rows: readonly RunSlotsRowView[] }) {
  const { theme } = useNativeTheme()
  if (rows.length === 0) return null
  return (
    <View accessibilityLabel={heading} style={{ marginTop: 12 }}>
      <Text
        style={{ fontSize: 12, fontWeight: '600', color: theme.text.secondary, marginBottom: 4 }}
      >
        {heading}
      </Text>
      {rows.map((row) => (
        <Row key={row.runId} row={row} />
      ))}
    </View>
  )
}

function PanelBody({
  loading,
  error,
  hasSnapshot,
  panel,
}: {
  loading: boolean
  error?: string
  hasSnapshot: boolean
  panel: RunSlotsPanelView
}) {
  const { theme, status } = useNativeTheme()
  return (
    <View>
      {error ? (
        <Text accessibilityRole="alert" style={{ fontSize: 12, color: status.stuck.softFg }}>
          {error}
        </Text>
      ) : null}
      {!hasSnapshot && loading ? (
        <Text style={{ fontSize: 12, color: theme.text.secondary }}>{RUN_SLOTS_COPY.loading}</Text>
      ) : null}
      {hasSnapshot && panel.empty ? (
        <Text style={{ fontSize: 12, color: theme.text.secondary }}>{RUN_SLOTS_COPY.empty}</Text>
      ) : null}
      {hasSnapshot ? (
        <Section heading={RUN_SLOTS_COPY.waitingHeading} rows={panel.waiting} />
      ) : null}
      {hasSnapshot ? (
        <Section heading={RUN_SLOTS_COPY.planningHeading} rows={panel.planning} />
      ) : null}
    </View>
  )
}

/**
 * The run-slots chip. With `fixture`, it draws that snapshot and does not
 * poll; without one, it reads the scheduler while mounted. The sheet is the
 * slots payload only — no reorder and no cap change.
 */
export function RunSlotsChip({
  runId,
  fixture,
  defaultOpen = false,
}: {
  runId: string
  fixture?: Fixture
  defaultOpen?: boolean
}) {
  const { theme } = useNativeTheme()
  const live = useRunSlots(fixture ? undefined : runId)
  const snapshot = fixture ? fixture.snapshot : live.snapshot
  const loading = fixture ? Boolean(fixture.loading) : live.loading
  const error = fixture ? fixture.error : live.error
  const [open, setOpen] = useState(defaultOpen)
  const chipView = snapshot ? runSlotsChipView(snapshot, runId) : undefined
  const text = runSlotsChipText(chipView, { loading: loading && !snapshot })
  const panel = runSlotsPanelView(snapshot, runId)
  const openSheet = () => {
    setOpen(true)
    if (!fixture) live.refresh()
  }
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={text.name}
        accessibilityState={{ expanded: open }}
        onPress={() => (open ? setOpen(false) : openSheet())}
        style={{
          borderWidth: 1,
          borderColor: theme.border.default,
          backgroundColor: theme.surface.base,
          borderRadius: 999,
          paddingHorizontal: 8,
          paddingVertical: 2,
        }}
      >
        <Text numberOfLines={1} style={{ fontSize: 11, color: theme.text.secondary }}>
          {text.text}
        </Text>
      </Pressable>
      <BottomSheet isOpen={open} onClose={() => setOpen(false)} title={RUN_SLOTS_COPY.chip}>
        <PanelBody
          loading={loading && !snapshot}
          error={error}
          hasSnapshot={snapshot !== undefined}
          panel={panel}
        />
      </BottomSheet>
    </>
  )
}
