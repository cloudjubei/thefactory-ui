import { useEffect, useMemo, useRef, useState } from 'react'
import { FlatList, Pressable, ScrollView, Text, View } from 'react-native'
import { appNoteLinesOfText } from 'thefactory-tools/utils'
import type { AttachmentPointing } from '../../../../headless/hooks/useAttachmentPointing'
import {
  attachmentLinesTarget,
  attachmentNoteTicks,
} from '../../../../headless/utils/attachmentPointing'
import type { AttachmentWhereInput } from '../../../../headless/utils/attachmentPointingTypes'
import {
  markdownBlocksOf,
  markdownHeadingAt,
  markdownOutlineOf,
} from '../../../../headless/utils/markdownBlocks'
import type { MarkdownBlock } from '../../../../headless/utils/markdownBlocksTypes'
import { PDF_VIEWER_TEXT } from '../../../../headless/utils/pdfDocumentConstants'
import { APP_NOTE_TEXT } from '../../../../headless/utils/appNotesConstants'
import { nativeAlpha, nativeRadii, nativeSpace } from '../../../../tokens/native'
import { useNativeTheme } from '../../../hooks/useNativeTheme'
import {
  ATTACHMENT_LINE_BADGE_WIDTH,
  ATTACHMENT_LINE_HEIGHT,
  ATTACHMENT_LINE_NUMBER_WIDTH,
  ATTACHMENT_TICK_WIDTH,
} from './attachmentViewerConstants'
import type { AttachmentDrawnNote, AttachmentLinesHeld } from './attachmentViewerTypes'
import {
  attachmentLineShown,
  attachmentLinesInView,
  attachmentOutlineNoteCounts,
  attachmentTickLabel,
} from './attachmentViewerUtils'

export interface AttachmentLinesBodyProps {
  pointing: AttachmentPointing
  /** The file's text, as the backend serves it. */
  text: string
  drawn: readonly AttachmentDrawnNote[]
  /** Markdown's Outline strip: shown at first. Code and text have none. */
  sidebarShown: boolean
  onWhere?: (where: AttachmentWhereInput) => void
}

type LineMark = { badge?: string; agent: boolean; noteId: string }

/**
 * A text document line by line: code and text with their line numbers, Markdown by its blocks
 * (headings, paragraphs, table rows, list items) with its Outline strip. A tap picks a line or a
 * block; holding one keeps it as the first line and the next tap takes the lines to there.
 * Capture takes the lines in view. The notes' lines are lit with their badges, and ticks by the
 * scrollbar show where each note is.
 */
