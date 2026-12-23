import { useState } from 'react'
import { Linking, Text, View, type ViewStyle } from 'react-native'
import {
  DEPLOYMENT_AT_COMMIT,
  DEPLOYMENT_CARRY_ON,
  DEPLOYMENT_COMMITS,
  DEPLOYMENT_PROGRESS,
  DEPLOYMENT_RETRY,
  DEPLOYMENT_SIGN_IN_HOLD_NOTE,
  DEPLOYMENT_STARTED_BY,
  DEPLOYMENT_STEP_CARRIED,
  DEPLOYMENT_STEP_CONFIRMED,
  DEPLOYMENT_STEP_NO_OUTPUT,
  DEPLOYMENT_STEP_NOT_STARTED,
  DEPLOYMENT_STEP_SKIPPED,
  DEPLOYMENT_STOP,
  DEPLOYMENT_STOP_DEPLOYMENT,
  DEPLOYMENT_STOPPED_NOTE,
  DEPLOYMENT_TAG_WORD,
  deploymentStepBody,
  deploymentStepIsLive,
  foldDeploymentSteps,
  needsProviderSignIn,
  useDeploymentOpenSteps,
  useProviderSignIn,
  type DeploymentRunActions,
  type DeploymentRunView,
  type DeploymentStepBodyKind,
  type DeploymentStepRowView,
} from '../../../headless'
import { nativeFontFamilies, nativeRadii } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { Button } from '../../primitives/Button'
import DurationChip from '../chips/DurationChip'
import ToneBadge from '../chips/ToneBadge'
import { TerminalOutput } from '../TerminalOutput'
import DeploymentFixerOutput from './DeploymentFixerOutput'
import DeploymentReleaseCard from './DeploymentReleaseCard'
import DeploymentSignInAsk from './DeploymentSignInAsk'
import DeploymentStepList from './DeploymentStepList'
import DeploymentVersionAsk from './DeploymentVersionAsk'

export type DeploymentRunPanelProps = {
  run: DeploymentRunView
  actions: DeploymentRunActions
  heading?: string
  folded?: boolean
}

const QUIET_WORDS: Partial<Record<DeploymentStepBodyKind, string>> = {
  queued: DEPLOYMENT_STEP_NOT_STARTED,
  skipped: DEPLOYMENT_STEP_SKIPPED,
  confirmed: DEPLOYMENT_STEP_CONFIRMED,
}

