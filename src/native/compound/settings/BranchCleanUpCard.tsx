import { useState, type ReactNode } from 'react'
import { Text, View } from 'react-native'
import {
  BRANCH_CLEAN_UP_COPY,
  branchCleanUpKeptLabel,
  type BranchCleanUpCardProps,
  type BranchCleanUpRow,
} from '../../../headless'
import { nativeFontFamilies, nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import Alert, { useAlertTextStyle } from '../../primitives/Alert'
import { Button } from '../../primitives/Button'

function Row({ children, footer = false }: { children: ReactNode; footer?: boolean }) {
  const { theme } = useNativeTheme()
  return (
    <View
      style={{
        borderTopWidth: 1,
        borderTopColor: theme.border.subtle,
        paddingHorizontal: nativeSpace[6],
        paddingVertical: nativeSpace[4],
        ...(footer
          ? {
              flexDirection: 'row',
              flexWrap: 'wrap',
              justifyContent: 'flex-end',
              gap: nativeSpace[4],
            }
          : {}),
      }}
    >
      {children}
    </View>
  )
}

function BranchRows({ rows }: { rows: BranchCleanUpRow[] }) {
  const { theme } = useNativeTheme()
  return rows.map(({ branch, detail }) => (
    <Row key={branch}>
      <Text
        style={{ fontSize: 13, fontFamily: nativeFontFamilies.mono, color: theme.text.primary }}
      >
        {branch}
      </Text>
      <Text style={{ fontSize: 12, color: theme.text.secondary }}>{detail}</Text>
    </Row>
  ))
}

function Card({ children }: { children: ReactNode }) {
  const { theme } = useNativeTheme()
  return (
    <View
      accessibilityLabel={BRANCH_CLEAN_UP_COPY.title}
      style={{
        borderWidth: 1,
        borderColor: theme.border.default,
        borderRadius: nativeRadii[2],
        backgroundColor: theme.surface.raised,
        overflow: 'hidden',
      }}
    >
      {children}
    </View>
  )
}

function Paused({
  problem,
  retrying,
  onRetry,
}: {
  problem: string
  retrying: boolean
  onRetry: () => void
}) {
  const words = useAlertTextStyle()
  return (
    <Alert>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: nativeSpace[4],
        }}
      >
        <Text style={[words, { flexGrow: 1, flexShrink: 1, flexBasis: 224 }]}>{problem}</Text>
        <Button variant="secondary" size="sm" loading={retrying} onPress={onRetry}>
          {BRANCH_CLEAN_UP_COPY.retry}
        </Button>
      </View>
    </Alert>
  )
}

/**
 * Native peer of web's `BranchCleanUpCard`: a project's first branch clean-up,
 * under "Delete merged branches" in its delivery settings.
 */
export default function BranchCleanUpCard({
  view,
  saving,
  onConfirm,
  onTurnOff,
  onRetry,
  initialKeptOpen = false,
}: BranchCleanUpCardProps) {
  const { theme, status } = useNativeTheme()
  const [keptOpen, setKeptOpen] = useState(initialKeptOpen)
  const head = { paddingHorizontal: nativeSpace[6], paddingVertical: nativeSpace[5] }
  if (view.kind === 'paused') {
    return <Paused problem={view.problem} retrying={view.retrying} onRetry={onRetry} />
  }
  if (view.kind === 'done') {
    const said = (
      <Text
        accessibilityLiveRegion="polite"
        style={{ fontSize: 14, fontWeight: '500', color: status.done.softFg }}
      >
        {view.text}
      </Text>
    )
    if (view.kept.length === 0) return said
    return (
      <Card>
        <View style={head}>{said}</View>
        <Row>
          <Text style={{ fontSize: 12, fontWeight: '500', color: theme.text.secondary }}>
            {BRANCH_CLEAN_UP_COPY.kept}
          </Text>
        </Row>
        <BranchRows rows={view.kept} />
      </Card>
    )
  }
  const { confirm } = view
  return (
    <Card>
      <View style={head}>
        <Text style={{ fontSize: 14, fontWeight: '600', color: theme.text.primary }}>
          {BRANCH_CLEAN_UP_COPY.title}
        </Text>
        <Text style={{ fontSize: 12, color: theme.text.secondary }}>
          {BRANCH_CLEAN_UP_COPY.intro}
        </Text>
      </View>
      {view.note ? (
        <Row>
          <Text
            accessibilityLiveRegion="polite"
            style={{ fontSize: 14, color: theme.text.secondary }}
          >
            {view.note}
          </Text>
        </Row>
      ) : null}
      <BranchRows rows={view.remove} />
      {view.keep.length > 0 ? (
        <Row>
          <Button
            variant="link"
            size="sm"
            hitSlop={8}
            style={{ alignSelf: 'flex-start', minHeight: 0, paddingVertical: 0 }}
            accessibilityState={{ expanded: keptOpen }}
            onPress={() => setKeptOpen((open) => !open)}
          >
            {branchCleanUpKeptLabel(view.keep.length, keptOpen)}
          </Button>
        </Row>
      ) : null}
      {keptOpen ? <BranchRows rows={view.keep} /> : null}
      {view.problem ? (
        <Row>
          <Alert>{view.problem}</Alert>
        </Row>
      ) : null}
      <Row footer>
        <Button variant="secondary" size="sm" disabled={saving} onPress={onTurnOff}>
          {BRANCH_CLEAN_UP_COPY.turnOff}
        </Button>
        {view.canRetry ? (
          <Button size="sm" onPress={onRetry}>
            {BRANCH_CLEAN_UP_COPY.retry}
          </Button>
        ) : null}
        {confirm ? (
          <Button size="sm" disabled={saving} onPress={() => onConfirm(confirm.branches)}>
            {confirm.label}
          </Button>
        ) : null}
      </Row>
    </Card>
  )
}
