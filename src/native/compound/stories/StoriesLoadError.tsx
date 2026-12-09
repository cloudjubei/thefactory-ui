import { Text, View } from 'react-native'
import { STORIES_LOAD_ERROR_COPY } from '../../../headless/utils/storiesLoadConstants'
import { nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { Button } from '../../primitives/Button'

export type StoriesLoadErrorProps = {
  /** Why the stories did not load. */
  error: Error
  /** Reads the stories again. */
  onRetry: () => void
}

/**
 * What a stories list shows in place of its stories when they could not load
 * and it holds none (`storiesLoadFailure`): never an empty "0 of 0" list.
 */
export default function StoriesLoadError({ error, onRetry }: StoriesLoadErrorProps) {
  const { theme } = useNativeTheme()
  return (
    <View
      accessibilityRole="alert"
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: nativeSpace[4],
        paddingHorizontal: nativeSpace[12],
      }}
    >
      <Text style={{ fontSize: 16, fontWeight: '600', color: theme.text.primary }}>
        {STORIES_LOAD_ERROR_COPY.title}
      </Text>
      <Text style={{ fontSize: 14, textAlign: 'center', color: theme.text.secondary }}>
        {error.message}
      </Text>
      <Button variant="secondary" size="sm" onPress={onRetry}>
        {STORIES_LOAD_ERROR_COPY.retry}
      </Button>
    </View>
  )
}
