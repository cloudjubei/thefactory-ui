import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { APP_POINTING_DEFAULT_OPTIONS } from '../../../headless/utils/appNotesConstants'
import type { AppPointing } from '../../../headless/utils/appNotesTypes'
import { pageCaptureOf } from '../../../headless/utils/testUtils/screenshotAnnotationFakes'
import AppPointingBar from './AppPointingBar'

afterEach(cleanup)

function pointing(overrides: Partial<AppPointing> = {}): AppPointing {
  return {
    source: { kind: 'app', url: '/settings/billing', title: 'Billing' },
    name: 'Acme app',
    mode: 'pick',
    onModeChange: vi.fn(),
    options: APP_POINTING_DEFAULT_OPTIONS,
    onOptionsChange: vi.fn(),
    onClose: vi.fn(),
    ...overrides,
  }
}

describe('AppPointingBar', () => {
  it('offers Record and says why a recording stopped from the page it points at, wide and on a phone', () => {
    const onRecord = vi.fn()
    const website = { kind: 'website' as const, url: 'https://acme.dev/' }
    const recording = pointing({ source: website, name: 'Website', recording: { onRecord } })
    const wide = render(<AppPointingBar pointing={recording} />)
    fireEvent.click(wide.getByTitle('Record this page'))
    expect(onRecord).toHaveBeenCalledOnce()
    wide.unmount()
    const phone = render(<AppPointingBar pointing={recording} compact onShowChat={vi.fn()} />)
    fireEvent.click(phone.getByTitle('Record this page'))
    expect(onRecord).toHaveBeenCalledTimes(2)
    phone.unmount()
    const capped = pointing({
      source: website,
      name: 'Website',
      recording: { notice: 'Stopped at 10:00, the longest a recording runs.' },
    })
    const stopped = render(<AppPointingBar pointing={capped} />)
    expect(stopped.getByText('Stopped at 10:00, the longest a recording runs.')).toBeTruthy()
    expect(stopped.queryByTitle('Record this page')).toBeNull()
  })

  it('puts why a recording stopped on a row of its own under the modes, keeping Record and the hint', () => {
    const capped = pointing({
      source: { kind: 'website', url: 'https://acme.dev/' },
      name: 'Website',
      recording: { onRecord: vi.fn(), notice: 'Stopped at 10:00, the longest a recording runs.' },
    })
    const view = render(<AppPointingBar pointing={capped} />)
    const row = view.getByText('Stopped at 10:00, the longest a recording runs.').closest('div')!
    expect(row.contains(view.getByTitle('Record this page'))).toBe(false)
    expect(row.contains(view.getByRole('radiogroup'))).toBe(false)
    expect(view.getByText('Pick: click anything to add a note')).toBeTruthy()
  })

  it('says what is pointed at, where, and what a press does', () => {
    const bar = pointing()
    const view = render(<AppPointingBar pointing={bar} />)
    expect(view.getByText('Pointing at Acme app')).toBeTruthy()
    expect(view.getByText('/settings/billing')).toBeTruthy()
    expect(view.getByText('Pick: click anything to add a note')).toBeTruthy()
    fireEvent.click(view.getByRole('radio', { name: 'Mark' }))
    expect(bar.onModeChange).toHaveBeenCalledExactlyOnceWith('mark')
  })

  it('shows a website by its whole address', () => {
    const view = render(
      <AppPointingBar
        pointing={pointing({
          source: { kind: 'website', url: 'https://acme.dev/settings/billing' },
          name: 'Website',
          mode: 'browse',
        })}
      />,
    )
    expect(view.getByText('https://acme.dev/settings/billing')).toBeTruthy()
    expect(view.getByText('Browse: use the page as normal')).toBeTruthy()
  })

  it('docks over Overseer itself while reporting an issue, with its own heading, place and actions', () => {
    const bar = pointing({ source: { kind: 'overseer', path: '/home', title: 'Home' } })
    const view = render(
      <AppPointingBar
        pointing={bar}
        heading="Reporting an issue"
        where="Overseer · TheFactory UI · Home"
        modes={['pick', 'mark']}
        placement="top"
        closeLabel="Stop reporting"
        actions={<button type="button">Record</button>}
        trailing={<button type="button">Open in Assistant</button>}
      />,
    )
    expect(view.getByText('Reporting an issue')).toBeTruthy()
    expect(view.getByText('Overseer · TheFactory UI · Home')).toBeTruthy()
    expect(view.getAllByRole('radio').map((radio) => radio.textContent)).toEqual(['Pick', 'Mark'])
    expect(view.getByRole('button', { name: 'Record' })).toBeTruthy()
    expect(view.getByRole('button', { name: 'Open in Assistant' })).toBeTruthy()
    expect(view.getByRole('region').className).toContain('border-b-2')
    fireEvent.click(view.getByLabelText('Stop reporting'))
    expect(bar.onClose).toHaveBeenCalledOnce()
  })

  it('shows a fix-it instead of the hint when one is needed', () => {
    const view = render(
      <AppPointingBar
        pointing={pointing()}
        notice={<span>Overseer may not record the screen.</span>}
      />,
    )
    expect(view.getByText('Overseer may not record the screen.')).toBeTruthy()
    expect(view.queryByText('Pick: click anything to add a note')).toBeNull()
  })

  it('closes with the red Close', () => {
    const bar = pointing()
    const view = render(<AppPointingBar pointing={bar} />)
    const close = view.getByLabelText('Stop pointing and close the page')
    expect(close.textContent).toContain('Close')
    fireEvent.click(close)
    expect(bar.onClose).toHaveBeenCalledOnce()
  })

  it('turns each option on and off from Options', () => {
    const bar = pointing()
    const view = render(<AppPointingBar pointing={bar} />)
    expect(view.queryByRole('switch')).toBeNull()
    const options = view.getByLabelText('Options')
    fireEvent.click(options)
    expect(options.getAttribute('aria-expanded')).toBe('true')
    fireEvent.click(view.getByRole('switch', { name: 'Numbers on the page' }))
    expect(bar.onOptionsChange).toHaveBeenCalledExactlyOnceWith({
      ...APP_POINTING_DEFAULT_OPTIONS,
      numbers: false,
    })
  })

  it('on a phone: modes as a dock under the page, and the chat with its notes', () => {
    const bar = pointing()
    const showChat = vi.fn()
    const view = render(
      <AppPointingBar pointing={bar} compact noteCount={2} onShowChat={showChat} />,
    )
    expect(view.queryByLabelText('Options')).toBeNull()
    fireEvent.click(view.getByRole('button', { name: 'Browse' }))
    expect(bar.onModeChange).toHaveBeenCalledExactlyOnceWith('browse')
    expect(view.getByRole('button', { name: 'Pick' }).getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(view.getByRole('button', { name: 'Chat · 2 notes' }))
    expect(showChat).toHaveBeenCalledOnce()
    fireEvent.click(view.getByLabelText('Stop pointing and close the page'))
    expect(bar.onClose).toHaveBeenCalledOnce()
  })

  it('names the chat plainly when it has no notes yet', () => {
    const view = render(<AppPointingBar pointing={pointing()} compact onShowChat={vi.fn()} />)
    expect(view.getByRole('button', { name: 'Chat' })).toBeTruthy()
  })

  it('while the agent drives: the agent’s bar, what it does, and a neutral Hide, wide and on a phone', () => {
    const bar = pointing({
      agentDrives: true,
      agentWorking: true,
      agentCaption: 'Picking “Start trial” link',
    })
    const wide = render(<AppPointingBar pointing={bar} />)
    expect(wide.queryByLabelText('Stop pointing and close the page')).toBeNull()
    expect(wide.getByText('The agent keeps working')).toBeTruthy()
    expect(wide.getByText('Agent is using this page')).toBeTruthy()
    expect(wide.queryByText('Pointing at Acme app')).toBeNull()
    expect(wide.getByText('Picking “Start trial” link')).toBeTruthy()
    expect(wide.queryByText('Pick: click anything to add a note')).toBeNull()
    const hide = wide.getByRole('button', { name: 'Hide the page; the agent keeps working' })
    expect(hide.textContent).toBe('Hide')
    fireEvent.click(hide)
    expect(bar.onClose).toHaveBeenCalledOnce()
    wide.unmount()
    const phone = render(<AppPointingBar pointing={bar} compact onShowChat={vi.fn()} />)
    expect(phone.queryByLabelText('Stop pointing and close the page')).toBeNull()
    expect(phone.getByText('The agent keeps working')).toBeTruthy()
    expect(phone.getByText('Agent is using this page')).toBeTruthy()
    expect(phone.getByText('Picking “Start trial” link')).toBeTruthy()
    fireEvent.click(phone.getByRole('button', { name: 'Hide the page; the agent keeps working' }))
    expect(bar.onClose).toHaveBeenCalledTimes(2)
  })

  it('offers Capture beside Mark only when the page can be captured', () => {
    const without = render(<AppPointingBar pointing={pointing()} />)
    expect(without.queryByRole('radio', { name: 'Capture' })).toBeNull()
    without.unmount()
    const bar = pointing({ capture: pageCaptureOf() })
    const view = render(<AppPointingBar pointing={bar} />)
    expect(view.getAllByRole('radio').map((radio) => radio.textContent)).toEqual([
      'Browse',
      'Pick',
      'Mark',
      'Capture',
    ])
    fireEvent.click(view.getByRole('radio', { name: 'Capture' }))
    expect(bar.onModeChange).toHaveBeenCalledExactlyOnceWith('capture')
    expect(view.container.querySelector('[data-app-pointing]')).toBeTruthy()
  })

  it('says what Capture does at each step', () => {
    const hint = (capture: ReturnType<typeof pageCaptureOf>) => {
      const view = render(<AppPointingBar pointing={pointing({ mode: 'capture', capture })} />)
      const text = view.getByRole('region').textContent
      view.unmount()
      return text
    }
    expect(hint(pageCaptureOf())).toContain('Capture: take a picture of the page and crop it')
    expect(hint(pageCaptureOf({ phase: 'capturing' }))).toContain('Taking a picture of the page…')
    expect(hint(pageCaptureOf({ phase: 'preview' }))).toContain(
      'Drag across the picture to crop it',
    )
    expect(hint(pageCaptureOf({ phase: 'uploading' }))).toContain('Adding…')
  })

  it('on a phone: Capture in the dock beside Mark', () => {
    const bar = pointing({ capture: pageCaptureOf() })
    const view = render(<AppPointingBar pointing={bar} compact onShowChat={vi.fn()} />)
    fireEvent.click(view.getByRole('button', { name: 'Capture' }))
    expect(bar.onModeChange).toHaveBeenCalledExactlyOnceWith('capture')
    expect(view.container.querySelector('[data-app-pointing]')).toBeTruthy()
  })

  it('once the agent is done with the page it drives: the agent’s page, Hide, no hint and no caption', () => {
    const bar = pointing({ agentDrives: true, agentCaption: 'Picking “Start trial” link' })
    const wide = render(<AppPointingBar pointing={bar} />)
    expect(wide.getByText('The agent’s page')).toBeTruthy()
    expect(wide.queryByText('Agent is using this page')).toBeNull()
    expect(wide.queryByText('The agent keeps working')).toBeNull()
    expect(wide.queryByText('Picking “Start trial” link')).toBeNull()
    expect(wide.queryByLabelText('Stop pointing and close the page')).toBeNull()
    expect(wide.getByText('Pick: click anything to add a note')).toBeTruthy()
    const hide = wide.getByRole('button', { name: 'Hide the agent’s page' })
    expect(hide.textContent).toBe('Hide')
    fireEvent.click(hide)
    expect(bar.onClose).toHaveBeenCalledOnce()
    wide.unmount()
    const phone = render(<AppPointingBar pointing={bar} compact onShowChat={vi.fn()} />)
    expect(phone.getByText('The agent’s page')).toBeTruthy()
    expect(phone.queryByText('The agent keeps working')).toBeNull()
    expect(phone.queryByText('Picking “Start trial” link')).toBeNull()
    fireEvent.click(phone.getByRole('button', { name: 'Hide the agent’s page' }))
    expect(bar.onClose).toHaveBeenCalledTimes(2)
  })

  it('keeps no empty caption line while the agent works without a step to tell', () => {
    const view = render(
      <AppPointingBar pointing={pointing({ agentDrives: true, agentWorking: true })} />,
    )
    expect(view.getByText('Agent is using this page')).toBeTruthy()
    expect(view.container.querySelector('[data-agent-caption]')).toBeNull()
  })

  it('points at a file: its own hint, Capture offered by the modes, a title that truncates and its whole name on hover', () => {
    const bar = pointing({ mode: 'mark' })
    const title = 'Pointing at quarterly-pricing-review-annual-and-monthly-plans-final-v3.pdf'
    const view = render(
      <AppPointingBar
        pointing={bar}
        heading={title}
        where="PDF · page 1 of 4"
        hint="Mark: drag across an area of a page"
        modes={['browse', 'mark', 'capture']}
      />,
    )
    const heading = view.getByText(title)
    expect(heading.className).toContain('truncate')
    expect(heading.getAttribute('title')).toBe(title)
    expect(view.getByText('Mark: drag across an area of a page')).toBeTruthy()
    expect(view.getByRole('radio', { name: 'Capture' })).toBeTruthy()
    expect(view.queryByRole('radio', { name: 'Pick' })).toBeNull()
  })

  it('keeps the where line and the hint whole beside the chat: only the title truncates', () => {
    const view = render(
      <AppPointingBar
        pointing={pointing({ mode: 'pick' })}
        heading="Pointing at acme.dev/signup"
        where="Website · left welcome-v2.html"
        hint="Pick: click anything to add a note"
      />,
    )
    for (const text of ['Website · left welcome-v2.html', 'Pick: click anything to add a note']) {
      const line = view.getByText(text)
      expect(line.className).not.toContain('truncate')
      expect(line.className).toContain('[overflow-wrap:anywhere]')
    }
  })

  it('has no Options where they would change nothing', () => {
    const view = render(<AppPointingBar pointing={pointing()} optionsShown={false} />)
    expect(view.queryByRole('button', { name: 'Options' })).toBeNull()
  })
})
