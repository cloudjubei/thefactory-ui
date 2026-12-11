import { useEffect, useState } from 'react'

/**
 * A viewable address for a chat file (the host's `getPreviewUrl`), once `wanted`; a `blob:` one is
 * let go when the file or the component goes. Null until it is read, or when it cannot be.
 */
export function useFilePreviewUrl(
  path: string,
  wanted: boolean,
  getPreviewUrl: ((path: string) => Promise<string | null>) | undefined,
): string | null {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    if (!wanted || !getPreviewUrl) return
    let live = true
    let loaded: string | null = null
    getPreviewUrl(path)
      .then((next) => {
        if (!next) return
        if (live) {
          loaded = next
          setUrl(next)
        } else if (next.startsWith('blob:')) URL.revokeObjectURL(next)
      })
      .catch(() => {})
    return () => {
      live = false
      if (loaded?.startsWith('blob:')) URL.revokeObjectURL(loaded)
    }
  }, [path, wanted, getPreviewUrl])
  return url
}
