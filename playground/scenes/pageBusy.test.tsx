// @vitest-environment jsdom
import { StrictMode, useState } from 'react'
import { act, cleanup, render, screen } from '@testing-library/react'
import { DESIGN_PLAYGROUND_BUSY_ATTRIBUTE } from 'thefactory-tools/constants'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ClearTicks, Click, ClickEach, Drive } from './clickOnce'
import { CliAgentCardsLive } from './cliAgentCardsLive'
import { CLI_AGENT_CARDS_STATES } from './cliAgentCardsFixtures'
import { CLI_PLAN_STATES, cliPlanSteps } from './cliPlanFixtures'
import { CLI_PLAN_SCENES } from './cliPlans'
import { EndsLater } from './cliSignInEndsLater'
import { useCliConfigs } from '../../src/headless/contexts/CliConfigsContext'
import { Acted, Heard, OnFixtures, Picked } from './onFixtures'
import {
  busyInterval,
  busyTimeout,
  busyWhile,
  holdPageBusy,
  PAGE_DRAWN_MS,
  usePageBusy,
} from './pageBusy'

const busy = () => document.documentElement.hasAttribute(DESIGN_PLAYGROUND_BUSY_ATTRIBUTE)
const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  cleanup()
  expect(busy()).toBe(false)
  vi.useRealTimers()
})

describe('holdPageBusy', () => {
  it('marks the page at once and clears it only once the change is drawn', async () => {
    const hold = holdPageBusy()
    expect(busy()).toBe(true)
    hold.done()
    await pass(PAGE_DRAWN_MS - 1)
    expect(busy()).toBe(true)
    await pass(1)
    expect(busy()).toBe(false)
  })

  it('clears a dropped hold at once, also one that was already done', () => {
    holdPageBusy().drop()
    expect(busy()).toBe(false)
    const hold = holdPageBusy()
    hold.done()
    hold.drop()
    expect(busy()).toBe(false)
  })

  it('stays marked until the last of several holds is over, whatever their order', () => {
    const [first, second, third] = [holdPageBusy(), holdPageBusy(), holdPageBusy()]
    second.drop()
    expect(busy()).toBe(true)
    first.drop()
    expect(busy()).toBe(true)
    third.drop()
    expect(busy()).toBe(false)
  })

  it('counts a hold once, however often it is ended', async () => {
    const ended = holdPageBusy()
    const other = holdPageBusy()
    ended.done()
    ended.done()
    await pass(PAGE_DRAWN_MS)
    ended.drop()
    ended.drop()
    expect(busy()).toBe(true)
    other.drop()
  })
})

describe('busyTimeout', () => {
  it('is busy until what it waits to do is done and drawn', async () => {
    const run = vi.fn()
    busyTimeout(run, 900)
    await pass(899)
    expect(run).not.toHaveBeenCalled()
    expect(busy()).toBe(true)
    await pass(1)
    expect(run).toHaveBeenCalledOnce()
    expect(busy()).toBe(true)
    await pass(PAGE_DRAWN_MS)
    expect(busy()).toBe(false)
  })

  it('does nothing and clears the mark when called off', async () => {
    const run = vi.fn()
    busyTimeout(run, 900)()
    expect(busy()).toBe(false)
    await pass(2000)
    expect(run).not.toHaveBeenCalled()
  })
})

describe('busyInterval', () => {
  it('asks again until it is told there is nothing left', async () => {
    const step = vi.fn(() => step.mock.calls.length === 3)
    busyInterval(step, 50)
    await pass(100)
    expect(busy()).toBe(true)
    await pass(50 + PAGE_DRAWN_MS)
    expect(busy()).toBe(false)
    await pass(500)
    expect(step).toHaveBeenCalledTimes(3)
  })

  it('stops asking when called off', async () => {
    const step = vi.fn(() => false)
    const stop = busyInterval(step, 50)
    await pass(50)
    stop()
    expect(busy()).toBe(false)
    await pass(500)
    expect(step).toHaveBeenCalledOnce()
  })
})

