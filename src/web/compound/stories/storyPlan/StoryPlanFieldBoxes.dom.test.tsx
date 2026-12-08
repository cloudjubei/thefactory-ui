import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { planGateFieldView } from '../../../../headless'
import StoryPlanFieldBoxes from './StoryPlanFieldBoxes'

afterEach(cleanup)

describe('StoryPlanFieldBoxes', () => {
  it('boxes each field, what it was struck through beside what it is now', () => {
    render(
      <StoryPlanFieldBoxes
        fields={[
          planGateFieldView({
            field: 'acceptance',
            before: 'Old acceptance',
            after: 'Main passes twice.',
          }),
          planGateFieldView({ field: 'context', before: ['src/a.ts'], after: ['src/b.ts'] }),
        ]}
      />,
    )
    expect(screen.getByText('Acceptance')).toBeTruthy()
    expect(screen.getByText('Old acceptance').className).toContain('line-through')
    expect(screen.getByText('Main passes twice.')).toBeTruthy()
    expect(screen.getByText('Context files')).toBeTruthy()
    expect(screen.getByText('src/b.ts')).toBeTruthy()
  })
})
