import { Pressable, Text, View } from 'react-native'

import { CLI_AGENT_CARD_TEXT } from '../../../headless/utils/cliAgentCardConstants'
import type { CliAgentCardNotice } from '../../../headless/utils/cliAgentCardTypes'
import type { CliImageBuildAction, CliImageRow } from '../../../headless/utils/cliImageViewTypes'
import { nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconCheck } from '../../icons/IconCheck'
import { IconChevronDown } from '../../icons/IconChevronDown'
import { IconRobot } from '../../icons/IconRobot'
import { Button } from '../../primitives/Button'
import { CliImageBuildPill } from './CliImageBuildPill'
import { CliImageVersionChip } from './CliImageVersionChip'

export type CliAgentCardHeaderProps = {
  cliName: string
  open: boolean
  onToggle: () => void
  version: CliImageRow | undefined
  versionLoading: boolean
  /** What the collapsed card says about its image; the open card says it in full below. */
  notice: CliAgentCardNotice | undefined
  buildAction: CliImageBuildAction | undefined
  onBuild: () => void
  enabled: boolean
  /** The image is being rebuilt, so the card is locked. */
  locked: boolean
  onToggleEnabled: () => void
  /** Epoch ms a running build's time is read against; the clock's when left out. */
  buildNow?: number
}

function Notice({
  notice,
  cliName,
  buildNow,
}: {
  notice: CliAgentCardNotice
  cliName: string
  buildNow?: number
}) {
  const { status } = useNativeTheme()
  switch (notice.kind) {
    case 'building':
      return <CliImageBuildPill cliName={cliName} update={notice.update} now={buildNow} />
    case 'failed':
      return (
        <View
          accessible
          accessibilityLabel={notice.label}
          accessibilityHint={notice.hint}
          style={{
            borderRadius: nativeRadii[1],
            backgroundColor: `${status.stuck.bg}1A`,
            paddingHorizontal: nativeSpace[3],
            paddingVertical: 2,
          }}
        >
          <Text style={{ fontSize: 11, color: status.stuck.softFg }}>{notice.label}</Text>
        </View>
      )
    case 'updated':
      return (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[3] }}>
          <IconCheck size={14} color={status.done.bg} />
          <Text style={{ fontSize: 12, fontWeight: '500', color: status.done.softFg }}>
            {notice.label}
          </Text>
        </View>
      )
  }
}

/**
 * Native peer of web's `CliAgentCardHeader`, laid out as the web's narrow one:
 * the CLI, its version and the chevron, then the update and whether the CLI is
 * offered in the chip. A press on the first row opens the card too; a screen
 * reader is given the chevron for it.
 */
export function CliAgentCardHeader({
  cliName,
  open,
  onToggle,
  version,
  versionLoading,
  notice,
  buildAction,
  onBuild,
  enabled,
  locked,
  onToggleEnabled,
  buildNow,
}: CliAgentCardHeaderProps) {
  const { theme } = useNativeTheme()
  const text = CLI_AGENT_CARD_TEXT
  const building = !open && notice?.kind === 'building'
  return (
    <View
      style={{
        gap: nativeSpace[3],
        paddingBottom: nativeSpace[3],
        borderBottomWidth: 1,
        borderBottomColor: theme.border.subtle,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: nativeSpace[3] }}>
        <Pressable
          accessible={false}
          onPress={onToggle}
          style={{
            flex: 1,
            minHeight: 44,
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            alignContent: 'center',
            gap: nativeSpace[3],
          }}
        >
          <IconRobot size={16} color={theme.text.secondary} />
          <Text style={{ fontSize: 14, fontWeight: '600', color: theme.text.primary }}>
            {cliName}
          </Text>
          <CliImageVersionChip version={version} loading={versionLoading} />
        </Pressable>
        <Button
          size="icon"
          variant="secondary"
          onPress={onToggle}
          accessibilityLabel={open ? text.collapse(cliName) : text.expand(cliName)}
          accessibilityState={{ expanded: open }}
          style={{ width: 44, height: 44 }}
        >
          <View style={{ transform: [{ rotate: open ? '0deg' : '-90deg' }] }}>
            <IconChevronDown size={20} color={theme.text.primary} />
          </View>
        </Button>
      </View>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: nativeSpace[3],
        }}
      >
        {!open ? (
          <View
            accessibilityLiveRegion="polite"
            style={notice ? null : { marginRight: -nativeSpace[3] }}
          >
            {notice ? <Notice notice={notice} cliName={cliName} buildNow={buildNow} /> : null}
          </View>
        ) : null}
        {buildAction && !building ? (
          <Button
            size="sm"
            variant={buildAction.tone}
            loading={buildAction.busy}
            disabled={buildAction.busy}
            onPress={onBuild}
            accessibilityLabel={buildAction.label}
            accessibilityHint={buildAction.hint}
            style={{ minHeight: 44 }}
          >
            {buildAction.label}
          </Button>
        ) : null}
        <Button
          size="sm"
          variant={enabled ? 'success' : 'outline'}
          disabled={locked}
          onPress={onToggleEnabled}
          accessibilityLabel={enabled ? text.enabledHint : text.enable}
          style={{ minHeight: 44, marginLeft: 'auto' }}
        >
          {enabled ? text.enabled : text.enable}
        </Button>
      </View>
    </View>
  )
}
