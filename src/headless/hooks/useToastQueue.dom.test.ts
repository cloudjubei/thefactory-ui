import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { useToastQueue } from './useToastQueue'

describe('useToastQueue', () => {
  it('shows what is for the signed-in person only while they are, and anything else always', () => {
    const { result } = renderHook(() => useToastQueue())
    const add = (description: string, signedInOnly?: true) =>
      act(() =>
        result.current.add({
          description,
          durationMs: 0,
          ...(signedInOnly ? { signedInOnly } : {}),
        }),
      )
    const shown = () => result.current.items.map((item) => item.description)
    add('A run missed it', true)
    add('Copied')
    act(() => result.current.setSignedIn(false))
    expect(shown()).toEqual(['Copied'])
    add('Another run missed it', true)
    add('Signed out')
    expect(shown()).toEqual(['Copied', 'Signed out'])
    act(() => result.current.setSignedIn(true))
    add('A run missed it', true)
    expect(shown()).toEqual(['Copied', 'Signed out', 'A run missed it'])
  })
})
