import { Text, View } from 'react-native'

import { toolsFileChipOwner, useProjectRef, type ToolsFileChipView } from '../../../headless'
import { nativeFontFamilies } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import ProjectChip from './ProjectChip'
import RefChip from './RefChip'

export type ToolsFileChipProps = {
  file: ToolsFileChipView
}

/** Native peer of web's `ToolsFileChip`: the owner's tools chip with the wrench, the path, and the commit once read. */
export default function ToolsFileChip({ file }: ToolsFileChipProps) {
  const { theme } = useNativeTheme()
  const project = useProjectRef(file.toolsProjectId ?? '')
  const owner = toolsFileChipOwner(file, file.toolsProjectId ? project : undefined)
  return (
    <View
      style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1, minWidth: 0 }}
    >
      <ProjectChip label={owner} tools nonActionable />
      <Text
        numberOfLines={1}
        style={{
          flexShrink: 1,
          fontFamily: nativeFontFamilies.mono,
          fontSize: 11.5,
          color: theme.text.secondary,
        }}
      >
        {file.path}
      </Text>
      {file.commit ? <RefChip value={file.commit} kind="commit" /> : null}
    </View>
  )
}
