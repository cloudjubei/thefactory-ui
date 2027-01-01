import type { ReactNode } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { IconFolder } from '../icons'
import { nativeRadii, nativeSpace } from '../../tokens/native'
import { useNativeTheme } from '../hooks/useNativeTheme'
import { GROUP_REFERENCE_ONLY_COPY } from '../../headless'
import ToneBadge from './chips/ToneBadge'

export interface GroupHomeProjectCard {
  id: string
  title: string
  description?: string
  iconKey?: string
  /** Agents read it but never change it in this group: a Reference only chip by its title. */
  referenceOnly?: boolean
}

export interface GroupHomeProps {
  title: string
  /** Optional subtype tag rendered above the title (e.g. `MAIN`/`SCOPE`). */
  typeTag?: string
  /** Optional one-line subtitle (defaults to `<N> projects`). */
  subtitle?: string
  projects: ReadonlyArray<GroupHomeProjectCard>
  onSelectProject: (project: GroupHomeProjectCard) => void
  /** Content beneath the project list: the group's dependency map. */
  footer?: ReactNode
  emptyLabel?: string
  missingLabel?: string
  /** When true, render the "no group" message instead of the list. */
  isMissing?: boolean
  /** Optional renderer for the project icon. Falls back to a generic glyph. */
  renderProjectIcon?: (iconKey: string) => ReactNode
  className?: string
}

/** A project group's home. Native peer of web's `GroupHome`. */
export default function GroupHome({
  title,
  typeTag,
  subtitle,
  projects,
  onSelectProject,
  footer,
  emptyLabel = 'This group has no projects yet.',
  missingLabel = 'Group not found.',
  isMissing = false,
  renderProjectIcon,
  className,
}: GroupHomeProps) {
  const { theme } = useNativeTheme()
  if (isMissing) {
    return (
      <View
        className={className}
        style={{
          flex: 1,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          padding: nativeSpace[8],
          gap: nativeSpace[3],
        }}
      >
        <Text style={{ fontSize: 24 }}>⚠</Text>
        <Text style={{ fontSize: 14, color: theme.text.secondary }}>{missingLabel}</Text>
      </View>
    )
  }

  const subtitleText =
    subtitle ?? `${projects.length} ${projects.length === 1 ? 'project' : 'projects'}`

  return (
    <ScrollView
      className={className}
      contentContainerStyle={{ padding: nativeSpace[8], gap: nativeSpace[6] }}
      style={{ flex: 1, backgroundColor: theme.surface.base }}
    >
      <View>
        {typeTag && (
          <Text
            style={{
              fontSize: 11,
              fontWeight: '600',
              letterSpacing: 0.5,
              textTransform: 'uppercase',
              color: theme.text.muted,
            }}
          >
            {typeTag}
          </Text>
        )}
        <Text
          style={{
            marginTop: 4,
            fontSize: 24,
            fontWeight: '600',
            color: theme.text.primary,
          }}
        >
          {title}
        </Text>
        <Text
          style={{
            marginTop: nativeSpace[2],
            fontSize: 14,
            color: theme.text.secondary,
          }}
        >
          {subtitleText}
        </Text>
      </View>

      {projects.length === 0 ? (
        <Text style={{ fontSize: 13, color: theme.text.muted }}>{emptyLabel}</Text>
      ) : (
        <View style={{ gap: nativeSpace[8] }}>
          {projects.map((p) => (
            <Pressable
              key={p.id}
              accessibilityRole="button"
              accessibilityLabel={p.title}
              onPress={() => onSelectProject(p)}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: nativeSpace[6],
                padding: nativeSpace[8],
                borderRadius: nativeRadii[3],
                borderWidth: 1,
                borderColor: theme.border.subtle,
                backgroundColor: pressed ? theme.surface.muted : theme.surface.raised,
              })}
            >
              <View style={{ width: 28, alignItems: 'center', justifyContent: 'center' }}>
                {renderProjectIcon ? (
                  renderProjectIcon(p.iconKey ?? 'folder')
                ) : (
                  <IconFolder size={20} />
                )}
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text
                    numberOfLines={1}
                    style={{
                      flexShrink: 1,
                      fontSize: 14,
                      fontWeight: '500',
                      color: theme.text.primary,
                    }}
                  >
                    {p.title}
                  </Text>
                  {p.referenceOnly ? (
                    <ToneBadge tone="empty" label={GROUP_REFERENCE_ONLY_COPY.label} />
                  ) : null}
                </View>
                <Text numberOfLines={1} style={{ fontSize: 11, color: theme.text.muted }}>
                  {p.description ?? p.id}
                </Text>
              </View>
            </Pressable>
          ))}
        </View>
      )}

      {footer}
    </ScrollView>
  )
}