describe('busyWhile', () => {
  it('is busy until the work settles, and hands on its answer', async () => {
    const work = busyWhile(new Promise<string>((resolve) => setTimeout(resolve, 300, 'drawn')))
    await pass(299)
    expect(busy()).toBe(true)
    await pass(1 + PAGE_DRAWN_MS)
    expect(busy()).toBe(false)
    await expect(work).resolves.toBe('drawn')
  })

  it('clears the mark when the work fails, and still fails', async () => {
    const work = busyWhile(Promise.reject(new Error('no picture')))
    await expect(work).rejects.toThrow('no picture')
    expect(busy()).toBe(true)
    await pass(PAGE_DRAWN_MS)
    expect(busy()).toBe(false)
  })
})

describe('usePageBusy', () => {
  function Marked({ pending }: { pending: boolean }) {
    usePageBusy(pending)
    return null
  }

  it('is busy from the first render while something is pending, and again when more is', async () => {
    const view = render(<Marked pending />)
    expect(busy()).toBe(true)
    view.rerender(<Marked pending={false} />)
    await pass(PAGE_DRAWN_MS)
    expect(busy()).toBe(false)
    view.rerender(<Marked pending />)
    expect(busy()).toBe(true)
  })

  it('never marks a page with nothing pending', () => {
    render(<Marked pending={false} />)
    expect(busy()).toBe(false)
  })

  it('clears the mark at once when unmounted, also under StrictMode', () => {
    const view = render(
      <StrictMode>
        <Marked pending />
      </StrictMode>,
    )
    expect(busy()).toBe(true)
    view.unmount()
    expect(busy()).toBe(false)
  })
})

/** A dialog a person opens, fills in, ticks off and saves; `Saved` is the last thing it shows. */
function Form() {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [saved, setSaved] = useState('')
  const [mode, setMode] = useState('one')
  const [ticked, setTicked] = useState(true)
  return (
    <div>
      <button onClick={() => setOpen(true)}>Open</button>
      <select aria-label="Mode" value={mode} onChange={(event) => setMode(event.target.value)}>
        <option value="one">One</option>
        <option value="two">Two</option>
      </select>
      <input
        type="checkbox"
        aria-label="Keep"
        checked={ticked}
        onChange={(event) => setTicked(event.target.checked)}
      />
      {open ? (
        <>
          <input aria-label="Name" value={name} onChange={(event) => setName(event.target.value)} />
          <button onClick={() => setSaved(name || 'nothing')}>Save</button>
        </>
      ) : null}
      {saved ? <p>Saved {saved}</p> : null}
      <p>{`${mode} ${ticked ? 'kept' : 'dropped'}`}</p>
    </div>
  )
}

