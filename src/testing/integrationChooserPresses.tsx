import { useState, type ComponentType } from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react'
import type {
  ProcessIntegrationDecision,
  ProcessIntegrationOptions,
  ProcessRun,
} from 'thefactory-tools/types'
import { expect, it } from 'vitest'

import {
  PROCESS_INTEGRATION_FORM_LABELS,
  PROCESS_INTEGRATION_RETRY,
  PROCESS_INTEGRATION_RETRY_HEAD,
  STOP_DRAFT_COPY,
  StopDrafts,
  useStopDraftSent,
} from '../headless'

/** What the way the work comes in is read as, for the chooser of either platform. */
export const CHOOSER_OPTIONS: ProcessIntegrationOptions = {
  title: 'Print the menu',
  commits: ['Print both sides'],
  fastForward: false,
  identities: [
    {
      name: 'Shop',
      email: 'shop@example.com',
      credentialId: 'shop',
      label: 'Shop',
      username: 'shop',
      host: 'github.com',
      isProjectDefault: true,
    },
  ],
  accounts: [
    {
      credentialId: 'shop',
      label: 'Shop',
      username: 'shop',
      host: 'github.com',
      isProjectDefault: true,
    },
  ],
  remoteHost: 'github.com',
  defaults: {
    merge: 'Merge the menu',
    squash: 'The menu',
    pullRequest: { title: 'The menu', body: 'Prints it.' },
  },
}

type ChooserProps = {
  runId: string
  workBranch: { name: string; baseRef: string }
  head: string
  submitLabel: string
  onChoose: (decision: ProcessIntegrationDecision) => void
  onCancel: () => void
}

const SEND = 'Bring it in'
const { squash, pullRequest } = CHOOSER_OPTIONS.defaults
const holds = (value: string) => screen.queryAllByDisplayValue(value).length > 0
const page = () => document.body.textContent ?? ''

/** What a person wrote on how the work comes in outlives a refused answer and a stop that changed: the same on web and native. */
export function integrationChooserPresses(
  Chooser: ComponentType<ChooserProps>,
  Unsent: ComponentType,
): void {
  const open = () => {
    let end = (_: boolean, __?: string) => {}
    let show = (_: string) => {}
    function Card({ onSent }: { onSent: () => Promise<boolean> }) {
      const markSent = useStopDraftSent()
      const [sending, setSending] = useState(false)
      if (sending) return null
      return (
        <Chooser
          runId="r1"
          workBranch={{ name: 'factory/menu', baseRef: 'main' }}
          head={PROCESS_INTEGRATION_RETRY_HEAD}
          submitLabel={SEND}
          onChoose={() => {
            const going = onSent()
            markSent(going)
            setSending(true)
            void going.then(() => setSending(false))
          }}
          onCancel={() => {}}
        />
      )
    }
    function Page() {
      const [stop, setStop] = useState('first')
      show = setStop
      return (
        <StopDrafts stop={stop}>
          <Unsent />
          <Card
            key={stop}
            onSent={() =>
              new Promise((resolve) => {
                end = (ok, next) => {
                  if (next) setStop(next)
                  resolve(ok)
                }
              })
            }
          />
        </StopDrafts>
      )
    }
    render(<Page />)
    return {
      show: (stop: string) => act(() => show(stop)),
      end: (ok: boolean, next?: string) => act(async () => end(ok, next)),
    }
  }
  const press = (name: RegExp | string) =>
    fireEvent.click(screen.getAllByRole('button', { name })[0]!)
  const type = (from: string, value: string) =>
    fireEvent.change(screen.getByDisplayValue(from), { target: { value } })

  it('opens again as it was when the answer is refused', async () => {
    const { end } = open()
    press(/pull request/i)
    type(pullRequest.title, 'Both sides')
    type(pullRequest.body, 'For the shop.')
    press(SEND)
    expect(holds('Both sides')).toBe(false)
    await end(false)
    expect(holds('Both sides')).toBe(true)
    expect(holds('For the shop.')).toBe(true)
    expect(page()).not.toContain(STOP_DRAFT_COPY.refused)
  })

  it('keeps the commit message in view when the answer is refused for an earlier stop', async () => {
    const { end } = open()
    press(/one commit/i)
    type(squash, 'Both sides, for the shop')
    press(SEND)
    await end(false, 'second')
    expect(holds('Both sides, for the shop')).toBe(false)
    expect(page()).toContain(STOP_DRAFT_COPY.refused)
    expect(page()).toContain('Both sides, for the shop')
  })

  it('keeps what was changed when the stop changes under it, and nothing the form came with', () => {
    const { show } = open()
    press(/pull request/i)
    type(pullRequest.title, 'Both sides')
    show('second')
    expect(holds('Both sides')).toBe(false)
    expect(page()).toContain(STOP_DRAFT_COPY.changed)
    expect(page()).toContain('Both sides')
    expect(page()).not.toContain('Prints it.')
  })
}

const FAILED = {
  id: 'r1',
  projectId: 'menu',
  status: 'parked',
  workBranch: { name: 'factory/menu', baseRef: 'main' },
  integration: { status: 'failed', mode: 'squash', error: 'It conflicts.' },
} as unknown as ProcessRun

type ResultProps = {
  run: ProcessRun
  onRetry: () => Promise<boolean>
  onResolve: () => Promise<boolean>
}

/** Bringing the work in again: what was written is gone once it went, and back in view when it was refused. */
export function integrationRetryPresses(
  Result: ComponentType<ResultProps>,
  Unsent: ComponentType,
): void {
  it.each([
    ['says nothing once it went through', true],
    ['gives its words back once it was refused', false],
  ])('%s, after the run moved on', async (_, ok) => {
    let end = (__: boolean) => {}
    const at = (stop: string | undefined) => (
      <StopDrafts stop={stop}>
        <Unsent />
        {stop ? (
          <Result
            run={FAILED}
            onRetry={() => new Promise((resolve) => (end = resolve))}
            onResolve={async () => true}
          />
        ) : null}
      </StopDrafts>
    )
    const press = (name: RegExp | string) =>
      fireEvent.click(screen.getAllByRole('button', { name })[0]!)
    const { rerender } = render(at('first'))
    press(PROCESS_INTEGRATION_RETRY)
    press(/one commit/i)
    fireEvent.change(screen.getByDisplayValue(squash), { target: { value: 'Both sides' } })
    press(PROCESS_INTEGRATION_FORM_LABELS.confirm)
    rerender(at(undefined))
    await act(async () => end(ok))
    expect(page().includes('Both sides')).toBe(!ok)
  })
}
