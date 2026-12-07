import { useState, type ReactNode } from 'react'
import { Text, View } from 'react-native'

import {
  GROUP_SIGN_OFF_DEMO_TEXT,
  formatDurationMs,
  useDurationTimer,
  useGroupSignOffDemo,
  type GroupSignOffDemoRepo,
  type GroupSignOffDemoRow,
  type UseGroupSignOffDemo,
} from '../../../../headless'
import { nativeFontFamilies, nativeRadii, nativeSpace } from '../../../../tokens/native'
import { useNativeTheme } from '../../../hooks/useNativeTheme'
import Alert from '../../../primitives/Alert'
import { Button } from '../../../primitives/Button'
import { Switch } from '../../../primitives/Switch'
import { Textarea } from '../../../primitives/Textarea'
import ToneBadge from '../../chips/ToneBadge'
import { useClipboardHost } from '../../ClipboardHostContext'

const TEXT = GROUP_SIGN_OFF_DEMO_TEXT

export type GroupSignOffDemoCardProps = Omit<UseGroupSignOffDemo, 'screen'> & {
  screen: NonNullable<UseGroupSignOffDemo['screen']>
  /** The clock "Building" counts from — fixed for a showcase state. */
  now?: number
}

function Shell({ header, children }: { header: string; children: ReactNode }) {
  const { theme } = useNativeTheme()
  return (
    <View
      accessibilityLabel={TEXT.title}
      style={{
        gap: 10,
        padding: nativeSpace[4],
        borderWidth: 1,
        borderColor: theme.border.subtle,
        borderRadius: nativeRadii[3],
        backgroundColor: theme.surface.raised,
      }}
    >
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', gap: 8 }}>
        <Text
          style={{
            fontSize: 10.5,
            fontWeight: '600',
            letterSpacing: 0.8,
            textTransform: 'uppercase',
            color: theme.text.muted,
          }}
        >
          {TEXT.title}
        </Text>
        {header ? (
          <Text style={{ fontSize: 12, fontWeight: '500', color: theme.text.secondary }}>
            {header}
          </Text>
        ) : null}
      </View>
      {children}
    </View>
  )
}

function Line({ children, muted = false }: { children: ReactNode; muted?: boolean }) {
  const { theme } = useNativeTheme()
  return (
    <Text style={{ fontSize: 12.5, color: muted ? theme.text.muted : theme.text.secondary }}>
      {children}
    </Text>
  )
}

