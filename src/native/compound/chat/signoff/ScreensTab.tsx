import { useEffect, useState } from 'react'
import { Image, Pressable, ScrollView, Text, View } from 'react-native'

import { screenPairMeta, screenPairOpenLabel, type ScreenPair } from '../../../../headless'
import { nativeRadii, nativeShadows } from '../../../../tokens/native'
import { useNativeTheme } from '../../../hooks/useNativeTheme'
import SegmentedControl from '../../../primitives/SegmentedControl'
import { Button } from '../../../primitives/Button'
import { IconDownload, IconVideo } from '../../../icons'

export type ScreensTabProps = {
  pairs: readonly ScreenPair[]
  onOpen: (key: string) => void
  /** When the capture happened, as a label — the one fact the footer keeps. */
  capturedLabel: string | undefined
  /** Saves every capture; omitted when the host cannot put a file anywhere. */
  onSaveAll?: () => void
  /** Saves ONE capture — the download that sits on each tile; omitted like {@link onSaveAll}. */
  onSavePair?: (pair: ScreenPair) => void
  /**
   * Ask the evidence store to decode one tile's image bytes — called for every
   * tile as it renders, so this section decodes exactly what it shows (no cap).
   */
  onRequestImage: (id: string, mediaType: string) => void
  /**
   * A capture is still RUNNING, so what is here is partial — see the web peer.
   * Mid-capture a pair whose `after` had not landed was labelled "only on the
   * base", which is a conclusion, and a false one.
   */
  capturing?: boolean
}

type ThumbMode = 'before' | 'after'

const TILE_WIDTH = 110
const TILE_HEIGHT = 196
const FRAME_WIDTH = 96
const FRAME_HEIGHT = 184
const TILE_GAP = 12

