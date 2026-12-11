import { useImperativeHandle } from 'react'
import { cleanup, render } from '@testing-library/react'
import { ATTACHED_HTML_LOCATION_TYPE } from 'thefactory-tools/constants'
import { afterEach, describe, expect, it, vi } from 'vitest'
import AttachedHtmlView from './AttachedHtmlView'
import { fakeAttachmentPointing } from './attachmentTestMocks'

const web = vi.hoisted(() => ({
  inject: vi.fn<(script: string) => void>(),
  message: undefined as undefined | ((event: { nativeEvent: { data: string } }) => void),
  navigate: undefined as undefined | ((navigation: { url: string }) => void),
}))

vi.mock(
  'react-native',
  async () => (await import('./attachmentTestMocks')).attachmentReactNativeMock,
)
vi.mock('../../../hooks/useNativeTheme', async () => {
  const tokens = await import('../../../../tokens/native')
  return {
    useNativeTheme: () => ({ theme: tokens.nativeLightTheme, status: tokens.nativeLightStatus }),
  }
})
vi.mock('react-native-webview', () => ({
  WebView: ({
    ref,
    onMessage,
    onNavigationStateChange,
  }: {
    ref: React.Ref<unknown>
    onMessage: typeof web.message
    onNavigationStateChange: typeof web.navigate
  }) => {
    useImperativeHandle(ref, () => ({ injectJavaScript: web.inject }), [])
    web.message = onMessage
    web.navigate = onNavigationStateChange
    return <div />
  },
}))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

const URL = 'https://files.test/media?file=landing-v2.html&sig=1'
const FILE = '.factory/attachments/7f/0a-landing-v2.html'

describe('native AttachedHtmlView', () => {
  it('reports where the web view really is after every navigation', () => {
    const report = vi.fn()
    render(
      <AttachedHtmlView
        url={URL}
        reloadKey={0}
        pointing={fakeAttachmentPointing(FILE)}
        drawn={[]}
        onFrameEvent={report}
      />,
    )
    web.navigate!({ url: 'https://acme.dev/signup' })
    expect(report).toHaveBeenCalledWith({
      type: 'message',
      data: { type: ATTACHED_HTML_LOCATION_TYPE, payload: { url: 'https://acme.dev/signup' } },
    })
  })

  it('takes only what an attachment frame may send, and drops the rest', () => {
    const report = vi.fn()
    render(
      <AttachedHtmlView
        url={URL}
        reloadKey={0}
        pointing={fakeAttachmentPointing(FILE)}
        drawn={[]}
        onFrameEvent={report}
      />,
    )
    web.message!({
      nativeEvent: { data: JSON.stringify({ type: 'overseer:settings.get', id: '1' }) },
    })
    web.message!({ nativeEvent: { data: 'not json' } })
    expect(report).not.toHaveBeenCalled()
    const location = { type: ATTACHED_HTML_LOCATION_TYPE, payload: { url: `${URL}#top` } }
    web.message!({ nativeEvent: { data: JSON.stringify(location) } })
    expect(report).toHaveBeenCalledWith({ type: 'message', data: location })
  })

  it('in Pick, turns the page’s pick on and makes a pick a note on that element', () => {
    const pointing = fakeAttachmentPointing(FILE, { mode: 'pick' })
    render(
      <AttachedHtmlView
        url={URL}
        reloadKey={0}
        pointing={pointing}
        drawn={[]}
        onFrameEvent={vi.fn()}
      />,
    )
    expect(web.inject.mock.calls.some(([script]) => script.includes('overseer:pick.set'))).toBe(
      true,
    )
    expect(web.inject.mock.calls[0]![0]).toContain('"https://files.test"')
    web.message!({
      nativeEvent: {
        data: JSON.stringify({
          type: 'overseer:pick.selected',
          payload: { selector: 'main > button', outerHtml: '<button>Start</button>' },
        }),
      },
    })
    expect(pointing.startDraft).toHaveBeenCalledWith({
      kind: 'element',
      selector: 'main > button',
      outerHtml: '<button>Start</button>',
    })
  })
})
