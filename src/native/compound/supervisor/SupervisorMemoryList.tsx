import { Pressable, Text, TextInput, View } from 'react-native'
import { SCOPE_MEMORY_KINDS } from 'thefactory-tools/constants'
import type { ScopeMemoryKind, WorkScope } from 'thefactory-tools/types'

import {
  SCOPE_MEMORY_COPY,
  SCOPE_MEMORY_KIND_CHIPS,
  SCOPE_MEMORY_KIND_TONES,
} from '../../../headless/utils/scopeMemoryConstants'
import type {
  ScopeMemoryDraftView,
  ScopeMemoryRowView,
  ScopeMemorySectionView,
  UseScopeMemory,
} from '../../../headless/utils/scopeMemoryTypes'
import { useNativeTheme, type NativeThemeValue } from '../../hooks/useNativeTheme'
import { IconChevronRight, IconClose, IconEdit } from '../../icons'

export type SupervisorMemoryListProps = {
  memory: UseScopeMemory
  onOpenRun?: (runId: string, scope: WorkScope) => void
}

type Tone = { bg: string; fg: string; border: string }

function toneOf({ theme, status }: NativeThemeValue, kind: ScopeMemoryKind): Tone {
  const tone = SCOPE_MEMORY_KIND_TONES[kind]
  const soft = tone === 'accent' ? theme.accent : status[tone]
  return { bg: soft.softBg, fg: soft.softFg, border: soft.softBorder }
}

function Editor({ draft, memory }: { draft: ScopeMemoryDraftView; memory: UseScopeMemory }) {
  const themed = useNativeTheme()
  const { theme } = themed
  return (
    <View
      style={{
        gap: 8,
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: theme.border.subtle,
        backgroundColor: theme.surface.raised,
      }}
    >
      <View accessibilityLabel={SCOPE_MEMORY_COPY.kind} style={{ flexDirection: 'row', gap: 6 }}>
        {SCOPE_MEMORY_KINDS.map((kind) => {
          const on = draft.kind === kind
          const tone = toneOf(themed, kind)
          return (
            <Pressable
              key={kind}
              accessibilityRole="button"
              accessibilityLabel={SCOPE_MEMORY_KIND_CHIPS[kind]}
              accessibilityState={{ selected: on }}
              onPress={() => memory.setDraftKind(kind)}
              hitSlop={4}
              style={{
                borderRadius: 999,
                borderWidth: 1,
                paddingHorizontal: 8,
                paddingVertical: 2,
                borderColor: on ? tone.border : theme.border.default,
                backgroundColor: on ? tone.bg : 'transparent',
              }}
            >
              <Text
                style={{ fontSize: 11, fontWeight: '600', color: on ? tone.fg : theme.text.muted }}
              >
                {SCOPE_MEMORY_KIND_CHIPS[kind]}
              </Text>
            </Pressable>
          )
        })}
      </View>
      <TextInput
        accessibilityLabel={SCOPE_MEMORY_COPY.entry}
        value={draft.text}
        placeholder={SCOPE_MEMORY_COPY.placeholder}
        placeholderTextColor={theme.text.muted}
        onChangeText={memory.setDraftText}
        multiline
        autoFocus
        style={{
          minHeight: 52,
          fontSize: 14,
          lineHeight: 20,
          color: theme.text.primary,
          backgroundColor: theme.surface.base,
          borderWidth: 1,
          borderColor: theme.border.default,
          borderRadius: 6,
          paddingHorizontal: 8,
          paddingVertical: 6,
          textAlignVertical: 'top',
        }}
      />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={draft.saveLabel}
          onPress={memory.save}
          style={{
            borderRadius: 6,
            borderWidth: 2,
            borderColor: theme.accent.primary,
            backgroundColor: theme.surface.raised,
            paddingHorizontal: 12,
            paddingVertical: 5,
          }}
        >
          <Text style={{ fontSize: 13, fontWeight: '500', color: theme.text.primary }}>
            {draft.saveLabel}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={SCOPE_MEMORY_COPY.cancel}
          onPress={memory.cancel}
          style={{ paddingHorizontal: 10, paddingVertical: 6 }}
        >
          <Text style={{ fontSize: 13, fontWeight: '500', color: theme.text.secondary }}>
            {SCOPE_MEMORY_COPY.cancel}
          </Text>
        </Pressable>
        <Text style={{ marginLeft: 'auto', fontSize: 11, color: theme.text.muted }}>
          {draft.counter}
        </Text>
      </View>
    </View>
  )
}

function Row({
  row,
  memory,
  onOpenRun,
}: {
  row: ScopeMemoryRowView
  memory: UseScopeMemory
  onOpenRun: SupervisorMemoryListProps['onOpenRun']
}) {
  const { theme } = useNativeTheme()
  const stop = row.stop
  return (
    <View
      testID={row.fresh ? `memory-fresh-${row.key}` : `memory-row-${row.key}`}
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 2,
        paddingVertical: 8,
        paddingLeft: 12,
        paddingRight: 4,
        borderBottomWidth: 1,
        borderBottomColor: theme.border.subtle,
        backgroundColor: row.fresh ? theme.accent.softBg : 'transparent',
      }}
    >
      <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
        <Text style={{ fontSize: 14, lineHeight: 19, color: theme.text.primary }}>{row.text}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
          <Text style={{ fontSize: 12, color: theme.text.secondary }}>{row.meta}</Text>
          {stop && onOpenRun ? (
            <Pressable
              accessibilityRole="link"
              accessibilityLabel={SCOPE_MEMORY_COPY.openStop}
              onPress={() => onOpenRun(stop.runId, stop.scope)}
              hitSlop={6}
            >
              <Text style={{ fontSize: 12, color: theme.accent.primary }}>
                {SCOPE_MEMORY_COPY.openStop}
              </Text>
            </Pressable>
          ) : null}
        </View>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={SCOPE_MEMORY_COPY.edit}
        onPress={() => memory.startEdit(row.key)}
        hitSlop={4}
        style={{ padding: 7 }}
      >
        <IconEdit size={15} color={theme.text.muted} />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={SCOPE_MEMORY_COPY.remove}
        onPress={() => memory.remove(row.key)}
        hitSlop={4}
        style={{ padding: 7 }}
      >
        <IconClose size={15} color={theme.text.muted} />
      </Pressable>
    </View>
  )
}

