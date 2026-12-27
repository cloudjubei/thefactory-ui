import type { ReactNode } from 'react'
import { Pressable, Text, View } from 'react-native'
import type { StyleProp, ViewStyle } from 'react-native'
import { extFromTypeOrName, formatBytes, formatFileDate } from '../../../headless/utils/path'
import { nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import {
  IconFileBadge,
  IconFileDefault,
  IconFileImage,
  IconFileJson,
  IconFileText,
  IconFileZip,
} from '../../icons/IconFileTypes'

export interface UikitFileMeta {
  name: string
  relativePath?: string
  absolutePath?: string
  type?: string | null
  size?: number | null
  mtime?: number | string | Date | null
}

export interface FileDisplayProps {
  file: UikitFileMeta
  density?: 'normal' | 'compact'
  interactive?: boolean
  leadingVisual?: ReactNode
  trailing?: ReactNode
  showMeta?: boolean
  ariaLabel?: string
  onPress?: (file: UikitFileMeta) => void
  /** Open-on-press fallback when `onPress` isn't provided. */
  onNavigate?: (file: UikitFileMeta) => void
  className?: string
  style?: StyleProp<ViewStyle>
}

const EXT_BADGE: Record<
  string,
  { badgeText: string; fill: string; stroke: string; textColor: string }
> = {
  md: { badgeText: 'MD', fill: '#e8eefc', stroke: '#a7b7f9', textColor: '#3b5bdb' },
  js: { badgeText: 'JS', fill: '#fffbe6', stroke: '#ffe58f', textColor: '#d4b106' },
  ts: { badgeText: 'TS', fill: '#e7f5ff', stroke: '#a5d8ff', textColor: '#1971c2' },
  css: { badgeText: 'CSS', fill: '#f3f0ff', stroke: '#d0bfff', textColor: '#7048e8' },
  pdf: { badgeText: 'PDF', fill: '#fff5f5', stroke: '#ffa8a8', textColor: '#c92a2a' },
}

const EXT_ALIAS: Record<string, string> = { markdown: 'md', cjs: 'js', mjs: 'js', tsx: 'ts' }

function iconFor(file: UikitFileMeta): ReactNode {
  const ext = extFromTypeOrName(file.type ?? undefined, file.name) ?? ''
  const badge = EXT_BADGE[EXT_ALIAS[ext] ?? ext]
  if (badge) return <IconFileBadge {...badge} />
  switch (ext) {
    case 'json':
      return <IconFileJson />
    case 'png':
    case 'jpg':
    case 'jpeg':
    case 'gif':
    case 'svg':
      return <IconFileImage />
    case 'zip':
      return <IconFileZip />
    case 'txt':
    case 'log':
      return <IconFileText />
    default:
      return <IconFileDefault />
  }
}

export default function FileDisplay({
  file,
  density = 'normal',
  interactive = false,
  leadingVisual,
  trailing,
  showMeta = true,
  ariaLabel,
  onPress,
  onNavigate,
  className,
  style,
}: FileDisplayProps) {
  const { theme } = useNativeTheme()
  const sizeLabel = formatBytes(file.size ?? null)
  const dateLabel = formatFileDate(file.mtime ?? null)
  const aria =
    ariaLabel ??
    `${file.name}${sizeLabel ? `, ${sizeLabel}` : ''}${dateLabel ? `, modified ${dateLabel}` : ''}`

  const handlePress = () => {
    if (onPress) onPress(file)
    else if (onNavigate) onNavigate(file)
  }

  if (density === 'compact') {
    return (
      <View
        className={className}
        accessibilityLabel={aria}
        style={[
          {
            alignSelf: 'flex-start',
            paddingHorizontal: nativeSpace[5],
            paddingVertical: 2,
            borderRadius: nativeRadii.round,
            backgroundColor: theme.surface.muted,
            borderWidth: 1,
            borderColor: theme.border.subtle,
          },
          style,
        ]}
      >
        <Text style={{ fontSize: 12, color: theme.text.secondary }}>{file.name}</Text>
      </View>
    )
  }

  const body = (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: nativeSpace[4],
        minWidth: 0,
      }}
    >
      <View style={{ width: 28, alignItems: 'center', justifyContent: 'center' }}>
        {leadingVisual ?? iconFor(file)}
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={1} style={{ fontSize: 14, color: theme.text.primary }}>
          {file.name}
        </Text>
        {showMeta && (sizeLabel || dateLabel) && (
          <Text style={{ fontSize: 11, color: theme.text.muted }}>
            {[sizeLabel, dateLabel].filter(Boolean).join(' • ')}
          </Text>
        )}
      </View>
      {trailing && <View style={{ width: 28, alignItems: 'center' }}>{trailing}</View>}
    </View>
  )

  if (interactive) {
    return (
      <Pressable
        className={className}
        accessibilityRole="button"
        accessibilityLabel={aria}
        onPress={handlePress}
        style={({ pressed }) => [{ opacity: pressed ? 0.7 : 1 }, style]}
      >
        {body}
      </Pressable>
    )
  }

  return (
    <View className={className} accessibilityLabel={aria} style={style}>
      {body}
    </View>
  )
}
