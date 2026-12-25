import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import type { ProcessManagerWaitRowView } from '../../../headless'
import RunManagerWaits from './RunManagerWaits'

const WAIT: ProcessManagerWaitRowView = {
  key: 'run-1:1',
  label: 'demo-api story “Serve the menu”',
  reading: 'is merged in 1b4d576, not running on this server yet: 1. Build it: `npm run build`.',
  unread: false,
  since: 'Waiting 3h',
  why: 'The page needs the route.',
  then: 'Then: tell the agent it’s resolved',
}

afterEach(cleanup)

describe('RunManagerWaits', () => {
  it('draws the commands of a reading as code, without their backticks', () => {
    render(<RunManagerWaits waits={[WAIT]} />)
    expect(screen.getByText('npm run build')).toBeTruthy()
    expect(document.body.textContent).toContain(
      'not running on this server yet: 1. Build it: npm run build.',
    )
    expect(document.body.textContent).not.toContain('`')
  })
})
