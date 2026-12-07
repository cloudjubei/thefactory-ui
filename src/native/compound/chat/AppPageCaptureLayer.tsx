import { useEffect, useState } from 'react'
import { Image, StyleSheet, Text, View } from 'react-native'
import { APP_NOTE_MIN_MARK_PX, APP_POINTING_TEXT } from '../../../headless/utils/appNotesConstants'
import type { AppPageCapture } from '../../../headless/utils/appNotesTypes'
import { fitFrame } from '../../../headless/utils/remoteBrowser'
import {
  screenshotCropPercent,
  screenshotDragRect,
  screenshotPreviewUri,
} from '../../../headless/utils/screenshotAnnotation'
import type { ScreenshotPointRect } from '../../../headless/utils/screenshotAnnotationTypes'
import { nativeShadows, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { Button } from '../../primitives/Button'
import NoteForAgentSheet from './NoteForAgentSheet'

export interface AppPageCaptureLayerProps {
  capture: AppPageCapture
}

type Point = { x: number; y: number }

/**
 * Capture over the page beside the chat: the picture frozen over the page, whole and centred; a
 * drag crops it and asks for the note first in a sheet, then Add to message keeps it as a row.
 * Nothing covers the page while the picture is being taken. Native peer of web's
 * `AppPageCaptureLayer`.
 */
export default function AppPageCaptureLayer({ capture }: AppPageCaptureLayerProps) {
  const { theme } = useNativeTheme()
  const [size, setSize] = useState({ width: 0, height: 0 })
  const [drag, setDrag] = useState<{ from: Point; to: Point } | null>(null)
  const [noteOpen, setNoteOpen] = useState(false)
  const held =
    !!capture.image &&
    (capture.phase === 'preview' || capture.phase === 'failed' || capture.phase === 'uploading')

  useEffect(() => {
    if (!held) setNoteOpen(false)
  }, [held])

  const card = {
    backgroundColor: theme.surface.raised,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.accent.softBorder,
    padding: nativeSpace[4],
    gap: nativeSpace[3],
    ...nativeShadows[2],
  } as const

  if (!held) {
    if (!capture.error || capture.phase === 'capturing') return null
    return (
      <View
        style={[StyleSheet.absoluteFill, styles.center, { backgroundColor: theme.surface.muted }]}
      >
        <View style={[card, { maxWidth: 360 }]}>
          <Text accessibilityRole="alert" style={{ fontSize: 14, color: theme.text.primary }}>
            {capture.error}
          </Text>
          <View style={styles.actions}>
            <Button variant="secondary" size="sm" onPress={capture.onCancel}>
              {APP_POINTING_TEXT.cancel}
            </Button>
            <Button size="sm" onPress={capture.onRetry}>
              {APP_POINTING_TEXT.tryAgain}
            </Button>
          </View>
        </View>
      </View>
    )
  }

  const fit = fitFrame(size, capture.image!)
  const dragBox = drag ? screenshotDragRect(drag.from, drag.to) : null
  const crop = capture.crop ? screenshotCropPercent(capture.crop, capture.image!) : null
  const uri = capture.picture ? screenshotPreviewUri(capture.picture) : null
  const at = (event: { nativeEvent: { locationX: number; locationY: number } }): Point => ({
    x: event.nativeEvent.locationX,
    y: event.nativeEvent.locationY,
  })
  const finish = (box: ScreenshotPointRect) => {
    if (box.width < APP_NOTE_MIN_MARK_PX || box.height < APP_NOTE_MIN_MARK_PX) return
    capture.onCrop(box, { width: fit.width, height: fit.height })
    setNoteOpen(true)
  }

  return (
    <View
      style={[StyleSheet.absoluteFill, { backgroundColor: theme.surface.muted }]}
      onLayout={(event) => {
        const { width, height } = event.nativeEvent.layout
        setSize((current) =>
          current.width === width && current.height === height ? current : { width, height },
        )
      }}
    >
      <View
        accessibilityLabel={APP_POINTING_TEXT.capturePicture}
        style={{
          position: 'absolute',
          left: fit.x,
          top: fit.y,
          width: fit.width,
          height: fit.height,
        }}
        onStartShouldSetResponder={() => capture.phase === 'preview'}
        onMoveShouldSetResponder={() => capture.phase === 'preview'}
        onResponderGrant={(event) => {
          const point = at(event)
          setNoteOpen(false)
          setDrag({ from: point, to: point })
        }}
        onResponderMove={(event) => {
          const point = at(event)
          setDrag((current) => (current ? { ...current, to: point } : current))
        }}
        onResponderRelease={(event) => {
          if (!drag) return
          setDrag(null)
          finish(screenshotDragRect(drag.from, at(event)))
        }}
        onResponderTerminate={() => setDrag(null)}
      >
        {uri ? (
          <Image
            source={{ uri }}
            accessibilityLabel={APP_POINTING_TEXT.capturePicture}
            style={styles.fill}
          />
        ) : null}
        {crop && !dragBox ? (
          <View
            testID="capture-crop"
            pointerEvents="none"
            style={{
              position: 'absolute',
              ...crop,
              borderWidth: 2,
              borderRadius: 4,
              borderColor: theme.accent.primary,
            }}
          />
        ) : null}
        {dragBox ? (
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: dragBox.x,
              top: dragBox.y,
              width: dragBox.width,
              height: dragBox.height,
              borderWidth: 2,
              borderStyle: 'dashed',
              borderColor: theme.accent.primary,
            }}
          />
        ) : null}
      </View>
      <View style={[card, styles.chip]}>
        {capture.phase === 'uploading' ? (
          <Text style={{ fontSize: 13, color: theme.text.secondary }}>
            {APP_POINTING_TEXT.adding}
          </Text>
        ) : capture.phase === 'failed' ? (
          <>
            <Text accessibilityRole="alert" style={{ fontSize: 13, color: theme.text.primary }}>
              {capture.error}
            </Text>
            <View style={styles.actions}>
              <Button variant="ghost" size="sm" onPress={capture.onCancel}>
                {APP_POINTING_TEXT.cancel}
              </Button>
              <Button size="sm" onPress={capture.onRetry}>
                {APP_POINTING_TEXT.tryAgain}
              </Button>
            </View>
          </>
        ) : (
          <>
            <Text style={{ fontSize: 13, color: theme.text.secondary }}>
              {APP_POINTING_TEXT.cropHint}
            </Text>
            <View style={styles.actions}>
              <Button variant="ghost" size="sm" onPress={capture.onCancel}>
                {APP_POINTING_TEXT.cancel}
              </Button>
              {capture.crop ? null : (
                <Button variant="secondary" size="sm" onPress={() => setNoteOpen(true)}>
                  {APP_POINTING_TEXT.wholePicture}
                </Button>
              )}
            </View>
          </>
        )}
      </View>
      <NoteForAgentSheet
        isOpen={noteOpen && capture.phase === 'preview'}
        title={capture.title}
        where={capture.where}
        onCancel={() => setNoteOpen(false)}
        onAdd={(comment) => {
          setNoteOpen(false)
          capture.onAdd(comment)
        }}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center', padding: 16 },
  fill: { width: '100%', height: '100%' },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8 },
  chip: { position: 'absolute', left: 8, right: 8, bottom: 8 },
})