function Frame({ src }: { src: string | undefined }) {
  const { theme } = useNativeTheme()
  return src ? (
    <Image source={{ uri: src }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
  ) : (
    <View style={{ flex: 1, backgroundColor: theme.surface.muted }} />
  )
}

/**
 * Every captured screen, changed pairs first, as a snapping strip.
 * Each tile is a stacked card: the base peeks out behind the branch.
 * The tile number keeps its walkthrough position even when reordered.
 */
export default function ScreensTab({
  pairs: allPairs,
  onOpen,
  capturedLabel,
  onSaveAll,
  onSavePair,
  onRequestImage,
  capturing = false,
}: ScreensTabProps) {
  const { theme, status } = useNativeTheme()
  const [showEarlier, setShowEarlier] = useState(false)
  const earlier = allPairs.filter((p) => p.earlier)
  const pairs = allPairs.filter((p) => !p.earlier)
  // Decode exactly the tiles this strip shows; `onRequestImage` is idempotent.
  useEffect(() => {
    for (const pair of pairs) {
      if (pair.before) onRequestImage(pair.before.ref.id, pair.before.ref.mediaType)
      if (pair.after) onRequestImage(pair.after.ref.id, pair.after.ref.mediaType)
    }
  }, [pairs, onRequestImage])
  // With nothing captured on the base there is no "before" to switch to, and a
  // segment that changes nothing reads as broken.
  const hasBefore = pairs.some((p) => p.before !== undefined)
  const [mode, setMode] = useState<ThumbMode>('after')

  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
        <Text style={{ fontSize: 12.5, color: theme.text.secondary }}>
          <Text style={{ fontWeight: '600', color: theme.text.primary }}>{pairs.length}</Text>
          {` ${pairs.length === 1 ? 'screen' : 'screens'} ${capturing ? 'so far' : 'captured'}`}
        </Text>
        <View style={{ flex: 1 }} />
        {/* Mode control first, download last — see the web peer. */}
        {hasBefore ? (
          <SegmentedControl
            size="sm"
            ariaLabel="What the thumbnails show"
            value={mode}
            onChange={(v) => setMode(v as ThumbMode)}
            options={[
              { value: 'before', label: 'Before' },
              { value: 'after', label: 'After' },
            ]}
          />
        ) : null}
        {onSaveAll && !capturing ? (
          <Button
            variant="secondary"
            size="icon"
            accessibilityLabel="Save screens"
            onPress={onSaveAll}
          >
            <IconDownload size={16} color={theme.text.primary} />
          </Button>
        ) : null}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={TILE_WIDTH + TILE_GAP}
        decelerationRate="fast"
        style={{ flexGrow: 0 }}
        contentContainerStyle={{
          gap: TILE_GAP,
          paddingHorizontal: 2,
          paddingTop: 6,
          paddingBottom: 10,
        }}
      >
        {pairs.map((pair) => {
          const front =
            mode === 'before' ? (pair.before ?? pair.after) : (pair.after ?? pair.before)
          const hasBack = !!pair.before && !!pair.after && mode === 'after'
          return (
            <View key={pair.key} style={{ width: TILE_WIDTH, gap: 4 }}>
              <Pressable
                accessibilityRole="button"
                disabled={capturing}
                accessibilityLabel={screenPairOpenLabel(pair, { capturing })}
                onPress={() => onOpen(pair.key)}
                style={({ pressed }) => ({
                  width: TILE_WIDTH,
                  height: TILE_HEIGHT,
                  opacity: pressed ? 0.85 : 1,
                })}
              >
                {hasBack ? (
                  <View
                    style={{
                      position: 'absolute',
                      left: -3,
                      top: -3,
                      width: FRAME_WIDTH,
                      height: FRAME_HEIGHT,
                      borderRadius: nativeRadii[2],
                      borderWidth: 1,
                      borderColor: theme.border.subtle,
                      backgroundColor: theme.surface.raised,
                    }}
                  />
                ) : null}
                <View
                  style={{
                    position: 'absolute',
                    left: 6,
                    top: 6,
                    width: FRAME_WIDTH,
                    height: FRAME_HEIGHT,
                    overflow: 'hidden',
                    borderRadius: nativeRadii[2],
                    borderWidth: 1,
                    borderColor: theme.border.default,
                    backgroundColor: theme.surface.muted,
                    ...nativeShadows[1],
                  }}
                >
                  <Frame src={front?.dataUri} />
                  {pair.recording ? (
                    <View
                      accessible={false}
                      accessibilityElementsHidden
                      importantForAccessibility="no-hide-descendants"
                      style={{
                        position: 'absolute',
                        left: 6,
                        bottom: 6,
                        width: 20,
                        height: 20,
                        borderRadius: 10,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: 'rgba(0,0,0,0.7)',
                      }}
                    >
                      <IconVideo size={12} color="#ffffff" />
                    </View>
                  ) : null}
                </View>
                {/* No CONCLUSION while the capture is still running — see the
                    web peer. */}
                {!capturing && (pair.class === 'new' || pair.class === 'removed') ? (
                  <View
                    style={{
                      position: 'absolute',
                      left: 10,
                      top: 10,
                      paddingHorizontal: 4,
                      borderRadius: 3,
                      backgroundColor: pair.class === 'new' ? status.review.bg : status.queued.bg,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 8.5,
                        fontWeight: '700',
                        letterSpacing: 0.5,
                        textTransform: 'uppercase',
                        color: pair.class === 'new' ? status.review.fg : status.queued.fg,
                      }}
                    >
                      {pair.class === 'new' ? 'New' : 'Removed'}
                    </Text>
                  </View>
                ) : null}
              </Pressable>
              {/* Per-screen download, over the frame's top-right. No hover on a
                  phone, so it stays visible. */}
              {onSavePair && !capturing && (pair.before?.dataUri || pair.after?.dataUri) ? (
                <View style={{ position: 'absolute', right: 2, top: 8, zIndex: 20 }}>
                  <Button
                    variant="secondary"
                    size="icon"
                    accessibilityLabel={`Save ${pair.title}`}
                    onPress={() => onSavePair(pair)}
                  >
                    <IconDownload size={14} color={theme.text.primary} />
                  </Button>
                </View>
              ) : null}
              <Text numberOfLines={1} style={{ fontSize: 10.5, color: theme.text.secondary }}>
                <Text style={{ fontVariant: ['tabular-nums'], color: theme.text.muted }}>
                  {String(pair.index).padStart(2, '0')}
                </Text>
                {` · ${pair.title}`}
              </Text>
              <Text style={{ fontSize: 10, color: theme.text.muted }}>
                {screenPairMeta(pair, { capturing })}
              </Text>
            </View>
          )
        })}
      </ScrollView>

      {earlier.length > 0 ? (
        <View>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: showEarlier }}
            onPress={() => setShowEarlier(!showEarlier)}
          >
            <Text style={{ fontSize: 12, color: theme.text.secondary }}>
              {`Earlier attempts · ${earlier.length} screens`}
            </Text>
          </Pressable>
          {showEarlier ? (
            <ScreensTab
              pairs={earlier.map((p) => ({ ...p, earlier: false }))}
              onOpen={onOpen}
              onRequestImage={onRequestImage}
              capturedLabel={undefined}
              onSavePair={onSavePair}
              capturing={capturing}
            />
          ) : null}
        </View>
      ) : null}
      {capturedLabel ? (
        <View style={{ borderTopWidth: 1, borderTopColor: theme.border.subtle, paddingTop: 6 }}>
          <Text
            style={{ fontSize: 11, color: theme.text.muted }}
          >{`captured ${capturedLabel}`}</Text>
        </View>
      ) : null}
    </View>
  )
}
