import { useState, type ReactNode } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import {
  DEPLOYMENT_EARLIER_RUNS,
  DEPLOYMENT_HIDE_EARLIER_RUNS,
  DEPLOYMENT_GROUP_INTRO,
  DEPLOYMENT_GROUP_START_HEADING,
  DEPLOYMENT_NEEDS_YOU,
  DEPLOYMENT_NOT_STARTED,
  type DeploymentGroupStackView,
  type LaunchModelChipSlot,
  type UseGroupDeployment,
} from '../../../headless'
import { nativeRadii } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import Alert from '../../primitives/Alert'
import { Button } from '../../primitives/Button'
import { Switch } from '../../primitives/Switch'
import ToneBadge from '../chips/ToneBadge'
import DeploymentPastList from './DeploymentPastList'
import DeploymentRestart from './DeploymentRestart'
import DeploymentRunPanel from './DeploymentRunPanel'
import DeploymentSignInAsk from './DeploymentSignInAsk'
import DeploymentStopDialog from './DeploymentStopDialog'

export type DeploymentGroupPageProps = {
  deployment: UseGroupDeployment
  renderModelChip?: (slot: LaunchModelChipSlot) => ReactNode
  /** A past group deployment, pushed as its own screen. */
  groupRunId?: string
  onOpenGroupRun: (groupRunId: string) => void
}

function Stack({
  stack,
  deployment,
  folded,
  renderModelChip,
}: {
  stack: DeploymentGroupStackView
  deployment: UseGroupDeployment
  folded: boolean
  renderModelChip?: (slot: LaunchModelChipSlot) => ReactNode
}) {
  const { theme } = useNativeTheme()
  const [earlierShown, setEarlierShown] = useState(false)
  const { restart } = stack
  return (
    <View
      style={{
        gap: 10,
        padding: 12,
        borderWidth: 1,
        borderColor: theme.border.subtle,
        borderRadius: nativeRadii[3],
        backgroundColor: theme.surface.raised,
      }}
    >
      <DeploymentRunPanel
        run={stack.run}
        actions={deployment}
        heading={stack.title}
        folded={folded}
      />
      {restart ? (
        <DeploymentRestart
          restart={restart}
          modelChip={deployment.modelChip}
          {...(renderModelChip ? { renderModelChip } : {})}
          onToggleSkip={(stepId) => deployment.toggleRestartSkip(restart.projectId, stepId)}
          onStart={() => void deployment.restart(restart.runId)}
        />
      ) : null}
      {stack.earlier.length > 0 ? (
        <View style={{ gap: 10 }}>
          <Pressable accessibilityRole="button" onPress={() => setEarlierShown((s) => !s)}>
            <Text style={{ fontSize: 12, color: theme.accent.primary }}>
              {earlierShown
                ? DEPLOYMENT_HIDE_EARLIER_RUNS
                : DEPLOYMENT_EARLIER_RUNS(stack.earlier.length)}
            </Text>
          </Pressable>
          {earlierShown
            ? stack.earlier.map((run) => (
                <View
                  key={run.id}
                  style={{
                    padding: 12,
                    borderWidth: 1,
                    borderColor: theme.border.subtle,
                    borderRadius: nativeRadii[3],
                    backgroundColor: theme.surface.base,
                  }}
                >
                  <DeploymentRunPanel run={run} actions={deployment} folded />
                </View>
              ))
            : null}
        </View>
      ) : null}
    </View>
  )
}

/**
 * Native peer of web's `DeploymentGroupPage`: every project of each group
 * deployment going on with its real status, one that stopped or failed
 * offering Start again in its place, each confirmed on its own.
 */
