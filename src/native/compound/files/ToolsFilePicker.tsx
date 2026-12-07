import { useState, type ReactNode } from 'react'
import { Pressable, Text, View } from 'react-native'

import {
  PROCESS_LAUNCH_COPY,
  TOOLS_FILE_PICK_COPY,
  toolsFileRefOf,
  toolsRootOfRef,
  type ToolsFileRef,
  type ToolsTreeRoot,
} from '../../../headless'
import { nativeLightStatus, nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconClose, IconWrench } from '../../icons'
import BottomSheet from '../../primitives/BottomSheet'
import { Button } from '../../primitives/Button'
import FileTree from './FileTree'
import FileTypeIcon from './FileTypeIcon'

export type ToolsFilePickerProps = {
  label: string
  /** The file picked, as the process keeps it. */
  value: ToolsFileRef | undefined
  /** Each owner's tools to browse, the project's first. */
  roots: readonly ToolsTreeRoot[]
  onPick: (ref: ToolsFileRef | undefined) => void
  optional?: boolean
  bad?: boolean
  busy?: boolean
  /** Start with the sheet open. */
  defaultOpen?: boolean
  /** Drawn at the end of the label's line, such as a switch of where the value comes from. */
  labelAside?: ReactNode
}

/**
 * A tools file to pick: the field shows the file picked and whose tools it is
 * in, and Choose opens a sheet of the tools, one tree per owner, the
 * project's first.
 */
export default function ToolsFilePicker({
  label,
  value,
  roots,
  onPick,
  optional = false,
  bad = false,
  busy = false,
  defaultOpen = false,
  labelAside,
}: ToolsFilePickerProps) {
  const { theme } = useNativeTheme()
  const [open, setOpen] = useState(defaultOpen)
  const owner = toolsRootOfRef(value, roots)
  return (
    <View style={{ gap: 4 }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: nativeSpace[2],
        }}
      >
        <Text style={{ fontSize: 12.5, fontWeight: '500', color: theme.text.secondary }}>
          {label}
          {optional ? (
            <Text style={{ fontWeight: '400', color: theme.text.muted }}>
              {`  ${PROCESS_LAUNCH_COPY.optional}`}
            </Text>
          ) : null}
        </Text>
        {labelAside}
      </View>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: nativeSpace[2],
          borderWidth: 1,
          borderColor: bad ? nativeLightStatus.stuck.bg : theme.border.default,
          borderRadius: nativeRadii[2],
          backgroundColor: theme.surface.raised,
          paddingHorizontal: 10,
          paddingVertical: 6,
        }}
      >
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          {value ? (
            <>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <FileTypeIcon path={value.path} size={14} />
                <Text numberOfLines={1} style={{ flexShrink: 1, color: theme.text.primary }}>
                  {value.path}
                </Text>
              </View>
              {owner ? (
                <Text numberOfLines={1} style={{ fontSize: 11, color: theme.text.muted }}>
                  {owner.label}
                </Text>
              ) : null}
            </>
          ) : (
            <Text style={{ color: theme.text.muted }}>{TOOLS_FILE_PICK_COPY.none}</Text>
          )}
        </View>
        {value && optional ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={TOOLS_FILE_PICK_COPY.none}
            disabled={busy}
            onPress={() => onPick(undefined)}
            hitSlop={8}
          >
            <IconClose size={14} color={theme.text.secondary} />
          </Pressable>
        ) : null}
        <Button size="sm" variant="secondary" disabled={busy} onPress={() => setOpen(true)}>
          {TOOLS_FILE_PICK_COPY.choose}
        </Button>
      </View>
      <BottomSheet
        isOpen={open}
        onClose={() => setOpen(false)}
        title={TOOLS_FILE_PICK_COPY.sheetTitle}
      >
        {roots.length === 0 ? (
          <Text style={{ padding: nativeSpace[3], color: theme.text.muted }}>
            {TOOLS_FILE_PICK_COPY.noTools}
          </Text>
        ) : (
          roots.map((root) => (
            <View key={root.toolsProjectId}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                  paddingHorizontal: 12,
                  paddingTop: 12,
                  paddingBottom: 4,
                }}
              >
                <IconWrench size={12} />
                <Text
                  style={{
                    fontSize: 10,
                    fontWeight: '600',
                    letterSpacing: 0.8,
                    textTransform: 'uppercase',
                    color: theme.text.muted,
                  }}
                >
                  {root.label}
                </Text>
              </View>
              <FileTree
                files={root.files}
                selectedPath={owner?.toolsProjectId === root.toolsProjectId ? value?.path : null}
                defaultExpandedDepth={2}
                onSelectFile={(path) => {
                  onPick(toolsFileRefOf(root, path))
                  setOpen(false)
                }}
              />
            </View>
          ))
        )}
      </BottomSheet>
    </View>
  )
}