function Rows({ rows }: { rows: readonly GroupSignOffDemoRow[] }) {
  const { theme } = useNativeTheme()
  return (
    <View style={{ gap: 8 }}>
      {rows.map((row) => (
        <View key={row.legId} style={{ gap: 2 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
            <Text style={{ fontSize: 13, fontWeight: '600', color: theme.text.primary }}>
              {row.name}
            </Text>
            <ToneBadge tone={row.badge.tone} label={row.badge.label} />
          </View>
          {row.line ? (
            <Text
              selectable
              style={{
                fontSize: 11.5,
                fontFamily: nativeFontFamilies.mono,
                color: theme.text.muted,
              }}
            >
              {row.line}
            </Text>
          ) : null}
          {row.error ? <Alert variant="error">{row.error}</Alert> : null}
        </View>
      ))}
    </View>
  )
}

function Confirmed({
  label,
  question,
  loading,
  disabled,
  onConfirm,
}: {
  label: string
  question: string
  loading: boolean
  disabled: boolean
  onConfirm: () => void
}) {
  const [asking, setAsking] = useState(false)
  if (!asking) {
    return (
      <Button
        size="sm"
        variant="ghost"
        loading={loading}
        disabled={disabled}
        onPress={() => setAsking(true)}
      >
        {label}
      </Button>
    )
  }
  return (
    <View style={{ gap: 6 }}>
      <Line>{question}</Line>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Button
          size="sm"
          variant="danger"
          onPress={() => {
            setAsking(false)
            onConfirm()
          }}
        >
          {TEXT.confirm}
        </Button>
        <Button size="sm" variant="ghost" onPress={() => setAsking(false)}>
          {TEXT.cancel}
        </Button>
      </View>
    </View>
  )
}

function CopyCheckout({ text }: { text: string }) {
  const { copyText } = useClipboardHost()
  const [copied, setCopied] = useState(false)
  if (!copyText) return null
  return (
    <Button
      size="sm"
      variant="ghost"
      onPress={() => void copyText(text).then(() => setCopied(true))}
    >
      {copied ? TEXT.copied : TEXT.copy}
    </Button>
  )
}

/**
 * The demo for the recording, above "Still to record": ask for a branch per
 * repo on top of the pull requests, watch it build, then record from it.
 */
export function GroupSignOffDemoCard({
  screen,
  acting,
  error,
  setNote,
  toggleRepo,
  startChange,
  cancelChange,
  build,
  rebuild,
  stop,
  remove,
  now,
}: GroupSignOffDemoCardProps) {
  const { theme } = useNativeTheme()
  const ticking = useDurationTimer(screen.phase === 'building' && now === undefined)
  const busy = acting !== undefined
  const errorLine = error ? <Alert variant="error">{error}</Alert> : null
  const removeButton = (
    <Confirmed
      label={TEXT.remove}
      question={TEXT.removeConfirm}
      loading={acting === 'delete'}
      disabled={busy}
      onConfirm={() => void remove()}
    />
  )

  if (screen.phase === 'ask') {
    return (
      <Shell header="">
        <Line>{TEXT.askLine}</Line>
        <Textarea
          rows={3}
          value={screen.note}
          placeholder={TEXT.notePlaceholder}
          accessibilityLabel={TEXT.notePlaceholder}
          onChangeText={setNote}
        />
        <View style={{ gap: 6 }}>
          {screen.repos.map((repo) => (
            <Switch
              key={repo.legId}
              checked={repo.ticked}
              label={repo.name}
              onCheckedChange={() => toggleRepo(repo.legId)}
            />
          ))}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Button
            size="sm"
            variant="primary"
            loading={acting === 'build'}
            disabled={!screen.canSend || busy}
            onPress={() => void build()}
          >
            {TEXT.build}
          </Button>
          {screen.canCancel ? (
            <Button size="sm" variant="ghost" onPress={cancelChange}>
              {TEXT.cancel}
            </Button>
          ) : null}
        </View>
        <Line muted>{TEXT.deletedWhen}</Line>
        {errorLine}
      </Shell>
    )
  }

  if (screen.phase === 'building') {
    const elapsed = formatDurationMs((now ?? ticking) - (screen.startedAt ?? now ?? ticking))
    return (
      <Shell header={TEXT.building(elapsed)}>
        <Rows rows={screen.rows} />
        <Confirmed
          label={TEXT.stop}
          question={TEXT.stopConfirm}
          loading={acting === 'stop'}
          disabled={busy}
          onConfirm={() => void stop()}
        />
        <Line muted>{TEXT.stopLine}</Line>
        {errorLine}
      </Shell>
    )
  }

  if (screen.phase === 'ready') {
    const steps = [TEXT.stepRestart, ...screen.howTo]
    return (
      <Shell header={TEXT.ready}>
        <Rows rows={screen.rows} />
        <View style={{ gap: 6 }}>
          <Line>{`1. ${TEXT.stepCheckout(screen.rows.length > 1)}`}</Line>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
            <Text
              selectable
              style={{
                fontSize: 12,
                fontFamily: nativeFontFamilies.mono,
                color: theme.text.primary,
              }}
            >
              {screen.checkout}
            </Text>
            <CopyCheckout text={screen.checkout ?? ''} />
          </View>
          {steps.map((step, i) => (
            <Line key={step}>{`${i + 2}. ${step}`}</Line>
          ))}
        </View>
        {screen.checksLine ? <Line>{screen.checksLine}</Line> : null}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Button size="sm" variant="secondary" disabled={busy} onPress={startChange}>
            {TEXT.change}
          </Button>
          {removeButton}
        </View>
        {errorLine}
      </Shell>
    )
  }

  const stale = screen.phase === 'stale'
  return (
    <Shell header={stale ? TEXT.outOfDate : TEXT.failed}>
      <Rows rows={screen.rows} />
      {stale ? <Line>{TEXT.outOfDateLine}</Line> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Button
          size="sm"
          variant="primary"
          loading={acting === 'rebuild'}
          disabled={busy}
          onPress={() => void rebuild()}
        >
          {stale ? TEXT.rebuild : TEXT.tryAgain}
        </Button>
        {stale ? null : (
          <Button size="sm" variant="ghost" disabled={busy} onPress={startChange}>
            {TEXT.change}
          </Button>
        )}
        {removeButton}
      </View>
      {errorLine}
    </Shell>
  )
}

/** The demo card, live for one group run; nothing while there is nothing to show. */
export default function GroupSignOffDemo({
  groupRunId,
  repos,
}: {
  groupRunId: string
  /** The sign-off's repos with a run, memoized. */
  repos: readonly GroupSignOffDemoRepo[]
}) {
  const demo = useGroupSignOffDemo(groupRunId, repos)
  if (!demo.screen) return null
  return <GroupSignOffDemoCard {...demo} screen={demo.screen} />
}
