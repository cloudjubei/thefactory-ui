import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import type { ProcessManagerLimits } from 'thefactory-tools/types'

import {
  PROCESS_MANAGER_LIMITS_COPY,
  processManagerRaiseDraft,
  processManagerRaiseRows,
  processManagerRaisedLimits,
  stepProcessManagerLimit,
  type ProcessManagerBudgetView,
  type ProcessManagerRaise,
  type ProcessRunManagerView,
} from '../../../headless'
import { nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { Button } from '../../primitives/Button'

export type RunManagerLimitsProps = {
  view: ProcessRunManagerView
  budget: ProcessManagerBudgetView
  /** Raise limits from here; read-only without it. */
  raise?: ProcessManagerRaise
  /** Why the last raise was refused, shown whether or not Raise limits is still offered. */
  error?: string
  /** Open on the Raise limits form. */
  initialRaising?: boolean
  /** The form's values as it opens, over the limits now. */
  initialDraft?: Partial<ProcessManagerLimits>
}

const LABEL_WIDTH = 72

/**
 * Native peer of web's `RunManagerLimits`: the Manager chip's details — why
 * it handed its stops over, a bar per limit with the used-up one first, what
 * its turns cost so far, and Raise limits with steppers and Apply to this run.
 */
export default function RunManagerLimits({
  view,
  budget,
  raise,
  error,
  initialRaising = false,
  initialDraft,
}: RunManagerLimitsProps) {
  const { theme, status } = useNativeTheme()
  const [raising, setRaising] = useState(initialRaising)
  const [draft, setDraft] = useState<ProcessManagerLimits>(() => ({
    ...processManagerRaiseDraft(budget),
    ...initialDraft,
  }))
  const [alsoForNewRuns, setAlsoForNewRuns] = useState(false)
  const open = () => {
    setDraft(processManagerRaiseDraft(budget))
    setAlsoForNewRuns(false)
    setRaising(true)
  }
  const changed = processManagerRaisedLimits(budget, draft)
  const apply = () => {
    if (!raise) return
    setRaising(false)
    void raise.apply(changed, alsoForNewRuns)
  }
  const small = { fontSize: 12, color: theme.text.secondary }
  const muted = { fontSize: 11, color: theme.text.muted }

  if (raising && raise) {
    return (
      <View
        accessibilityLabel={PROCESS_MANAGER_LIMITS_COPY.raiseTitle}
        style={{ gap: nativeSpace[3] }}
      >
        <Text style={{ fontSize: 13, fontWeight: '600', color: theme.text.primary }}>
          {PROCESS_MANAGER_LIMITS_COPY.raiseTitle}
        </Text>
        {processManagerRaiseRows(budget, draft).map((row) => (
          <View
            key={row.key}
            style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[2] }}
          >
            <Text style={[small, { width: LABEL_WIDTH }]}>{row.label}</Text>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                borderWidth: 1,
                borderColor: theme.border.subtle,
                borderRadius: nativeRadii[2],
              }}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={PROCESS_MANAGER_LIMITS_COPY.lower(row.label)}
                accessibilityState={{ disabled: !row.canLower }}
                disabled={!row.canLower}
                hitSlop={4}
                onPress={() => setDraft(stepProcessManagerLimit(budget, draft, row.key, -1))}
                style={{ width: 32, height: 32, alignItems: 'center', justifyContent: 'center' }}
              >
                <Text
                  style={{
                    fontSize: 15,
                    color: theme.text.secondary,
                    opacity: row.canLower ? 1 : 0.4,
                  }}
                >
                  −
                </Text>
              </Pressable>
              <Text
                style={{
                  minWidth: 48,
                  textAlign: 'center',
                  fontSize: 13,
                  color: theme.text.primary,
                  fontVariant: ['tabular-nums'],
                }}
              >
                {row.value}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={PROCESS_MANAGER_LIMITS_COPY.higher(row.label)}
                hitSlop={4}
                onPress={() => setDraft(stepProcessManagerLimit(budget, draft, row.key, 1))}
                style={{ width: 32, height: 32, alignItems: 'center', justifyContent: 'center' }}
              >
                <Text style={{ fontSize: 15, color: theme.text.secondary }}>+</Text>
              </Pressable>
            </View>
            <Text style={[muted, { flex: 1 }]}>{row.hint}</Text>
          </View>
        ))}
        {raise.alsoFor ? (
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: alsoForNewRuns }}
            accessibilityLabel={raise.alsoFor}
            onPress={() => setAlsoForNewRuns((v) => !v)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[2] }}
          >
            <View
              style={{
                width: 20,
                height: 20,
                borderRadius: 4,
                borderWidth: 1.5,
                borderColor: alsoForNewRuns ? theme.accent.primary : theme.border.strong,
                backgroundColor: alsoForNewRuns ? theme.accent.primary : 'transparent',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {alsoForNewRuns ? (
                <Text style={{ fontSize: 12, color: theme.text.inverted, fontWeight: '700' }}>
                  ✓
                </Text>
              ) : null}
            </View>
            <Text style={[small, { flex: 1 }]}>{raise.alsoFor}</Text>
          </Pressable>
        ) : null}
        <View style={{ flexDirection: 'row', gap: nativeSpace[2] }}>
          <Button
            size="sm"
            variant="primary"
            disabled={Object.keys(changed).length === 0 || raise.applying}
            onPress={apply}
          >
            {PROCESS_MANAGER_LIMITS_COPY.apply}
          </Button>
          <Button size="sm" variant="ghost" onPress={() => setRaising(false)}>
            {PROCESS_MANAGER_LIMITS_COPY.cancel}
          </Button>
        </View>
        <Text style={muted}>{PROCESS_MANAGER_LIMITS_COPY.note}</Text>
      </View>
    )
  }

  return (
    <View accessibilityLabel={PROCESS_MANAGER_LIMITS_COPY.callout} style={{ gap: nativeSpace[3] }}>
      <Text style={{ fontSize: 13, fontWeight: '600', color: theme.text.primary }}>
        {view.title}
      </Text>
      {budget.handedOver ? (
        <Text style={{ fontSize: 12, color: status.stuck.softFg }}>{budget.handedOver}</Text>
      ) : null}
      {budget.rows.map((row) => (
        <View
          key={row.key}
          style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[2] }}
        >
          <Text style={[small, { width: LABEL_WIDTH }]}>{row.label}</Text>
          <View
            accessibilityRole="progressbar"
            accessibilityLabel={row.label}
            accessibilityValue={{ min: 0, max: 100, now: Math.round(row.fraction * 100) }}
            style={{
              flex: 1,
              height: 6,
              borderRadius: 3,
              overflow: 'hidden',
              backgroundColor: theme.surface.muted,
            }}
          >
            <View
              style={{
                height: 6,
                width: `${Math.round(row.fraction * 100)}%`,
                backgroundColor: row.spent ? status.stuck.bg : status.done.bg,
              }}
            />
          </View>
          <Text
            style={{
              fontSize: 12,
              color: row.spent ? status.stuck.softFg : theme.text.secondary,
              fontVariant: ['tabular-nums'],
            }}
          >
            {row.used} / {row.limit}
          </Text>
        </View>
      ))}
      {(error ?? raise?.error) ? (
        <Text accessibilityRole="alert" style={{ fontSize: 12, color: status.stuck.softFg }}>
          {error ?? raise?.error}
        </Text>
      ) : null}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          borderTopWidth: 1,
          borderTopColor: theme.border.subtle,
          paddingTop: nativeSpace[2],
        }}
      >
        <Text style={[muted, { flex: 1, fontSize: 12 }]}>
          {PROCESS_MANAGER_LIMITS_COPY.cost} {budget.cost}
        </Text>
        {raise ? (
          <Pressable accessibilityRole="button" onPress={open} hitSlop={6}>
            <Text style={{ fontSize: 12, fontWeight: '500', color: theme.accent.primary }}>
              {PROCESS_MANAGER_LIMITS_COPY.raise}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  )
}
