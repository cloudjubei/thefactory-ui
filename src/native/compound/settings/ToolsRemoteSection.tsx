import { useRef } from 'react'
import { Text, View } from 'react-native'

import {
  TOOLS_REMOTE_COPY,
  TOOLS_REMOTE_SECTION_ID,
  useOwnerTools,
  useToolsRemote,
  type ToolsOwner,
  type ToolsRemoteView,
} from '../../../headless'
import { nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconWrench } from '../../icons'
import { Button } from '../../primitives/Button'
import Field from '../../primitives/Field'
import { Input } from '../../primitives/Input'
import { useKeepInView } from '../../hooks/useKeepInView'

export type ToolsRemoteSectionProps = {
  /** "Acme web Tools" / "Acme group tools". */
  label: string
  view: ToolsRemoteView
  onOpen: () => void
  onCancel: () => void
  onUrlChange: (url: string) => void
  onSubmit: () => void
  /** Bring the section into view: what "Remote in Settings" opens on. */
  focus?: boolean
}

/** Native peer of web's `ToolsRemoteSection`: the tools' remote in a project's or a group's Settings. */
export function ToolsRemoteSection({
  label,
  view,
  onOpen,
  onCancel,
  onUrlChange,
  onSubmit,
  focus = false,
}: ToolsRemoteSectionProps) {
  const { theme } = useNativeTheme()
  const ref = useRef<View>(null)
  useKeepInView(ref, focus)
  return (
    <View
      ref={ref}
      collapsable={false}
      nativeID={TOOLS_REMOTE_SECTION_ID}
      style={{ gap: nativeSpace[4] }}
      accessibilityLabel={label}
    >
      <View style={{ gap: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[2] }}>
          <IconWrench size={16} />
          <Text style={{ fontSize: 16, fontWeight: '600', color: theme.text.primary }}>
            {label}
          </Text>
        </View>
        <Text style={{ fontSize: 13, color: theme.text.secondary }}>{TOOLS_REMOTE_COPY.hint}</Text>
      </View>
      {view.kind === 'connected' ? (
        <Field
          label={TOOLS_REMOTE_COPY.url}
          hint={view.pending ? TOOLS_REMOTE_COPY.connecting : TOOLS_REMOTE_COPY.pushed}
        >
          <Input value={view.url} disabled />
        </Field>
      ) : view.kind === 'form' ? (
        <View style={{ gap: nativeSpace[3] }}>
          <Field
            label={TOOLS_REMOTE_COPY.url}
            hint={TOOLS_REMOTE_COPY.urlHint}
            {...(view.error ? { error: view.error } : {})}
          >
            <Input
              value={view.url}
              onChangeText={onUrlChange}
              placeholder={TOOLS_REMOTE_COPY.placeholder}
              invalid={view.error !== undefined}
              autoCapitalize="none"
              autoCorrect={false}
            />
          </Field>
          <Button disabled={!view.url.trim()} onPress={onSubmit}>
            {TOOLS_REMOTE_COPY.submit}
          </Button>
          <Button variant="secondary" onPress={onCancel}>
            {TOOLS_REMOTE_COPY.cancel}
          </Button>
        </View>
      ) : (
        <View style={{ gap: nativeSpace[3] }}>
          <Text style={{ fontSize: 13, color: theme.text.secondary }}>
            {TOOLS_REMOTE_COPY.localOnly}
          </Text>
          <Button variant="secondary" onPress={onOpen}>
            {TOOLS_REMOTE_COPY.connect}
          </Button>
        </View>
      )}
    </View>
  )
}

export type ToolsRemoteSettingsProps = {
  /** The project or group whose Settings this is. */
  owner: ToolsOwner
  /** Open on the section: brought into view through the screen's `ScrollRevealProvider`. */
  focus?: boolean
}

/** The tools' remote section of a project's or a group's Settings; nothing before the tools exist. */
export default function ToolsRemoteSettings({ owner, focus }: ToolsRemoteSettingsProps) {
  const { toolsProject, label } = useOwnerTools(owner)
  const { view, dispatch, submit } = useToolsRemote(owner)
  if (!toolsProject) return null
  return (
    <ToolsRemoteSection
      label={label}
      view={view}
      onOpen={() => dispatch({ type: 'open' })}
      onCancel={() => dispatch({ type: 'cancel' })}
      onUrlChange={(url) => dispatch({ type: 'edit', url })}
      onSubmit={submit}
      {...(focus ? { focus } : {})}
    />
  )
}
