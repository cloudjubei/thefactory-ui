import { Linking, Pressable, Text, View } from 'react-native'
import {
  SLACK_THREAD_KNOWLEDGE_TEXT as TEXT,
  type SlackThreadAction,
  type SlackThreadKnowledgeView,
} from '../../../headless'
import { nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import Alert from '../../primitives/Alert'
import { Button } from '../../primitives/Button'
import Field from '../../primitives/Field'
import { Input } from '../../primitives/Input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../primitives/Select'

export type SlackThreadKnowledgeActions = {
  onLinkChange: (link: string) => void
  onProjectChange: (projectId: string) => void
  onSave: (action: SlackThreadAction) => void
  onOpenStory?: (projectId: string, storyId: string) => void
  onSignInAgain: () => void
}

export type SlackThreadKnowledgeProps = SlackThreadKnowledgeActions & {
  view: SlackThreadKnowledgeView
}

/** Native peer of web's `SlackThreadKnowledge`: a thread's link, the project, Add to knowledge or Make a story. */
export function SlackThreadKnowledge({
  view,
  onLinkChange,
  onProjectChange,
  onSave,
  onOpenStory,
  onSignInAgain,
}: SlackThreadKnowledgeProps) {
  const { theme } = useNativeTheme()
  const muted = { fontSize: 13, color: theme.text.secondary }
  const small = { fontSize: 12, color: theme.text.secondary }
  const { saved } = view
  const story = saved?.story
  const permalink = saved?.permalink
  return (
    <View style={{ gap: nativeSpace[3] }}>
      <Text style={muted}>{TEXT.intro}</Text>
      <Field
        label={TEXT.link}
        hint={TEXT.linkHint}
        {...(view.linkProblem ? { error: view.linkProblem } : {})}
      >
        <Input
          value={view.link}
          onChangeText={onLinkChange}
          placeholder={TEXT.linkPlaceholder}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
        />
      </Field>
      {view.noProjects ? (
        <Text style={muted}>{TEXT.noProjects}</Text>
      ) : (
        <Field label={TEXT.project}>
          <Select value={view.projectId ?? ''} onValueChange={onProjectChange}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {view.projects.map((project) => (
                <SelectItem key={project.id} value={project.id}>
                  {project.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      )}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: nativeSpace[2] }}>
        <Button
          size="sm"
          variant="secondary"
          loading={view.saving === 'knowledge'}
          disabled={!view.canSave}
          onPress={() => onSave('knowledge')}
        >
          {TEXT.addToKnowledge}
        </Button>
        <Button
          size="sm"
          variant="secondary"
          loading={view.saving === 'story'}
          disabled={!view.canSave}
          onPress={() => onSave('story')}
        >
          {TEXT.makeStory}
        </Button>
      </View>
      {view.error ? (
        <View style={{ gap: nativeSpace[2] }}>
          <Alert>{view.error}</Alert>
          {view.signInAgain ? (
            <View style={{ flexDirection: 'row' }}>
              <Button size="sm" variant="secondary" onPress={onSignInAgain}>
                {TEXT.signInAgain}
              </Button>
            </View>
          ) : null}
        </View>
      ) : null}
      {saved ? (
        <View
          style={{
            gap: 4,
            borderWidth: 1,
            borderColor: theme.border.subtle,
            borderRadius: nativeRadii[2],
            paddingHorizontal: nativeSpace[3],
            paddingVertical: nativeSpace[2],
          }}
        >
          <Text style={{ fontSize: 13, fontWeight: '500', color: theme.text.primary }}>
            {saved.line}
          </Text>
          <Text style={small}>{saved.document}</Text>
          {permalink ? (
            <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(permalink)}>
              <Text style={{ fontSize: 12, color: theme.accent.primary }}>{TEXT.openInSlack}</Text>
            </Pressable>
          ) : null}
          {story ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              <Text style={small}>{`${TEXT.story}:`}</Text>
              {onOpenStory ? (
                <Pressable
                  accessibilityRole="link"
                  onPress={() => onOpenStory(story.projectId, story.storyId)}
                >
                  <Text style={{ fontSize: 12, color: theme.accent.primary }}>{story.title}</Text>
                </Pressable>
              ) : (
                <Text style={{ fontSize: 12, color: theme.text.primary }}>{story.title}</Text>
              )}
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  )
}
