import { Text, View } from 'react-native'
import type { AppNoteGroup } from '../../../headless/utils/appNoteGroupsTypes'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconGlobe, IconMonitor } from '../../icons'
import FileTypeIcon from '../files/FileTypeIcon'

/** The head of a group of notes on one file or page: its icon, its name cut to a line, its count. */
export default function AppNoteGroupHead({ group }: { group: AppNoteGroup }) {
  const { theme } = useNativeTheme()
  return (
    <View
      accessibilityRole="header"
      style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 }}
    >
      {group.file ? (
        <FileTypeIcon path={group.file} size={14} />
      ) : group.icon === 'website' ? (
        <IconGlobe size={14} color={theme.text.secondary} />
      ) : (
        <IconMonitor size={14} color={theme.text.secondary} />
      )}
      <Text
        numberOfLines={1}
        style={{ flexShrink: 1, fontSize: 12, fontWeight: '600', color: theme.text.primary }}
      >
        {group.name}
      </Text>
      <Text style={{ fontSize: 12, color: theme.text.muted }}>{`· ${group.count}`}</Text>
    </View>
  )
}
