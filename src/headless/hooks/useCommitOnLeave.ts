import { useEffect, useRef } from 'react'

/**
 * Runs the latest `commit` once when the view goes. For a phone's typed
 * fields: a press elsewhere there need not take the field's focus first, so a
 * view closed by it would lose what was typed.
 */
export function useCommitOnLeave(commit: () => void): void {
  const latest = useRef(commit)
  latest.current = commit
  useEffect(() => () => latest.current(), [])
}
