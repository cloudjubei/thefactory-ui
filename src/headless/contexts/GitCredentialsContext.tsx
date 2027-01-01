import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import {
  createGitCredential,
  deleteGitCredential,
  listGitCredentials,
  updateGitCredential,
  type GetGitCredentialResponse,
  type GitCredentialCreateInput,
  type GitCredentialEditInput,
} from '../api/generated'
import { useApi } from '../api'
import { useAuth } from '../api/AuthContext'
import { GIT_CREDENTIAL_SAVE_COPY, GIT_CREDENTIALS_EVENT } from '../utils/gitCredentialConstants'
import { pendingGitCredential, withGitCredentialEdit } from '../utils/gitCredentialSave'
import {
  clearGitReauthorization,
  useGitReauthorizationIds,
} from '../api/gitCredentialReauthorization'

export type GitCredentialsContextValue = {
  isLoaded: boolean
  loadError: Error | null
  credentials: GetGitCredentialResponse[]
  reauthorizeCredentialIds: readonly string[]
  createCredentials: (input: GitCredentialCreateInput) => Promise<GetGitCredentialResponse>
  updateCredentials: (
    id: string,
    patch: GitCredentialEditInput,
  ) => Promise<GetGitCredentialResponse>
  deleteCredentials: (id: string) => Promise<void>
  refresh: () => Promise<void>
  /** A short line naming the credential whose last save failed and was put back; null when none did. */
  saveError: string | null
  /** Runs the save that failed again, shown at once like the first time. */
  retrySave: () => void
}

const GitCredentialsContext = createContext<GitCredentialsContextValue | null>(null)

export function GitCredentialsProvider({ children }: { children: ReactNode }) {
  const { token } = useAuth()
  const { ws } = useApi()
  const reauthorizeCredentialIds = useGitReauthorizationIds()

  useEffect(() => () => clearGitReauthorization(), [token])
  const [credentials, setCredentials] = useState<GetGitCredentialResponse[]>([])
  const [isLoaded, setIsLoaded] = useState(false)
  const [loadError, setLoadError] = useState<Error | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const listed = useRef<GetGitCredentialResponse[]>([])
  const failedSave = useRef<(() => Promise<unknown>) | null>(null)
  const pendingCount = useRef(0)

  useEffect(() => {
    listed.current = credentials
  }, [credentials])

  const refresh = useCallback(async () => {
    try {
      const { data } = await listGitCredentials({ throwOnError: true })
      setCredentials(data)
      setLoadError(null)
    } catch (err) {
      setLoadError(err instanceof Error ? err : new Error(String(err)))
    } finally {
      setIsLoaded(true)
    }
  }, [])

  useEffect(() => {
    if (!token) return
    void refresh()
  }, [token, refresh])

  // Without this the list is a snapshot taken at login: a credential written by
  // an in-chat capture, a GitHub OAuth flow, or another window stays invisible
  // until a full reload. The event carries identity only, so refetch is the read.
  useEffect(() => ws.on(GIT_CREDENTIALS_EVENT, () => void refresh()), [ws, refresh])

  const failed = useCallback((name: string, again: () => Promise<unknown>) => {
    failedSave.current = again
    setSaveError(GIT_CREDENTIAL_SAVE_COPY.notSaved(name))
  }, [])

  const createCredentials = useCallback(
    async function create(input: GitCredentialCreateInput): Promise<GetGitCredentialResponse> {
      setSaveError(null)
      pendingCount.current += 1
      const pending = pendingGitCredential(
        input,
        `pending-${pendingCount.current}`,
        new Date().toISOString(),
      )
      setCredentials((now) => [...now, pending])
      try {
        const { data } = await createGitCredential({ body: input, throwOnError: true })
        setCredentials((now) => now.map((one) => (one.id === pending.id ? data : one)))
        await refresh()
        return data
      } catch (err) {
        setCredentials((now) => now.filter((one) => one.id !== pending.id))
        failed(input.name, () => create(input))
        throw err
      }
    },
    [refresh, failed],
  )

  const updateCredentials = useCallback(
    async function update(
      id: string,
      patch: GitCredentialEditInput,
    ): Promise<GetGitCredentialResponse> {
      setSaveError(null)
      const before = listed.current.find((one) => one.id === id)
      if (before) {
        const shown = withGitCredentialEdit(before, patch)
        listed.current = listed.current.map((one) => (one.id === id ? shown : one))
        setCredentials((now) => now.map((one) => (one.id === id ? shown : one)))
      }
      try {
        const { data } = await updateGitCredential({
          path: { id },
          body: patch,
          throwOnError: true,
        })
        if (patch.token) clearGitReauthorization(id)
        setCredentials((now) => now.map((one) => (one.id === id ? data : one)))
        await refresh()
        return data
      } catch (err) {
        if (before) {
          listed.current = listed.current.map((one) => (one.id === id ? before : one))
          setCredentials((now) => now.map((one) => (one.id === id ? before : one)))
        }
        failed(before?.name ?? patch.name ?? id, () => update(id, patch))
        throw err
      }
    },
    [refresh, failed],
  )

  const retrySave = useCallback(() => {
    const again = failedSave.current
    failedSave.current = null
    void again?.().catch(() => undefined)
  }, [])

  const deleteCredentials = useCallback(
    async (id: string) => {
      await deleteGitCredential({ path: { id }, throwOnError: true })
      clearGitReauthorization(id)
      await refresh()
    },
    [refresh],
  )

  const value = useMemo<GitCredentialsContextValue>(
    () => ({
      isLoaded,
      loadError,
      credentials,
      reauthorizeCredentialIds,
      createCredentials,
      updateCredentials,
      deleteCredentials,
      refresh,
      saveError,
      retrySave,
    }),
    [
      isLoaded,
      loadError,
      credentials,
      reauthorizeCredentialIds,
      createCredentials,
      updateCredentials,
      deleteCredentials,
      refresh,
      saveError,
      retrySave,
    ],
  )

  return <GitCredentialsContext.Provider value={value}>{children}</GitCredentialsContext.Provider>
}

export function useGitCredentials(): GitCredentialsContextValue {
  const ctx = useContext(GitCredentialsContext)
  if (!ctx) throw new Error('useGitCredentials must be used within GitCredentialsProvider')
  return ctx
}
