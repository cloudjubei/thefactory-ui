import { useMemo, useState } from 'react'
import type {
  AcceptanceOutsideLine,
  FeatureFinding,
  ProcessRunFeatureSplit,
  Status,
} from 'thefactory-tools/types'
import { Pressable, Text, View } from 'react-native'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'

import {
  SIGNOFF_SPEC_CRITERIA_CAPTION,
  SIGNOFF_SPEC_CRITERIA_CHIP,
  SIGNOFF_SPEC_DESCRIPTION_LINES,
  SIGNOFF_SPEC_DESCRIPTION_TOGGLE,
  signoffFollowUpsView,
  signoffSpecCriteria,
} from '../../../../headless'
import { nativeFontFamilies, nativeRadii } from '../../../../tokens/native'
import { useNativeTheme } from '../../../hooks/useNativeTheme'
import { IconChecklist, IconChevronDown } from '../../../icons'
import ToneBadge from '../../chips/ToneBadge'
import Markdown from '../../Markdown'
import AcceptanceCriteriaList from '../../stories/AcceptanceCriteriaList'
import DependencyRef from '../../stories/DependencyRef'

export type StorySpecCardProps = {
  projectId: string
  /** The story as a reference, qualified with its project so it resolves in any view. */
  storyRef: string
  title: string
  description: string | undefined
  features: readonly {
    id: string
    title: string
    acceptance?: string
    acceptanceOutside?: readonly AcceptanceOutsideLine[]
  }[]
  /** The follow-ups a review filed onto the story: one line under the criteria, opening to the list. */
  followUps?: readonly {
    id: string
    title: string
    status: Status
    description?: string
    findings?: readonly Pick<FeatureFinding, 'title'>[]
  }[]
  /** What the run moved out of its features into follow-ups, said under each feature. */
  featureSplits?: readonly ProcessRunFeatureSplit[]
  onOpenStory?: () => void
}

const FONT_SIZE = 13
const LINE_HEIGHT = 19.5
const FADE_HEIGHT = 28

/**
 * Native peer of web's `StorySpecCard`: the story's chip and title, a
 * checklist chip that opens each feature's acceptance criteria under its own
 * chip — each one another project owns marked under it — and the
 * description as markdown — clamped at three lines with a fade
 * and a small chevron under it only when its measured height is more. Under
 * it, one line counts the follow-ups a review filed and opens to their list.
 */
