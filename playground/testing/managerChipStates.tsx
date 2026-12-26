import type { ReactNode } from 'react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { PROCESS_MANAGER_LIMITS_RAISE_ENDED } from 'thefactory-tools/constants'
import { PROCESS_MANAGER_LIMITS_COPY } from 'thefactory-ui/headless'
import { expect, it } from 'vitest'

import type { ManagerChipCase } from '../scenes/managerChipFixtures'

const callouts = () => screen.queryAllByLabelText(PROCESS_MANAGER_LIMITS_COPY.callout)

/** The header's own callout opened beside the one the state draws open. */
async function openHeaders() {
  const drawn = callouts().length
  fireEvent.click(screen.getAllByText(/^Manager · [^·]+$/)[0]!)
  await waitFor(() => expect(callouts().length).toBeGreaterThan(drawn))
}

/** What the Manager chip's states show in the header's own callout and in the one drawn open. */
export function managerChipStates(draw: (which: ManagerChipCase) => ReactNode): void {
  it.each(['run-ended-refused', 'group-run-ended-refused'] as const)(
    '%s: the callout says why the raise was refused, with no Raise limits',
    async (which) => {
      render(<>{draw(which)}</>)
      await openHeaders()
      expect(screen.getAllByText(PROCESS_MANAGER_LIMITS_RAISE_ENDED)).toHaveLength(2)
      expect(screen.queryByText(PROCESS_MANAGER_LIMITS_COPY.raise)).toBeNull()
    },
  )

  it('variant-run: shows the limits of its top-level run, and offers to raise them', async () => {
    render(<>{draw('variant-run')}</>)
    await openHeaders()
    expect(screen.getAllByText('5 / 5')).toHaveLength(2)
    expect(screen.getAllByText(PROCESS_MANAGER_LIMITS_COPY.raise)).toHaveLength(2)
  })
}