export default function DeploymentGroupPage({
  deployment,
  renderModelChip,
  groupRunId,
  onOpenGroupRun,
}: DeploymentGroupPageProps) {
  const { theme } = useNativeTheme()
  const { page } = deployment
  const stop = deployment.stopAsked
  const card = {
    borderWidth: 1,
    borderColor: theme.border.subtle,
    borderRadius: nativeRadii[3],
    backgroundColor: theme.surface.raised,
  } as const
  const stacks = (list: DeploymentGroupStackView[], folded: boolean) => (
    <View style={{ gap: 10 }}>
      {list.map((stack) => (
        <Stack
          key={`${stack.groupRunId ?? ''}:${stack.projectId}:${stack.run.id}`}
          stack={stack}
          deployment={deployment}
          folded={folded}
          {...(renderModelChip ? { renderModelChip } : {})}
        />
      ))}
    </View>
  )
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ padding: 12, gap: 20 }}
    >
      {deployment.error ? (
        <Alert variant="error" onDismiss={deployment.dismissError}>
          {deployment.error}
        </Alert>
      ) : null}
      {groupRunId ? (
        stacks(deployment.groupRunStacks(groupRunId), false)
      ) : (
        <>
          {page.needsYou.length > 0 ? (
            <View style={{ gap: 4 }}>
              <View style={{ flexDirection: 'row' }}>
                <ToneBadge tone="on_hold" label={DEPLOYMENT_NEEDS_YOU(page.needsYou.length)} />
              </View>
              <Text style={{ fontSize: 12, color: theme.text.muted }}>
                {page.needsYou.map((n) => `${n.title}: ${n.step}`).join(' · ')}
              </Text>
            </View>
          ) : null}
          {page.signInAsk ? (
            <DeploymentSignInAsk {...page.signInAsk} onDismiss={deployment.dismissSignInAsk} />
          ) : null}
          {page.stacks.length > 0 ? stacks(page.stacks, true) : null}
          {page.notStarted.map((n) => (
            <View key={n.projectId} style={{ ...card, padding: 12, gap: 4 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={{ fontSize: 13, fontWeight: '600', color: theme.text.primary }}>
                  {n.title}
                </Text>
                <ToneBadge tone="empty" label={DEPLOYMENT_NOT_STARTED} />
              </View>
              <Text style={{ fontSize: 12, color: theme.text.muted }}>{n.reason}</Text>
            </View>
          ))}
          {page.showStart ? (
            <View style={{ gap: 8 }}>
              <Text style={{ fontSize: 15, fontWeight: '600', color: theme.text.primary }}>
                {DEPLOYMENT_GROUP_START_HEADING}
              </Text>
              <View style={{ ...card, overflow: 'hidden' }}>
                {page.picks.map((pick, index) => (
                  <View
                    key={pick.projectId}
                    style={{
                      padding: 12,
                      gap: 8,
                      borderTopWidth: index > 0 ? 1 : 0,
                      borderTopColor: theme.border.subtle,
                    }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <View style={{ flex: 1 }}>
                        <Text
                          style={{ fontSize: 13, fontWeight: '600', color: theme.text.primary }}
                        >
                          {pick.title}
                        </Text>
                        <Text style={{ fontSize: 11, color: theme.text.muted }}>
                          {pick.blocked ?? `${pick.runCount} steps`}
                        </Text>
                      </View>
                      <Switch
                        checked={pick.picked}
                        disabled={pick.blocked !== undefined}
                        onCheckedChange={() => deployment.togglePick(pick.projectId)}
                        accessibilityLabel={pick.title}
                      />
                    </View>
                    {pick.picked
                      ? pick.optionalSteps.map((step) => (
                          <Switch
                            key={step.id}
                            checked={step.state !== 'skipped'}
                            onCheckedChange={() =>
                              deployment.togglePickSkip(pick.projectId, step.id)
                            }
                            label={step.title}
                          />
                        ))
                      : null}
                  </View>
                ))}
              </View>
              <Text style={{ fontSize: 12, color: theme.text.muted }}>
                {DEPLOYMENT_GROUP_INTRO}
              </Text>
              <View
                style={{
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'flex-end',
                  gap: 8,
                }}
              >
                {renderModelChip ? renderModelChip(deployment.modelChip) : null}
                <Button
                  variant="run"
                  disabled={!page.canStart}
                  onPress={() => void deployment.start()}
                >
                  {page.startLabel}
                </Button>
              </View>
            </View>
          ) : null}
          <DeploymentPastList rows={page.past} onOpen={onOpenGroupRun} />
        </>
      )}
      <DeploymentStopDialog
        asked={
          stop ? { title: stop.title, step: stop.run.progress, runId: stop.run.id } : undefined
        }
        onKeepGoing={deployment.cancelStop}
        onStop={(id) => void deployment.confirmStop(id)}
      />
    </ScrollView>
  )
}
