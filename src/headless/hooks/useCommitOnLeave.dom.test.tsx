import { cleanup, renderHook } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'

import { useCommitOnLeave } from './useCommitOnLeave'

afterEach(cleanup)

it('saves what was typed last when the view goes, and nothing before', () => {
  const saved: string[] = []
  const view = renderHook(({ text }) => useCommitOnLeave(() => saved.push(text)), {
    initialProps: { text: '2' },
  })
  view.rerender({ text: '27' })
  expect(saved).toEqual([])
  view.unmount()
  expect(saved).toEqual(['27'])
})
