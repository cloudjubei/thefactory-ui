import { useEffect, useState, type ReactNode } from 'react'
import { PARK_ANSWERS_COPY } from 'thefactory-ui/headless'

import { busyInterval } from './pageBusy'

/** Opens one view of a page by the button it offers, by its words or label, once it has drawn. */
export function Click({ label, children }: { label: string | undefined; children: ReactNode }) {
  const [host, setHost] = useState<HTMLDivElement | null>(null)
  useEffect(() => {
    if (!host || !label) return undefined
    return busyInterval(() => {
      const found = [...host.querySelectorAll('button,[role="button"]')].find(
        (el) => el.textContent === label || el.getAttribute('aria-label') === label,
      )
      if (!found) return false
      ;(found as HTMLElement).click()
      return true
    }, 50)
  }, [host, label])
  return (
    <div ref={setHost} className="h-full">
      {children}
    </div>
  )
}

/** Presses several buttons of a page in order, each once it is offered after the one before it was pressed. */
export function ClickEach({
  labels,
  children,
}: {
  labels: readonly string[] | undefined
  children: ReactNode
}) {
  const [host, setHost] = useState<HTMLDivElement | null>(null)
  const joined = (labels ?? []).join('\n')
  useEffect(() => {
    if (!host || !joined) return undefined
    const wanted = joined.split('\n')
    let at = 0
    return busyInterval(() => {
      const label = wanted[at]
      const found = [...host.querySelectorAll('button,[role="button"]')].find(
        (el) => el.textContent === label || el.getAttribute('aria-label') === label,
      )
      if (!found) return false
      ;(found as HTMLElement).click()
      at += 1
      return at >= wanted.length
    }, 150)
  }, [host, joined])
  return (
    <div ref={setHost} className="h-full" style={{ height: '100%' }}>
      {children}
    </div>
  )
}

/** Clears the ticks of a page named by their labels, once each is offered. */
export function ClearTicks({
  labels,
  children,
}: {
  labels: readonly string[]
  children: ReactNode
}) {
  const [host, setHost] = useState<HTMLDivElement | null>(null)
  const joined = labels.join('\n')
  useEffect(() => {
    if (!host || !joined) return undefined
    const wanted = joined.split('\n')
    let at = 0
    return busyInterval(() => {
      const found = [...host.querySelectorAll('input[type="checkbox"],[role="checkbox"]')].find(
        (el) => el.getAttribute('aria-label') === wanted[at],
      )
      if (!found) return false
      const ticked =
        found instanceof HTMLInputElement
          ? found.checked
          : found.getAttribute('aria-checked') !== 'false'
      if (ticked) (found as HTMLElement).click()
      at += 1
      return at >= wanted.length
    }, 150)
  }, [host, joined])
  return (
    <div ref={setHost} className="h-full" style={{ height: '100%' }}>
      {children}
    </div>
  )
}

/** One thing done to a page: a box focused or typed into by its label, or a button or option pressed by its words or label. */
export type DriveStep = { focus: string } | { type: string; text: string } | { press: string }

function stepTarget(host: HTMLElement, step: DriveStep): HTMLElement | undefined {
  if ('press' in step) {
    return [...host.querySelectorAll<HTMLElement>('button,[role="button"],[role="option"]')].find(
      (el) =>
        el.textContent === step.press ||
        el.getAttribute('aria-label') === step.press ||
        (el.getAttribute('role') === 'option' && el.textContent?.includes(step.press)),
    )
  }
  const label = 'focus' in step ? step.focus : step.type
  return [...host.querySelectorAll<HTMLElement>('input,textarea')].find(
    (el) => el.getAttribute('aria-label') === label,
  )
}

/** Does each step to a page in order, each once what it acts on is offered. */
export function Drive({ steps, children }: { steps: readonly DriveStep[]; children: ReactNode }) {
  const [host, setHost] = useState<HTMLDivElement | null>(null)
  const joined = JSON.stringify(steps)
  useEffect(() => {
    if (!host) return undefined
    const wanted = JSON.parse(joined) as DriveStep[]
    if (wanted.length === 0) return undefined
    let at = 0
    return busyInterval(() => {
      const step = wanted[at]
      const target = step ? stepTarget(host, step) : undefined
      if (!step || !target) return false
      if ('press' in step) target.click()
      else target.focus()
      if ('type' in step) {
        const proto = Object.getPrototypeOf(target) as object
        Object.getOwnPropertyDescriptor(proto, 'value')?.set?.call(target, step.text)
        target.dispatchEvent(new Event('input', { bubbles: true }))
      }
      at += 1
      return at >= wanted.length
    }, 250)
  }, [host, joined])
  return <div ref={setHost}>{children}</div>
}

/** Opens the note beside one answer of a stop, found by the answer's row. */
export function ClickBeside({ answer, children }: { answer: string; children: ReactNode }) {
  const [host, setHost] = useState<HTMLDivElement | null>(null)
  useEffect(() => {
    if (!host) return undefined
    return busyInterval(() => {
      const row = host.querySelector(
        `[data-answer="${answer}"],[data-testid="park-answer-${answer}"]`,
      )
      const add = [...(row?.querySelectorAll('button,[role="button"]') ?? [])].find(
        (el) => el.textContent === PARK_ANSWERS_COPY.addNote,
      )
      if (!add) return false
      ;(add as HTMLElement).click()
      return true
    }, 50)
  }, [host, answer])
  return (
    <div ref={setHost} className="h-full">
      {children}
    </div>
  )
}
