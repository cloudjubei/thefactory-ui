import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'

import {
  TRY_IT_FRAME_HEIGHT,
  TRY_IT_TEXT,
  useTryItUrl,
  type TryItPageView,
  type TryItView,
} from '../../../../headless'
import { nativeRadii } from '../../../../tokens/native'
import { useNativeTheme } from '../../../hooks/useNativeTheme'
import { IconMaximize } from '../../../icons'
import { Button } from '../../../primitives/Button'
import FullScreenOverlay from '../../../primitives/FullScreenOverlay'
import { useDesignHost } from '../../design/DesignHostContext'
import { toneText } from './tones'

export type TryItTabProps = {
  projectId: string
  view: TryItView
}

function Stage({ children }: { children: React.ReactNode }) {
  const { theme } = useNativeTheme()
  return (
    <View
      style={{
        height: TRY_IT_FRAME_HEIGHT,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        paddingHorizontal: 16,
        borderRadius: nativeRadii[2],
        borderWidth: 1,
        borderColor: theme.border.default,
        backgroundColor: theme.surface.muted,
      }}
    >
      {children}
    </View>
  )
}

/** One page: what it is, how the host's load went, and the page itself, drawn by the app's web view. */
function TryItPage({ projectId, page }: { projectId: string; page: TryItPageView }) {
  const { theme } = useNativeTheme()
  const { renderPage, topInset, bottomInset } = useDesignHost()
  const { url, loading, retry } = useTryItUrl(renderPage ? projectId : undefined, page.id)
  const [full, setFull] = useState(false)
  const note = (text: string) => (
    <Text style={{ fontSize: 12, textAlign: 'center', color: theme.text.secondary }}>{text}</Text>
  )
  return (
    <View
      accessibilityLabel={page.label}
      style={{
        gap: 8,
        padding: 10,
        borderRadius: nativeRadii[2],
        borderWidth: 1,
        borderColor: theme.border.subtle,
        backgroundColor: theme.surface.raised,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <Text
            numberOfLines={1}
            style={{ fontSize: 13, fontWeight: '600', color: theme.text.primary }}
          >
            {page.label}
          </Text>
          {page.subject ? (
            <Text style={{ fontSize: 12, color: theme.text.secondary }}>{page.subject}</Text>
          ) : null}
          <Text style={{ fontSize: 12, color: toneText(page.tone, theme) }}>{page.checkLine}</Text>
        </View>
        {renderPage ? (
          <Button
            variant="secondary"
            size="icon"
            accessibilityLabel={TRY_IT_TEXT.fullScreen}
            disabled={!url}
            onPress={() => setFull(true)}
          >
            <IconMaximize size={16} color={theme.text.secondary} />
          </Button>
        ) : null}
      </View>
      {!renderPage ? (
        <Stage>{note(TRY_IT_TEXT.noHost)}</Stage>
      ) : url ? (
        <View
          style={{
            height: TRY_IT_FRAME_HEIGHT,
            overflow: 'hidden',
            borderRadius: nativeRadii[2],
            borderWidth: 1,
            borderColor: theme.border.default,
            backgroundColor: '#ffffff',
          }}
        >
          {renderPage(url, { interactive: true })}
        </View>
      ) : (
        <Stage>
          {note(loading ? TRY_IT_TEXT.opening : TRY_IT_TEXT.openFailed)}
          {loading ? null : (
            <Button variant="secondary" size="sm" onPress={retry}>
              {TRY_IT_TEXT.retry}
            </Button>
          )}
        </Stage>
      )}
      {renderPage ? (
        <FullScreenOverlay
          isOpen={full && !!url}
          onClose={() => setFull(false)}
          title={page.label}
          {...(topInset !== undefined ? { topInset } : {})}
          {...(bottomInset !== undefined ? { bottomInset } : {})}
        >
          {url ? (
            <View style={{ flex: 1, minHeight: 0, backgroundColor: '#ffffff' }}>
              {renderPage(url, { interactive: true })}
            </View>
          ) : null}
        </FullScreenOverlay>
      ) : null}
    </View>
  )
}

/**
 * The pages a run built from the project's real pieces, for the person to try
 * at sign-off: one at a time, picked from a list when there are several. The
 * app's own web view draws each; an app with none says so and asks for no link.
 */
export default function TryItTab({ projectId, view }: TryItTabProps) {
  const { theme } = useNativeTheme()
  const [picked, setPicked] = useState<string | undefined>()
  const page = view.pages.find((one) => one.id === picked) ?? view.pages[0]
  if (!page) return null
  return (
    <View style={{ gap: 8 }}>
      <Text style={{ fontSize: 12, color: theme.text.secondary }}>{TRY_IT_TEXT.hint}</Text>
      {view.pages.length > 1 ? (
        <View
          accessibilityLabel={TRY_IT_TEXT.pages}
          style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}
        >
          {view.pages.map((one) => {
            const current = one.id === page.id
            return (
              <Pressable
                key={one.id}
                accessibilityRole="button"
                accessibilityState={{ selected: current }}
                onPress={() => setPicked(one.id)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                  maxWidth: '100%',
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                  borderRadius: nativeRadii[2],
                  borderWidth: 1,
                  borderColor: current ? theme.accent.primary : theme.border.subtle,
                  backgroundColor: current ? theme.surface.raised : 'transparent',
                }}
              >
                <Text
                  numberOfLines={1}
                  style={{
                    flexShrink: 1,
                    fontSize: 12,
                    color: current ? theme.text.primary : theme.text.secondary,
                  }}
                >
                  {one.label}
                </Text>
                <Text style={{ fontSize: 10, color: toneText(one.tone, theme) }}>●</Text>
              </Pressable>
            )
          })}
        </View>
      ) : null}
      <TryItPage key={page.id} projectId={projectId} page={page} />
    </View>
  )
}
