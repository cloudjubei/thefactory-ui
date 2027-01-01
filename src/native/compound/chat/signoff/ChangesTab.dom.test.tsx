import type { ReactNode } from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('react-native', () => vi.importActual('react-native-web'))
vi.mock('nativewind', () => ({ useColorScheme: () => ({ colorScheme: 'light' }) }))
vi.mock('../../../icons', () => ({ IconChevron: () => null, IconExternalLink: () => null }))
vi.mock('../../../primitives/Button', () => ({
  Button: ({ children, onPress }: { children: ReactNode; onPress: () => void }) => (
    <button onClick={onPress}>{children}</button>
  ),
}))
vi.mock('../../../primitives/Switch', () => ({ Switch: () => null }))
vi.mock('../../chips/CommitChip', () => ({ default: () => null }))
vi.mock('../../chips/RefChip', () => ({ default: () => null }))
vi.mock('../../git/GitFileChangesPills', () => ({ GitFileChangesPills: () => null }))
vi.mock('../../git/GitFileStatusIcon', () => ({ default: () => null }))
vi.mock('../../git/BinaryDiffView', () => ({ default: () => null }))
vi.mock('../../git/GitFilePath', () => ({
  useGitFilePath: (file: { path: string }) => ({ path: null, label: file.path, details: null }),
}))

import type { ChatDiscardNote } from '../../../../headless/api/generated'
import { withDiscardNotes } from '../../../../headless/utils/discardNotes'
import ChangesTab from './ChangesTab'

afterEach(cleanup)

const PATCH = [
  '--- a/src/total.ts',
  '+++ b/src/total.ts',
  '@@ -1,3 +1,5 @@',
  ' first',
  ' second',
  '+const rate = 1',
  '+const items = 2',
  ' third',
].join('\n')

const left: ChatDiscardNote = {
  id: 'left',
  runId: 'd',
  path: 'src/total.ts',
  kind: 'left',
  at: 3,
  now: ['const rate = 1\n'],
  other: [],
}
const out: ChatDiscardNote = {
  id: 'out',
  runId: 'd',
  path: 'src/total.ts',
  kind: 'out',
  at: 2,
  now: ['second\n'],
  other: ['second = mine\n'],
}

function show(notes: ChatDiscardNote[], error?: string) {
  const onAct = vi.fn()
  const { files, loose } = withDiscardNotes(
    [{ path: 'src/total.ts', status: 'M' as const, patch: PATCH }],
    notes,
  )
  render(
    <ChangesTab
      projectId="p"
      review={undefined}
      files={files}
      loading={false}
      error={undefined}
      onRetry={undefined}
      onOpenGit={undefined}
      discardNotes={{ loose, error, onAct }}
    />,
  )
  return onAct
}

const follows = (a: HTMLElement, b: HTMLElement) =>
  Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)

describe('ChangesTab: what a discard left behind', () => {
  it('marks a line still there, with its button between it and the next line', () => {
    const onAct = show([left])
    expect(screen.getByText('1 discarded line still here')).toBeTruthy()
    const button = screen.getByRole('button', { name: 'Remove' })
    expect(follows(screen.getByText('const rate = 1'), button)).toBe(true)
    expect(follows(button, screen.getByText('const items = 2'))).toBe(true)
    fireEvent.click(button)
    expect(onAct).toHaveBeenCalledWith('left')
  })

  it('shows an edit that went out, with a button to put it back', () => {
    const onAct = show([out])
    expect(screen.getByText('second = mine')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Put back' }))
    expect(onAct).toHaveBeenCalledWith('out')
  })

  it('lists a decided one with its undo, marking nothing in the file', () => {
    const onAct = show([{ ...left, now: [], other: left.now, chosenAt: 1 }])
    expect(screen.queryByText('1 discarded line still here')).toBeNull()
    expect(screen.getByText('Line removed from total.ts')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(onAct).toHaveBeenCalledWith('left')
  })

  it('lists one in a file that has no change left, and says why a choice failed', () => {
    show([{ ...out, path: 'src/gone.ts' }], 'These lines are no longer there.')
    expect(
      screen.getByText('An edit to gone.ts line 2, taken out with the discarded change'),
    ).toBeTruthy()
    expect(screen.getByText('These lines are no longer there.')).toBeTruthy()
  })
})
