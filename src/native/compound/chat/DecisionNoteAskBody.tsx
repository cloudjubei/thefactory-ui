import { Pressable, Text, View } from 'react-native'
import { useGroupNotes } from '../../../headless/hooks/useGroupNotes'
import { useChatActions } from '../../../headless/contexts/ChatActionsContext'
import { DECISION_NOTE_ASK } from '../../../headless/utils/decisionNotesConstants'
import type { ToolAskBody } from '../../../headless/utils/toolAskCardTypes'
import { nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import ProjectNoteChip from '../chips/ProjectNoteChip'
import RichText from '../files/RichText'

export type DecisionNoteAskBodyProps = {
  body: Extract<ToolAskBody, { kind: 'decision-note' }>
  /** The notes and files left ticked: what the saved decision replaces. */
  kept: ReadonlySet<string>
  onToggle: (target: string) => void
  disabled: boolean
}

/**
 * A proposed decision on its card: its words, then each note or file it would
 * replace with a tick the person can clear before saving. Native peer of web's
 * `DecisionNoteAskBody`.
 */
export default function DecisionNoteAskBody({
  body,
  kept,
  onToggle,
  disabled,
}: DecisionNoteAskBodyProps) {
  const { theme } = useNativeTheme()
  const chat = useChatActions()
  const { notes } = useGroupNotes(body.groupId ?? chat?.groupId)
  return (
    <View style={{ gap: nativeSpace[2] }}>
      <View
        style={{
          gap: nativeSpace[1],
          borderWidth: 1,
          borderColor: theme.border.subtle,
          borderRadius: nativeRadii[3],
          paddingHorizontal: nativeSpace[3],
          paddingVertical: nativeSpace[3],
        }}
      >
        <RichText text={body.value} typedReferences textColor={theme.text.primary} />
        {body.description ? (
          <Text style={{ fontSize: 12, color: theme.text.secondary }}>{body.description}</Text>
        ) : null}
      </View>
      {body.supersedes.length > 0 ? (
        <>
          <Text style={{ fontSize: 12, fontWeight: '500', color: theme.text.secondary }}>
            {DECISION_NOTE_ASK.replaces}
          </Text>
          <View
            style={{
              borderWidth: 1,
              borderColor: theme.border.subtle,
              borderRadius: nativeRadii[3],
              overflow: 'hidden',
            }}
          >
            {body.supersedes.map((target, index) => {
              const note = notes.find((n) => n.id === target)
              const checked = kept.has(target)
              return (
                <Pressable
                  key={target}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked, disabled }}
                  accessibilityLabel={note?.label ?? target}
                  disabled={disabled}
                  onPress={() => onToggle(target)}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: nativeSpace[2],
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    borderTopWidth: index === 0 ? 0 : 1,
                    borderTopColor: theme.border.subtle,
                  }}
                >
                  <View
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: 4,
                      borderWidth: 1.5,
                      borderColor: checked ? theme.accent.primary : theme.border.strong,
                      backgroundColor: checked ? theme.accent.primary : 'transparent',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {checked ? (
                      <Text style={{ fontSize: 12, color: theme.text.inverted, fontWeight: '700' }}>
                        ✓
                      </Text>
                    ) : null}
                  </View>
                  {note ? (
                    <ProjectNoteChip note={note} />
                  ) : (
                    <View
                      style={{
                        borderWidth: 1,
                        borderColor: theme.border.default,
                        borderRadius: nativeRadii[2],
                        paddingHorizontal: 8,
                        paddingVertical: 2,
                        flexShrink: 1,
                      }}
                    >
                      <Text
                        numberOfLines={1}
                        style={{ fontFamily: 'Courier', fontSize: 12, color: theme.text.primary }}
                      >
                        {target}
                      </Text>
                    </View>
                  )}
                </Pressable>
              )
            })}
          </View>
        </>
      ) : null}
    </View>
  )
}
