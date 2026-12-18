import { useState, type ReactNode } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'

import {
  SIGNOFF_DETAILS_COPY,
  type ProcessDroppedChangeGroup,
  type SignoffDetailsRowKey,
  type SignoffDetailsView,
} from '../../../../headless'
import { nativeFontFamilies } from '../../../../tokens/native'
import { useNativeTheme } from '../../../hooks/useNativeTheme'
import CommitChip from '../../chips/CommitChip'
import SignoffSection from './SignoffSection'

export type SignoffDetailsProps = {
  view: SignoffDetailsView
  /** What each row holds when opened. */
  bodies: Partial<Record<SignoffDetailsRowKey, ReactNode>>
  /** Start opened, with these rows opened too — for a fixed showcase state. */
  startOpen?: readonly SignoffDetailsRowKey[]
}

/**
 * Native peer of web's `SignoffDetails`: the sign-off card's one folded
 * Details section, last in the card, each row folded with its line.
 */
export default function SignoffDetails({ view, bodies, startOpen }: SignoffDetailsProps) {
  return (
    <SignoffSection title={view.title} summary={view.summary} defaultOpen={startOpen !== undefined}>
      <View>
        {view.rows.map((row) => (
          <SignoffSection
            key={row.key}
            title={row.title}
            summary={row.summary}
            defaultOpen={startOpen?.includes(row.key) ?? false}
          >
            {bodies[row.key]}
          </SignoffSection>
        ))}
      </View>
    </SignoffSection>
  )
}

export type DroppedChangeGroupsProps = {
  groups: readonly ProcessDroppedChangeGroup[]
  /** The project a merge commit is in when its group does not say. */
  projectId: string
  /** Start with each group's files shown — for a fixed showcase state. */
  filesOpen?: boolean
}

/** Native peer of web's `DroppedChangeGroups`: each merge accepted dropping changes, once. */
export function DroppedChangeGroups({
  groups,
  projectId,
  filesOpen = false,
}: DroppedChangeGroupsProps) {
  return (
    <View style={{ gap: 12 }}>
      {groups.map((group) => (
        <DroppedChangeGroupView
          key={group.key}
          group={group}
          projectId={projectId}
          filesOpen={filesOpen}
        />
      ))}
    </View>
  )
}

function DroppedChangeGroupView({
  group,
  projectId,
  filesOpen,
}: {
  group: ProcessDroppedChangeGroup
  projectId: string
  filesOpen: boolean
}) {
  const { theme } = useNativeTheme()
  const [open, setOpen] = useState(filesOpen)
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
        <CommitChip projectId={group.projectId ?? projectId} sha={group.mergeSha} />
        <Text style={{ flex: 1, fontSize: 13, color: theme.text.primary }}>{group.summary}</Text>
      </View>
      <Text style={{ fontSize: 12.5, lineHeight: 19, color: theme.text.secondary }}>
        {group.reason}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((v) => !v)}
      >
        <Text style={{ fontSize: 12.5, fontWeight: '500', color: theme.accent.primary }}>
          {SIGNOFF_DETAILS_COPY.showFiles}
        </Text>
      </Pressable>
      {open ? (
        <View style={{ gap: 4 }}>
          {group.files.map((file) => (
            <View key={file.path} style={{ flexDirection: 'row', gap: 12 }}>
              <Text
                numberOfLines={1}
                style={{
                  flex: 1,
                  fontSize: 12,
                  fontFamily: nativeFontFamilies.mono,
                  color: theme.text.primary,
                }}
              >
                {file.path}
              </Text>
              <Text style={{ fontSize: 12, color: theme.text.muted }}>{file.kept}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  )
}

/** Native peer of web's `OutsideScopeFiles`: the changed files outside the features' scope. */
export function OutsideScopeFiles({ files }: { files: readonly string[] }) {
  const { theme } = useNativeTheme()
  return (
    <ScrollView style={{ maxHeight: 256 }} nestedScrollEnabled>
      {files.map((file) => (
        <Text
          key={file}
          numberOfLines={1}
          style={{
            fontSize: 12,
            fontFamily: nativeFontFamilies.mono,
            color: theme.text.primary,
            paddingVertical: 2,
          }}
        >
          {file}
        </Text>
      ))}
    </ScrollView>
  )
}