export default function StorySpecCard({
  projectId,
  storyRef,
  title,
  description,
  features,
  followUps,
  featureSplits,
  onOpenStory,
}: StorySpecCardProps) {
  const { theme } = useNativeTheme()
  const [expanded, setExpanded] = useState(false)
  const [criteriaOpen, setCriteriaOpen] = useState(false)
  const [followUpsOpen, setFollowUpsOpen] = useState(false)
  const followUpsView = useMemo(
    () => signoffFollowUpsView(storyRef, followUps ?? []),
    [storyRef, followUps],
  )
  const [contentHeight, setContentHeight] = useState(0)
  const groups = useMemo(
    () =>
      signoffSpecCriteria(
        storyRef,
        features.map((f) => ({
          id: f.id,
          title: f.title,
          acceptance: f.acceptance,
          acceptanceOutside: f.acceptanceOutside,
        })),
        featureSplits,
      ),
    [storyRef, features, featureSplits],
  )
  const text = description?.trim()
  const maxHeight = SIGNOFF_SPEC_DESCRIPTION_LINES * LINE_HEIGHT
  const overflows = contentHeight > maxHeight + 1
  const clamped = overflows && !expanded
  const toggleLabel = expanded
    ? SIGNOFF_SPEC_DESCRIPTION_TOGGLE.less
    : SIGNOFF_SPEC_DESCRIPTION_TOGGLE.more

  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
        <DependencyRef dependency={storyRef} projectId={projectId} />
        <Pressable
          accessibilityRole="link"
          disabled={!onOpenStory}
          onPress={onOpenStory}
          style={{ flex: 1, minWidth: 140 }}
        >
          <Text style={{ fontSize: 15, fontWeight: '600', color: theme.text.primary }}>
            {title}
          </Text>
        </Pressable>
        {groups.length > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: criteriaOpen }}
            accessibilityLabel={SIGNOFF_SPEC_CRITERIA_CHIP}
            onPress={() => setCriteriaOpen((v) => !v)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              height: 26,
              paddingHorizontal: 10,
              borderRadius: nativeRadii.round,
              borderWidth: 1,
              borderColor: criteriaOpen ? theme.accent.primary : theme.border.subtle,
              backgroundColor: criteriaOpen ? theme.accent.softBg : theme.surface.raised,
            }}
          >
            <IconChecklist
              size={13}
              color={criteriaOpen ? theme.accent.primary : theme.text.secondary}
            />
            <Text
              style={{
                fontSize: 12,
                color: criteriaOpen ? theme.accent.primary : theme.text.secondary,
              }}
            >
              {SIGNOFF_SPEC_CRITERIA_CHIP}
            </Text>
          </Pressable>
        ) : null}
      </View>

      {text ? (
        <View style={{ maxHeight: expanded ? undefined : maxHeight, overflow: 'hidden' }}>
          <View onLayout={(e) => setContentHeight(e.nativeEvent.layout.height)}>
            <Markdown
              text={text}
              textStyle={{
                fontSize: FONT_SIZE,
                lineHeight: LINE_HEIGHT,
                color: theme.text.secondary,
              }}
            />
          </View>
          {clamped ? (
            <Svg
              pointerEvents="none"
              width="100%"
              height={FADE_HEIGHT}
              style={{ position: 'absolute', left: 0, right: 0, top: maxHeight - FADE_HEIGHT }}
            >
              <Defs>
                <LinearGradient id="specFade" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor={theme.surface.raised} stopOpacity="0" />
                  <Stop offset="1" stopColor={theme.surface.raised} stopOpacity="1" />
                </LinearGradient>
              </Defs>
              <Rect x="0" y="0" width="100%" height={FADE_HEIGHT} fill="url(#specFade)" />
            </Svg>
          ) : null}
        </View>
      ) : null}

      {text && overflows ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded }}
          accessibilityLabel={toggleLabel}
          onPress={() => setExpanded((v) => !v)}
          style={{
            alignSelf: 'center',
            width: 36,
            height: 22,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: nativeRadii.round,
            borderWidth: 1,
            borderColor: theme.border.subtle,
            backgroundColor: theme.surface.raised,
          }}
        >
          <View style={{ transform: [{ rotate: expanded ? '180deg' : '0deg' }] }}>
            <IconChevronDown size={14} color={theme.text.secondary} />
          </View>
        </Pressable>
      ) : null}

      {criteriaOpen
        ? groups.map((group) => (
            <View
              key={group.key}
              style={{
                gap: 6,
                padding: 10,
                borderRadius: nativeRadii[3],
                borderWidth: 1,
                borderColor: theme.border.subtle,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <DependencyRef dependency={group.dependency} projectId={projectId} />
                <Text style={{ fontSize: 12, color: theme.text.secondary }}>
                  {SIGNOFF_SPEC_CRITERIA_CAPTION}
                </Text>
              </View>
              <AcceptanceCriteriaList criteria={group.criteria} outside={group.outside} />
              {group.moved?.map((line) => (
                <Text key={line} style={{ fontSize: 12, color: theme.text.secondary }}>
                  {line}
                </Text>
              ))}
            </View>
          ))
        : null}

      {followUpsView ? (
        <View style={{ gap: 6 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: followUpsOpen }}
            onPress={() => setFollowUpsOpen((v) => !v)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start' }}
          >
            <Text style={{ fontSize: 12.5, fontWeight: '500', color: theme.accent.primary }}>
              {followUpsView.summary}
            </Text>
            <View style={{ transform: [{ rotate: followUpsOpen ? '180deg' : '0deg' }] }}>
              <IconChevronDown size={14} color={theme.accent.primary} />
            </View>
          </Pressable>
          {followUpsOpen
            ? followUpsView.rows.map((row, i) => (
                <View
                  key={row.key}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'flex-start',
                    gap: 10,
                    paddingVertical: 6,
                    borderTopWidth: i === 0 ? 0 : 1,
                    borderTopColor: theme.border.subtle,
                  }}
                >
                  <DependencyRef dependency={row.dependency} projectId={projectId} />
                  <View style={{ flex: 1, minWidth: 0, gap: 4, alignItems: 'flex-start' }}>
                    {row.file ? (
                      <Text
                        style={{
                          fontSize: 12,
                          fontFamily: nativeFontFamilies.mono,
                          color: theme.text.primary,
                        }}
                      >
                        {row.file}
                      </Text>
                    ) : null}
                    {row.finding ? (
                      <Text style={{ fontSize: 12.5, color: theme.text.secondary }}>
                        {row.finding}
                      </Text>
                    ) : null}
                    <ToneBadge tone={row.status.tone} label={row.status.label} />
                  </View>
                </View>
              ))
            : null}
        </View>
      ) : null}
    </View>
  )
}
