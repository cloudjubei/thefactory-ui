import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { UseAttachedHtmlSettings } from '../../../headless/hooks/useAttachedHtmlSettings'

const setting = vi.hoisted(() => ({ current: {} as UseAttachedHtmlSettings }))
vi.mock('../../../headless/hooks/useAttachedHtmlSettings', () => ({
  useAttachedHtmlSettings: () => setting.current,
}))

import AttachedHtmlSettings from './AttachedHtmlSettings'

afterEach(cleanup)

const LABEL = 'Run scripts in attached HTML files'
const base = (over: Partial<UseAttachedHtmlSettings> = {}): UseAttachedHtmlSettings => ({
  runScripts: true,
  readError: null,
  label: LABEL,
  saveError: null,
  setRunScripts: vi.fn(async () => {}),
  ...over,
})

describe('AttachedHtmlSettings', () => {
  it('switches whether attached HTML files run their own scripts', () => {
    setting.current = base()
    render(<AttachedHtmlSettings />)
    const toggle = screen.getByRole('switch', { name: LABEL })
    expect(toggle.getAttribute('aria-checked')).toBe('true')
    fireEvent.click(toggle)
    expect(setting.current.setRunScripts).toHaveBeenCalledWith(false)
  })

  it('waits for the first answer before it can be changed', () => {
    setting.current = base({ runScripts: null })
    render(<AttachedHtmlSettings />)
    expect(screen.getByRole('switch', { name: LABEL }).getAttribute('aria-disabled')).toBe('true')
  })

  it('says the setting could not be read instead of showing its default', () => {
    setting.current = base({ runScripts: null, readError: new Error('backend down') })
    render(<AttachedHtmlSettings />)
    expect(screen.getByText(/backend down/)).toBeTruthy()
    expect(screen.getByRole('switch', { name: LABEL }).getAttribute('aria-disabled')).toBe('true')
  })

  it('says when a change could not be saved', () => {
    setting.current = base({ saveError: new Error('no write') })
    render(<AttachedHtmlSettings />)
    expect(screen.getByText(/no write/)).toBeTruthy()
  })
})
