import { useEffect, useRef, useState } from 'react'

/**
 * Viewable URLs for note screenshots kept as chat attachments, read once each. A picture that
 * cannot be read is left out, and the row shows what was picked instead.
 */
export function useAppNotePictures(
  paths: readonly string[],
  getUrl: ((path: string) => Promise<string | null>) | undefined,
): Record<string, string> {
  const [urls, setUrls] = useState<Record<string, string>>({})
  const asked = useRef(new Set<string>())
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  const key = paths.join('\n')
  useEffect(() => {
    if (!getUrl) return
    for (const path of key ? key.split('\n') : []) {
      if (asked.current.has(path)) continue
      asked.current.add(path)
      getUrl(path)
        .then((url) => {
          if (url && mounted.current) setUrls((current) => ({ ...current, [path]: url }))
        })
        .catch(() => {})
    }
  }, [key, getUrl])
  return urls
}