/** Native peer of web's `DeploymentRunPanel`: one deployment as its steps, decisions on their step. */
export default function DeploymentRunPanel({
  run,
  actions,
  heading,
  folded = false,
}: DeploymentRunPanelProps) {
  const { theme, status } = useNativeTheme()
  const { open, toggle } = useDeploymentOpenSteps(run, actions.openStep)
  const [unfolded, setUnfolded] = useState(false)
  const acting = actions.acting(run.id)
  const wanted = run.failure?.signIn
  const signIn = useProviderSignIn(wanted?.provider ?? '')
  const asksSignIn = !!signIn.spec && signIn.available && needsProviderSignIn(signIn.view)

  const callout = (tone: 'on_hold' | 'stuck' | 'empty'): ViewStyle => ({
    gap: 6,
    padding: 12,
    borderWidth: 1,
    borderRadius: nativeRadii[3],
    borderColor: tone === 'empty' ? theme.border.default : status[tone].softBorder,
    backgroundColor: tone === 'empty' ? theme.surface.base : status[tone].softBg,
  })
  const title = (text: string) => (
    <Text style={{ fontSize: 13, fontWeight: '600', color: theme.text.primary }}>{text}</Text>
  )
  const line = (text: string) => (
    <Text style={{ fontSize: 12, color: theme.text.secondary }}>{text}</Text>
  )
  const muted = (text: string) => (
    <Text style={{ fontSize: 12, color: theme.text.muted }}>{text}</Text>
  )
  const output = (text: string | undefined, live: boolean) =>
    text === undefined ? null : text ? (
      <TerminalOutput text={text} follow={live} />
    ) : (
      muted(DEPLOYMENT_STEP_NO_OUTPUT)
    )
  const stopButton = (label: string) =>
    run.canStop ? (
      <Button variant="ghost" size="sm" onPress={() => actions.requestStop(run.id)}>
        {label}
      </Button>
    ) : null
  const buttons = {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  } as const

  const body = (row: DeploymentStepRowView) => {
    const inner = openBody(row)
    if (!row.release && !row.approval) return inner
    const approval = row.approval
    return (
      <View style={{ gap: 8 }}>
        {approval ? (
          <View style={callout('on_hold')}>
            {title(approval.title)}
            {line(approval.line)}
            <View style={{ flexDirection: 'row' }}>
              <Button
                size="sm"
                onPress={() => void Linking.openURL(approval.url).catch(() => undefined)}
              >
                {`${approval.action} ↗`}
              </Button>
            </View>
          </View>
        ) : null}
        {row.release ? <DeploymentReleaseCard release={row.release} /> : null}
        {inner}
      </View>
    )
  }

  const mono = (text: string, color: string, fontSize = 11.5) => (
    <Text style={{ fontFamily: nativeFontFamilies.mono, fontSize, color }}>{text}</Text>
  )

  const openBody = (row: DeploymentStepRowView) => {
    if (!open.has(row.id)) return null
    const log = row.attempt > 0 ? actions.logOf(run.id, row.id, row.attempt) : undefined
    const kind = deploymentStepBody(run, row)
    const live = deploymentStepIsLive(row)
    const confirm = run.confirm
    const failure = run.failure
    if (kind === 'version' && run.versionAsk) {
      const ask = run.versionAsk
      return (
        <DeploymentVersionAsk
          ask={ask}
          style={callout('on_hold')}
          acting={acting}
          onAnswer={(versions) => void actions.answerVersion(run.id, ask.stepId, versions)}
          {...(run.canStop ? { onStop: () => actions.requestStop(run.id) } : {})}
        />
      )
    }
    if (kind === 'confirm' && confirm) {
      return (
        <View style={callout('on_hold')}>
          {title(confirm.question)}
          {line(confirm.note ?? confirm.what)}
          {confirm.bumps ? null : (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
              {confirm.publish ? line(DEPLOYMENT_TAG_WORD) : null}
              {confirm.publish ? mono(confirm.publish.tag, theme.text.primary) : null}
              {confirm.publish ? line('·') : null}
              {line(DEPLOYMENT_AT_COMMIT)}
              {mono(confirm.shortSha, theme.text.primary)}
            </View>
          )}
          {confirm.publish ? (
            <View style={{ gap: 4 }}>
              {line(confirm.publish.filesSummary)}
              {confirm.publish.files.map((f) => (
                <View key={f.path} style={{ flexDirection: 'row', gap: 8 }}>
                  {mono(f.path, theme.text.primary, 11)}
                  <Text style={{ fontSize: 12, color: theme.text.muted }}>{f.size}</Text>
                </View>
              ))}
            </View>
          ) : null}
          {confirm.bumps ? (
            <View style={{ gap: 4 }}>
              {confirm.bumps.map((b) => (
                <View
                  key={b.projectId}
                  style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}
                >
                  <Text style={{ fontSize: 12, fontWeight: '500', color: theme.text.primary }}>
                    {b.title}
                  </Text>
                  {mono(b.from, theme.text.muted, 11)}
                  <Text style={{ fontSize: 12, color: theme.text.muted }}>→</Text>
                  {mono(b.to, theme.text.primary, 11)}
                </View>
              ))}
            </View>
          ) : confirm.commits.length > 0 ? (
            <View style={{ gap: 4 }}>
              {line(DEPLOYMENT_COMMITS(confirm.commits.length))}
              {confirm.commits.map((c) => (
                <View key={c.sha} style={{ flexDirection: 'row', gap: 8 }}>
                  <Text
                    style={{
                      fontFamily: nativeFontFamilies.mono,
                      fontSize: 11,
                      color: theme.text.muted,
                    }}
                  >
                    {c.shortSha}
                  </Text>
                  <Text style={{ flex: 1, fontSize: 12, color: theme.text.primary }}>
                    {c.subject}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}
          <View style={buttons}>
            <Button
              size="sm"
              disabled={acting}
              onPress={() => void actions.confirm(run.id, confirm.stepId)}
            >
              {confirm.button}
            </Button>
            {stopButton(DEPLOYMENT_STOP_DEPLOYMENT)}
          </View>
        </View>
      )
    }
    if (kind === 'carry-on-ask' && failure?.ask) {
      return (
        <View style={{ gap: 8 }}>
          {output(log, live)}
          <View style={callout('stuck')}>
            {title(failure.ask.question)}
            {line(failure.ask.error)}
            {line(failure.ask.next)}
            <View style={buttons}>
              <Button
                variant="danger"
                size="sm"
                disabled={acting}
                onPress={() => void actions.carryOn(run.id, failure.stepId)}
              >
                {DEPLOYMENT_CARRY_ON}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={acting}
                onPress={() => void actions.retry(run.id, failure.stepId)}
              >
                {DEPLOYMENT_RETRY}
              </Button>
              {stopButton(DEPLOYMENT_STOP_DEPLOYMENT)}
            </View>
          </View>
        </View>
      )
    }
    if (kind === 'sign-in' && row.heldForSignIn) {
      return (
        <DeploymentSignInAsk
          provider={row.heldForSignIn.provider}
          title={row.stateLabel}
          line={DEPLOYMENT_SIGN_IN_HOLD_NOTE}
          {...(row.heldForSignIn.region ? { region: row.heldForSignIn.region } : {})}
        />
      )
    }
    if (kind === 'fixing' && row.fixing) {
      return (
        <View style={{ gap: 8 }}>
          {output(log, live)}
          <DeploymentFixerOutput projectId={run.projectId} fixing={row.fixing} />
        </View>
      )
    }
    if (kind === 'starting' && row.starting) {
      return (
        <View style={{ gap: 8 }}>
          {line(`${row.starting.label} ${row.starting.url}`)}
          {output(log, live)}
        </View>
      )
    }
    if (kind === 'failure' && failure) {
      return (
        <View style={{ gap: 8 }}>
          {output(log, live)}
          <View style={callout(failure.environment ? 'on_hold' : 'stuck')}>
            {title(failure.reason)}
            <View style={buttons}>
              {asksSignIn && signIn.spec ? (
                <Button
                  size="sm"
                  loading={signIn.starting}
                  onPress={() => signIn.signIn(wanted?.region)}
                >
                  {signIn.spec.action}
                </Button>
              ) : null}
              <Button
                variant={asksSignIn ? 'secondary' : 'primary'}
                size="sm"
                disabled={acting}
                onPress={() => void actions.retry(run.id, failure.stepId)}
              >
                {DEPLOYMENT_RETRY}
              </Button>
              {failure.canCarryOn ? (
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={acting}
                  onPress={() => void actions.askCarryOn(run.id, failure.stepId)}
                >
                  {DEPLOYMENT_CARRY_ON}
                </Button>
              ) : null}
              {stopButton(DEPLOYMENT_STOP_DEPLOYMENT)}
            </View>
            {asksSignIn && signIn.error ? (
              <Text style={{ fontSize: 12, color: status.stuck.softFg }}>{signIn.error}</Text>
            ) : null}
            <Text style={{ fontSize: 11, color: theme.text.muted }}>{failure.hint}</Text>
          </View>
        </View>
      )
    }
    if (kind === 'stopped') {
      return (
        <View style={{ gap: 8 }}>
          {output(log, live)}
          <View style={callout('empty')}>
            {title(run.stoppedAt ?? '')}
            {line(DEPLOYMENT_STOPPED_NOTE)}
          </View>
        </View>
      )
    }
    if (kind === 'output') return output(log, live)
    if (kind === 'carried') {
      return (
        <View style={{ gap: 8 }}>
          {muted(DEPLOYMENT_STEP_CARRIED)}
          {output(log, live)}
        </View>
      )
    }
    return muted(QUIET_WORDS[kind] ?? '')
  }

  const shown = foldDeploymentSteps(run.steps, run.currentStepId, !folded || unfolded)
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
        {heading ? (
          <Text style={{ fontSize: 13, fontWeight: '600', color: theme.text.primary }}>
            {heading}
          </Text>
        ) : null}
        <ToneBadge tone={run.tone} label={run.statusLabel} />
        {run.duration ? <DurationChip label={run.duration} /> : null}
        <View style={{ flex: 1 }} />
        {stopButton(DEPLOYMENT_STOP)}
      </View>
      <Text style={{ fontSize: 12, color: theme.text.muted }}>
        {folded
          ? `${DEPLOYMENT_PROGRESS(run.doneCount, run.total)} · ${run.progress}`
          : DEPLOYMENT_STARTED_BY(run.started)}
      </Text>
      {run.signIn ? (
        <DeploymentSignInAsk
          provider={run.signIn.provider}
          title={run.signIn.title}
          line={run.signIn.line}
          {...(run.signIn.region ? { region: run.signIn.region } : {})}
        />
      ) : null}
      <DeploymentStepList
        rows={shown.rows}
        earlier={shown.earlier}
        later={shown.later}
        onUnfold={() => setUnfolded(true)}
        onToggle={(row) => toggle(row.id)}
        isOpen={(row) => open.has(row.id)}
        renderBody={body}
        onReveal={(row, file) => void actions.revealOutput(run.id, row.id, file.path)}
        revealOf={(row, file) => actions.revealOf(run.id, row.id, file.path)}
      />
    </View>
  )
}
