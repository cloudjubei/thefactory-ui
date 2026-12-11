import type { ReactNode } from 'react'
import { Text, View } from 'react-native'
import {
  PROCESS_GROUP_PACKAGE_PUBLISH_COPY,
  type ProcessGroupPackagePublishView,
} from '../../../headless'
import { nativeFontFamilies, nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import ToneBadge from '../chips/ToneBadge'

export type GroupPackagePublishCardProps = {
  view: ProcessGroupPackagePublishView
  /** Its deployment where the person confirms the publish, while there is one to show. */
  deployment?: ReactNode
}

/** Native peer of web's `GroupPackagePublishCard`: the publish between a leg and the legs waiting on it. */
export default function GroupPackagePublishCard({
  view,
  deployment,
}: GroupPackagePublishCardProps) {
  const { theme, status } = useNativeTheme()
  return (
    <View
      style={{
        gap: 6,
        borderRadius: nativeRadii[3],
        borderWidth: 1,
        borderStyle: 'dashed',
        borderColor: view.confirming ? status.on_hold.softBorder : theme.border.default,
        backgroundColor: theme.surface.base,
        padding: nativeSpace[2],
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[2] }}>
        <Text
          style={{
            fontSize: 10,
            fontWeight: '600',
            letterSpacing: 0.6,
            textTransform: 'uppercase',
            color: theme.text.muted,
          }}
        >
          {view.kind}
        </Text>
        <Text
          numberOfLines={1}
          style={{
            flexShrink: 1,
            fontFamily: nativeFontFamilies.mono,
            fontSize: 12,
            fontWeight: '600',
            color: theme.text.primary,
          }}
        >
          {view.title}
        </Text>
        <View style={{ marginLeft: 'auto' }}>
          <ToneBadge tone={view.tone} label={view.label} />
        </View>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: nativeSpace[2] }}>
        <Text style={{ fontSize: 11, color: theme.text.secondary }}>{view.projectId}</Text>
        {view.bump ? (
          <Text
            style={{
              fontSize: 11,
              fontFamily: nativeFontFamilies.mono,
              color: theme.text.secondary,
            }}
          >
            {view.bump}
          </Text>
        ) : null}
        <Text style={{ fontSize: 11, color: theme.text.muted }}>→ {view.waiting}</Text>
      </View>
      {view.confirming ? (
        <Text style={{ fontSize: 11, color: status.on_hold.softFg }}>
          {PROCESS_GROUP_PACKAGE_PUBLISH_COPY.confirmHint}
        </Text>
      ) : null}
      {view.problem ? (
        <View
          style={{
            borderRadius: nativeRadii[2],
            backgroundColor: status.stuck.softBg,
            paddingHorizontal: nativeSpace[2],
            paddingVertical: nativeSpace[1],
          }}
        >
          <Text style={{ fontSize: 11, color: status.stuck.softFg }}>{view.problem}</Text>
        </View>
      ) : null}
      {view.done ? (
        <Text style={{ fontSize: 11, color: theme.text.muted }}>{view.done}</Text>
      ) : null}
      {deployment}
    </View>
  )
}