function Section({
  section,
  draft,
  full,
  memory,
  onOpenRun,
}: {
  section: ScopeMemorySectionView
  draft: ScopeMemoryDraftView | undefined
  full: boolean
  memory: UseScopeMemory
  onOpenRun: SupervisorMemoryListProps['onOpenRun']
}) {
  const { theme } = useNativeTheme()
  return (
    <View accessibilityLabel={section.title} style={{ gap: 6 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${section.title} ${section.count}`}
        accessibilityState={{ expanded: section.open }}
        onPress={() => memory.toggleSection(section.kind)}
        hitSlop={6}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' }}
      >
        <View style={{ transform: [{ rotate: section.open ? '90deg' : '0deg' }] }}>
          <IconChevronRight size={12} color={theme.text.muted} />
        </View>
        <Text
          style={{
            fontSize: 10,
            fontWeight: '600',
            letterSpacing: 0.6,
            textTransform: 'uppercase',
            color: theme.text.muted,
          }}
        >
          {section.title}
        </Text>
        <View
          testID={`memory-count-${section.kind}`}
          style={{
            minWidth: 18,
            height: 18,
            paddingHorizontal: 5,
            borderRadius: 999,
            borderWidth: 1,
            borderColor: theme.border.default,
            backgroundColor: theme.surface.raised,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={{ fontSize: 11, fontWeight: '600', color: theme.text.secondary }}>
            {section.count}
          </Text>
        </View>
      </Pressable>
      {section.open ? (
        <View
          style={{
            borderRadius: 12,
            borderWidth: 1,
            borderColor: theme.border.subtle,
            backgroundColor: theme.surface.raised,
            overflow: 'hidden',
          }}
        >
          {section.rows.map((row) =>
            row.editing && draft ? (
              <Editor key={row.key} draft={draft} memory={memory} />
            ) : (
              <Row key={row.key} row={row} memory={memory} onOpenRun={onOpenRun} />
            ),
          )}
          {section.adding && draft ? <Editor draft={draft} memory={memory} /> : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={SCOPE_MEMORY_COPY.addLabel(section.title)}
            disabled={full}
            onPress={() => memory.startAdd(section.kind)}
            style={{ paddingHorizontal: 12, paddingVertical: 10, opacity: full ? 0.45 : 1 }}
          >
            <Text style={{ fontSize: 13, color: theme.accent.primary }}>
              {SCOPE_MEMORY_COPY.add}
            </Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  )
}

/** Native peer of the web `SupervisorMemoryList`: the drawer's Memory tab. */
export default function SupervisorMemoryList({ memory, onOpenRun }: SupervisorMemoryListProps) {
  const { theme, status } = useNativeTheme()
  const view = memory.view
  return (
    <View style={{ gap: 10 }}>
      <Text style={{ fontSize: 12, lineHeight: 17, color: theme.text.secondary }}>
        {SCOPE_MEMORY_COPY.intro}
      </Text>
      {view?.note ? (
        <View
          accessibilityRole="alert"
          style={{
            borderRadius: 8,
            borderWidth: 1,
            borderColor: theme.border.subtle,
            backgroundColor: theme.surface.raised,
            paddingHorizontal: 10,
            paddingVertical: 8,
          }}
        >
          <Text style={{ fontSize: 12, lineHeight: 17, color: theme.text.secondary }}>
            {view.note}
          </Text>
        </View>
      ) : null}
      {view?.capLine ? (
        <Text style={{ fontSize: 12, lineHeight: 17, color: status.on_hold.softFg }}>
          {view.capLine}
        </Text>
      ) : null}
      {view?.removed ? (
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <Text style={{ fontSize: 12, color: theme.text.secondary }}>
            {SCOPE_MEMORY_COPY.removed}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={SCOPE_MEMORY_COPY.undo}
            onPress={memory.undo}
            hitSlop={8}
          >
            <Text style={{ fontSize: 12, color: theme.accent.primary }}>
              {SCOPE_MEMORY_COPY.undo}
            </Text>
          </Pressable>
        </View>
      ) : null}
      {memory.error ? (
        <Text style={{ fontSize: 12, color: status.stuck.fg }}>{memory.error}</Text>
      ) : null}
      {view?.empty ? (
        <Text style={{ fontSize: 13, lineHeight: 19, color: theme.text.secondary }}>
          {SCOPE_MEMORY_COPY.empty}
        </Text>
      ) : null}
      {view?.sections.map((section) => (
        <Section
          key={section.kind}
          section={section}
          draft={view.draft}
          full={view.cap === 'full'}
          memory={memory}
          onOpenRun={onOpenRun}
        />
      ))}
    </View>
  )
}