export default function AttachmentLinesBody({
  pointing,
  text,
  drawn,
  sidebarShown,
  onWhere,
}: AttachmentLinesBodyProps) {
  const { theme, status } = useNativeTheme()
  const list = useRef<FlatList<unknown> | null>(null)
  const lines = useMemo(() => appNoteLinesOfText(text), [text])
  const markdown = pointing.attachment.preview === 'markdown'
  const blocks = useMemo(() => (markdown ? markdownBlocksOf(text) : []), [markdown, text])
  const outline = useMemo(() => markdownOutlineOf(blocks), [blocks])
  const [held, setHeld] = useState<AttachmentLinesHeld>(null)
  const [view, setView] = useState({ from: 1, to: 1 })
  const [viewHeight, setViewHeight] = useState(0)
  const notes = drawn.map((one) => one.note)
  const onViewable = useRef(({ viewableItems }: { viewableItems: { item: unknown }[] }) => {
    const shown = viewableItems.map((entry) => entry.item as MarkdownBlock)
    const first = shown[0]
    const last = shown.at(-1)
    if (first && last) setView({ from: first.startLine, to: last.endLine })
  })

  const marks = useMemo(() => {
    const byLine = new Map<number, LineMark>()
    for (const { note, badge, agent } of drawn)
      for (const target of note.targets) {
        if (target.kind !== 'lines') continue
        for (let line = target.startLine; line <= target.endLine; line += 1)
          if (!byLine.has(line))
            byLine.set(line, {
              agent,
              noteId: note.id,
              ...(line === target.startLine ? { badge } : {}),
            })
      }
    return byLine
  }, [drawn])

  const draft = pointing.draft?.target.kind === 'lines' ? pointing.draft.target : null
  const choosing = pointing.mode === 'pick' || pointing.mode === 'mark'

  useEffect(() => {
    setHeld(null)
  }, [pointing.mode])

  const wanted = pointing.place.line
  useEffect(() => {
    if (wanted === undefined) return
    const index = markdown
      ? Math.max(
          blocks.findIndex((block) => block.endLine >= wanted),
          0,
        )
      : Math.min(wanted - 1, lines.length - 1)
    list.current?.scrollToIndex({ index, animated: true, viewPosition: 0.2 })
  }, [wanted, markdown, blocks, lines.length])

  useEffect(() => {
    if (markdown) {
      const heading = markdownHeadingAt(blocks, view.from)
      onWhere?.(heading ? { heading } : { lines: { ...view, of: lines.length } })
    } else onWhere?.({ lines: { ...view, of: lines.length } })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view.from, view.to, lines.length, markdown])

  const take = (startLine: number, endLine: number) => {
    if (pointing.mode === 'capture') return
    const first = held?.startLine ?? startLine
    const last = held ? (startLine < first ? startLine : endLine) : endLine
    setHeld(null)
    pointing.startDraft(attachmentLinesTarget(lines, first, last))
  }
  const capture = () => {
    if (pointing.mode === 'capture')
      pointing.startDraft(attachmentLinesTarget(lines, view.from, view.to), 'capture')
  }
  const lit = (start: number, end: number) => {
    for (let line = start; line <= end; line += 1) {
      if (draft && line >= draft.startLine && line <= draft.endLine) return 'draft'
      if (held && line === held.startLine) return 'held'
    }
    for (let line = start; line <= end; line += 1) {
      const mark = marks.get(line)
      if (mark) return mark
    }
    return null
  }
  const tint = (shade: ReturnType<typeof lit>) =>
    shade === 'draft' || shade === 'held'
      ? nativeAlpha(theme.accent.primary, 0.2)
      : shade
        ? nativeAlpha(shade.agent ? status.running.bg : theme.accent.primary, 0.12)
        : 'transparent'
  const badgeOf = (start: number, end: number) => {
    for (let line = start; line <= end; line += 1) {
      const mark = marks.get(line)
      if (mark?.badge) return mark
    }
    return null
  }
  const badge = (mark: LineMark | null) =>
    mark?.badge ? (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          mark.agent
            ? APP_NOTE_TEXT.agentNote(Number(mark.badge))
            : APP_NOTE_TEXT.noteFor(Number(mark.badge))
        }
        onPress={() =>
          pointing.onLinkNote(pointing.linkedNoteId === mark.noteId ? null : mark.noteId)
        }
        style={{
          minWidth: 20,
          height: 20,
          borderRadius: 10,
          paddingHorizontal: 4,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: mark.agent ? status.running.bg : theme.accent.primary,
          borderWidth: pointing.flashNoteId === mark.noteId ? 2 : 0,
          borderColor: '#ffffff',
        }}
      >
        <Text style={{ fontSize: 11, fontWeight: '600', color: '#ffffff' }}>{mark.badge}</Text>
      </Pressable>
    ) : null

  const press = (start: number, end: number) => ({
    disabled: !choosing && pointing.mode !== 'capture',
    onPress: () => (pointing.mode === 'capture' ? capture() : take(start, end)),
    onLongPress: choosing ? () => setHeld({ startLine: start }) : undefined,
  })

  const blockRow = (block: MarkdownBlock) => {
    const shade = lit(block.startLine, block.endLine)
    const textStyle =
      block.kind === 'heading'
        ? { fontSize: Math.max(22 - (block.level ?? 1) * 2, 15), fontWeight: '700' as const }
        : block.kind === 'code'
          ? { fontSize: 13, fontFamily: 'monospace' }
          : block.kind === 'quote'
            ? { fontSize: 14, fontStyle: 'italic' as const }
            : { fontSize: 14 }
    return (
      <Pressable
        accessibilityLabel={block.text}
        {...press(block.startLine, block.endLine)}
        style={{
          flexDirection: 'row',
          alignItems: 'flex-start',
          gap: nativeSpace[3],
          paddingHorizontal: nativeSpace[4],
          paddingVertical: block.kind === 'heading' ? 8 : 4,
          borderRadius: nativeRadii[1],
          backgroundColor: tint(shade),
        }}
      >
        {block.kind === 'rule' ? (
          <View
            style={{ flex: 1, height: 1, marginVertical: 8, backgroundColor: theme.border.default }}
          />
        ) : block.kind === 'tableRow' ? (
          <View style={{ flex: 1, flexDirection: 'row', gap: nativeSpace[3] }}>
            {block.text
              .split('|')
              .map((cell) => cell.trim())
              .filter(Boolean)
              .map((cell, index) => (
                <Text key={index} style={{ flex: 1, fontSize: 13, color: theme.text.primary }}>
                  {cell}
                </Text>
              ))}
          </View>
        ) : (
          <Text style={{ flex: 1, color: theme.text.primary, ...textStyle }}>
            {block.kind === 'listItem' ? `•  ${block.text}` : block.text}
          </Text>
        )}
        {badge(badgeOf(block.startLine, block.endLine))}
      </Pressable>
    )
  }

  const lineRow = (line: string, index: number) => {
    const number = index + 1
    const shade = lit(number, number)
    return (
      <Pressable
        accessibilityLabel={`${number}| ${line}`}
        {...press(number, number)}
        style={{
          height: ATTACHMENT_LINE_HEIGHT,
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: tint(shade),
        }}
      >
        <View style={{ width: ATTACHMENT_LINE_BADGE_WIDTH, alignItems: 'center' }}>
          {badge(badgeOf(number, number))}
        </View>
        <Text
          style={{
            width: ATTACHMENT_LINE_NUMBER_WIDTH,
            paddingRight: 8,
            textAlign: 'right',
            fontSize: 12,
            fontFamily: 'monospace',
            color: theme.text.muted,
          }}
        >
          {number}
        </Text>
        <Text
          numberOfLines={1}
          style={{ fontSize: 13, fontFamily: 'monospace', color: theme.text.primary }}
        >
          {attachmentLineShown(line)}
        </Text>
      </Pressable>
    )
  }

  const ticks = attachmentNoteTicks(notes, { lineCount: lines.length })
  const tickLabel = (noteId: string) => attachmentTickLabel(drawn, noteId)
  const counts = attachmentOutlineNoteCounts(outline, notes)

  return (
    <View style={{ flex: 1, backgroundColor: theme.surface.base }}>
      {markdown && sidebarShown && counts.length ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ flexGrow: 0, borderBottomWidth: 1, borderBottomColor: theme.border.subtle }}
          contentContainerStyle={{
            gap: nativeSpace[2],
            paddingHorizontal: nativeSpace[4],
            paddingVertical: nativeSpace[3],
            backgroundColor: theme.surface.raised,
          }}
        >
          {counts.map((entry) => (
            <Pressable
              key={`${entry.line}-${entry.text}`}
              accessibilityRole="button"
              accessibilityLabel={
                entry.notes
                  ? `${entry.text} · ${PDF_VIEWER_TEXT.noteCount(entry.notes)}`
                  : entry.text
              }
              onPress={() => pointing.setPlace({ ...pointing.place, line: entry.line })}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                paddingHorizontal: 10,
                height: 30,
                borderRadius: nativeRadii.round,
                borderWidth: 1,
                borderColor: theme.border.default,
                backgroundColor: theme.surface.base,
              }}
            >
              <Text
                numberOfLines={1}
                style={{
                  maxWidth: 180,
                  fontSize: 12,
                  fontWeight: entry.level === 1 ? '600' : '400',
                  color: theme.text.primary,
                }}
              >
                {entry.text}
              </Text>
              {entry.notes ? (
                <Text style={{ fontSize: 11, color: theme.accent.primary }}>{entry.notes}</Text>
              ) : null}
            </Pressable>
          ))}
        </ScrollView>
      ) : null}
      <View
        style={{ flex: 1 }}
        onLayout={(event) => setViewHeight(event.nativeEvent.layout.height)}
      >
        {markdown ? (
          <FlatList
            ref={(ref) => {
              list.current = ref as FlatList<unknown> | null
            }}
            data={blocks}
            keyExtractor={(block) => `${block.startLine}`}
            renderItem={({ item }) => blockRow(item)}
            contentContainerStyle={{
              paddingVertical: nativeSpace[4],
              paddingRight: ATTACHMENT_TICK_WIDTH,
            }}
            onScrollToIndexFailed={() => {}}
            onViewableItemsChanged={onViewable.current}
          />
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <FlatList
              ref={(ref) => {
                list.current = ref as FlatList<unknown> | null
              }}
              data={lines}
              keyExtractor={(_, index) => String(index)}
              renderItem={({ item, index }) => lineRow(item, index)}
              getItemLayout={(_, index) => ({
                length: ATTACHMENT_LINE_HEIGHT,
                offset: ATTACHMENT_LINE_HEIGHT * index,
                index,
              })}
              contentContainerStyle={{
                paddingVertical: nativeSpace[3],
                paddingRight: nativeSpace[6],
              }}
              onScroll={(event) =>
                setView(
                  attachmentLinesInView(
                    event.nativeEvent.contentOffset.y,
                    viewHeight,
                    ATTACHMENT_LINE_HEIGHT,
                    lines.length,
                  ),
                )
              }
              onLayout={(event) =>
                setView(
                  attachmentLinesInView(
                    0,
                    event.nativeEvent.layout.height,
                    ATTACHMENT_LINE_HEIGHT,
                    lines.length,
                  ),
                )
              }
              scrollEventThrottle={64}
            />
          </ScrollView>
        )}
        <View
          pointerEvents="box-none"
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            right: 0,
            width: ATTACHMENT_TICK_WIDTH,
          }}
        >
          {ticks.map((tick) => (
            <Pressable
              key={tick.noteId}
              accessibilityRole="button"
              accessibilityLabel={tickLabel(tick.noteId)}
              onPress={() => pointing.showNote(tick.noteId)}
              hitSlop={8}
              style={{
                position: 'absolute',
                right: 0,
                top: `${tick.at * 100}%`,
                width: ATTACHMENT_TICK_WIDTH,
                height: 4,
                borderRadius: 2,
                backgroundColor: tick.agent ? status.running.bg : theme.accent.primary,
              }}
            />
          ))}
        </View>
      </View>
    </View>
  )
}
