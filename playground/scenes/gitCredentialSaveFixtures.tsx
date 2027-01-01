import { useEffect, useRef } from 'react'
import { useGitCredentials } from 'thefactory-ui/headless'
import { VIA_CONNECTION, credentialTokenRoutes } from './gitCredentialTokenFixtures'
import { FixtureRefusal, type FixtureRoutes } from './onFixtures'

/** How a board's one save goes: still under way, or refused by the backend. */
export type CredentialSaveCase = 'saving' | 'not-saved'

const noop = () => {}

/** The credentials as listed, with the save answered as the case says. */
export function credentialSaveRoutes(which: CredentialSaveCase): FixtureRoutes {
  return {
    ...credentialTokenRoutes('works'),
    'PATCH /api/v1/git-credentials/{id}':
      which === 'saving'
        ? () => new Promise(noop)
        : () => {
            throw new FixtureRefusal(503, { error: 'Backend unreachable' })
          },
  }
}

/** Renames ShopCredentials to Shop work once the list is in, as the person's Save would. */
export function RenameOnce() {
  const { isLoaded, updateCredentials } = useGitCredentials()
  const done = useRef(false)
  useEffect(() => {
    if (!isLoaded || done.current) return
    done.current = true
    void updateCredentials(VIA_CONNECTION.id, { name: 'Shop work' }).catch(noop)
  }, [isLoaded, updateCredentials])
  return null
}