describe('the playground helpers that change a page after it opens', () => {
  it.each([
    [
      'Acted',
      <Acted steps={[{ press: 'Open' }, { fill: 'Name', value: 'Ada' }, { press: 'Save' }]}>
        <Form />
      </Acted>,
      'Saved Ada',
    ],
    [
      'Click',
      <Click label="Open">
        <Form />
      </Click>,
      'Save',
    ],
    [
      'ClickEach',
      <ClickEach labels={['Open', 'Save']}>
        <Form />
      </ClickEach>,
      'Saved nothing',
    ],
    [
      'Drive',
      <Drive steps={[{ press: 'Open' }, { type: 'Name', text: 'Lin' }, { press: 'Save' }]}>
        <Form />
      </Drive>,
      'Saved Lin',
    ],
    [
      'ClearTicks',
      <ClearTicks labels={['Keep']}>
        <Form />
      </ClearTicks>,
      'one dropped',
    ],
  ])('%s is busy until its last step shows', async (_, page, last) => {
    render(<StrictMode>{page}</StrictMode>)
    expect(busy()).toBe(true)
    let waited = 0
    while (!screen.queryByText(last) && waited < 2000) {
      expect(busy()).toBe(true)
      await pass(10)
      waited += 10
    }
    expect(screen.getByText(last)).toBeTruthy()
    expect(busy()).toBe(true)
    await pass(1000)
    expect(busy()).toBe(false)
  })

  it.each([
    ['Acted', <Acted steps={[{ press: 'Not offered' }]}>{null}</Acted>],
    ['Click', <Click label="Not offered">{null}</Click>],
    ['Drive', <Drive steps={[{ focus: 'Not offered' }]}>{null}</Drive>],
    ['Picked', <Picked choices={{ Mode: 'two' }}>{null}</Picked>],
  ])('%s stays busy while its step is not offered, until it leaves', async (_, page) => {
    const view = render(page)
    await pass(3000)
    expect(busy()).toBe(true)
    view.unmount()
    expect(busy()).toBe(false)
  })

  it.each([
    ['Acted', <Acted steps={[]}>{null}</Acted>],
    ['Click', <Click label={undefined}>{null}</Click>],
    ['ClickEach', <ClickEach labels={[]}>{null}</ClickEach>],
    ['ClearTicks', <ClearTicks labels={[]}>{null}</ClearTicks>],
    ['Drive', <Drive steps={[]}>{null}</Drive>],
    ['Picked', <Picked choices={{}}>{null}</Picked>],
  ])('%s with nothing to do never marks the page', (_, page) => {
    render(page)
    expect(busy()).toBe(false)
  })

  it('Picked is busy until each picker shows its choice', async () => {
    render(
      <Picked choices={{ Mode: 'two' }}>
        <Form />
      </Picked>,
    )
    expect(screen.getByText('two kept')).toBeTruthy()
    expect(busy()).toBe(true)
    await pass(PAGE_DRAWN_MS)
    expect(busy()).toBe(false)
  })

  it('Heard is busy until what it wraps shows', async () => {
    render(
      <OnFixtures>
        <Heard events={[]}>
          <p>Told</p>
        </Heard>
      </OnFixtures>,
    )
    expect(screen.queryByText('Told')).toBeNull()
    expect(busy()).toBe(true)
    await pass(0)
    expect(screen.getByText('Told')).toBeTruthy()
    await pass(PAGE_DRAWN_MS)
    expect(busy()).toBe(false)
  })

  it('EndsLater is busy until the sign-in it ends has ended, and not at all when it stays open', async () => {
    const page = (ending: 'open' | 'failed') => (
      <OnFixtures key={ending}>
        <EndsLater ending={ending} request={{ cli: 'antigravity', label: 'Work' }}>
          <p>Sign-in</p>
        </EndsLater>
      </OnFixtures>
    )
    const view = render(page('open'))
    expect(busy()).toBe(false)
    view.rerender(page('failed'))
    await pass(899)
    expect(busy()).toBe(true)
    await pass(1 + PAGE_DRAWN_MS)
    expect(busy()).toBe(false)
  })
})

describe('the CLI settings scenes that change after they open', () => {
  function ClaudeImage() {
    const { cliImageVersions } = useCliConfigs()
    const row = cliImageVersions.find((image) => image.cli === 'claude-code')
    return <p>{row ? `${row.state} ${row.update?.status}` : 'not read'}</p>
  }

  it.each(['updated', 'updated-opened'])('%s is busy until the build it shows ends', async (id) => {
    const { steps: _none, ...state } = CLI_AGENT_CARDS_STATES.find((each) => each.id === id)!
    render(
      <CliAgentCardsLive state={state}>
        <ClaudeImage />
      </CliAgentCardsLive>,
    )
    expect(busy()).toBe(true)
    const seen = new Set<string>()
    for (
      let waited = 0;
      waited < 2000 && !screen.queryByText('up-to-date succeeded');
      waited += 10
    ) {
      expect(busy()).toBe(true)
      seen.add(document.querySelector('p')!.textContent!)
      await pass(10)
    }
    expect([...seen]).toEqual(['not read', 'updating building'])
    expect(screen.getByText('up-to-date succeeded')).toBeTruthy()
    expect(busy()).toBe(true)
    await pass(1000)
    expect(busy()).toBe(false)
  })

  it('opens the card of each CLI with a sign-in once', () => {
    const presses = (id: string) => cliPlanSteps(CLI_PLAN_STATES.find((each) => each.id === id)!)
    expect(presses('since-offer')).toEqual([{ press: 'Expand Claude Code' }])
    expect(presses('provider-nothing-to-pull')).toEqual([
      { press: 'Expand Codex' },
      { press: 'Expand Claude Code' },
    ])
  })

  it('shows the plans in cards it has opened', async () => {
    const scene = CLI_PLAN_SCENES[0]!.states.find(({ id }) => id === 'provider-nothing-to-pull')!
    render(scene.render())
    expect(busy()).toBe(true)
    for (let waited = 0; waited < 3000 && busy(); waited += 100) await pass(100)
    expect(busy()).toBe(false)
    for (const name of ['Codex', 'Claude Code']) {
      expect(screen.queryByRole('button', { name: `Collapse ${name}` }), name).not.toBeNull()
    }
  })
})
