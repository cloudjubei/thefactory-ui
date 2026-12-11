import type { ReactNode } from 'react'
import { ApiProvider, AuthProvider } from 'thefactory-ui/headless'

const noop = () => {}

/**
 * The API the scenes' chat videos read from: no backend and no socket, so a video reads only its
 * fixed digest and media (`attachmentSceneVideoChat`). Web and native alike.
 */
export function AttachmentSceneApi({
  client,
  children,
}: {
  client: 'web' | 'mobile'
  children: ReactNode
}) {
  return (
    <AuthProvider storage={{ read: () => null, write: noop }}>
      <ApiProvider apiBaseUrl={null} wsBaseUrl={null} client={client}>
        {children}
      </ApiProvider>
    </AuthProvider>
  )
}
