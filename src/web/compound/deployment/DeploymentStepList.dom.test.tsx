import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import type { DeploymentStepRowView } from '../../../headless/utils/deploymentTypes'
import DeploymentStepList from './DeploymentStepList'

const row = (id: string, title: string): DeploymentStepRowView => ({
  id,
  number: 1,
  title,
  tags: [],
  state: 'running',
  stateLabel: 'Running',
  optional: false,
  current: true,
  hasOutput: true,
  attempt: 1,
  lines: [],
  outputs: [],
})

afterEach(cleanup)

describe('DeploymentStepList', () => {
  it('shows on each step whether it is open, when steps open on a press', () => {
    render(
      <DeploymentStepList
        rows={[row('a', 'Archive'), row('b', 'Upload')]}
        onToggle={() => undefined}
        isOpen={(r) => r.id === 'a'}
      />,
    )
    const opened = screen.getByText('Archive').closest('[role="button"]')
    const closed = screen.getByText('Upload').closest('[role="button"]')
    expect(opened?.getAttribute('aria-expanded')).toBe('true')
    expect(closed?.getAttribute('aria-expanded')).toBe('false')
    expect(opened?.querySelector('[data-step-chevron]')).not.toBeNull()
    expect(closed?.querySelector('[data-step-chevron]')).not.toBeNull()
  })

  it('shows no chevron on steps that do not open', () => {
    const { container } = render(<DeploymentStepList rows={[row('a', 'Archive')]} />)
    expect(container.querySelector('[data-step-chevron]')).toBeNull()
  })
})
