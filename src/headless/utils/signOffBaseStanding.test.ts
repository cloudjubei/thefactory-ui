import { describe, expect, it } from 'vitest'

import { signOffBaseStandingRow } from './signOffBaseStanding'
import { SIGN_OFF_BASE_STANDING_COPY } from './signOffBaseStandingConstants'
import type { SignOffBaseStandingSource } from './signOffBaseStandingTypes'

const conflicting: SignOffBaseStandingSource = {
  baseStanding: {
    state: 'conflicts',
    baseRef: 'develop',
    files: ['src/a.ts', 'src/b.ts'],
    readAt: 1,
  },
  baseStandingView: {
    state: 'conflicts',
    badge: 'Conflicts with develop',
    text: 'Bringing develop in conflicts in src/a.ts, src/b.ts.',
    approveWarning: 'Approving will stop on the conflicts with develop. Resolve them first.',
    resolve: { label: 'Resolve conflicts', detail: 'An agent brings the base in.' },
  },
}

const clean: SignOffBaseStandingSource = {
  baseStanding: { state: 'clean', baseRef: 'develop', readAt: 2 },
  baseStandingView: {
    state: 'clean',
    badge: 'Up to date',
    text: 'Has everything on develop and merges cleanly.',
  },
}

describe('signOffBaseStandingRow', () => {
  it('shows nothing when the host says nothing of the base', () => {
    expect(signOffBaseStandingRow({}, 'main', false)).toBeUndefined()
    expect(
      signOffBaseStandingRow({ baseStanding: conflicting.baseStanding! }, 'main', false),
    ).toBeUndefined()
  })

  it('shows a conflict with its files, the approve warning and Bring in <base>', () => {
    expect(signOffBaseStandingRow(conflicting, 'main', false)).toEqual({
      state: 'conflicts',
      badge: { label: 'Conflicts with develop', tone: 'stuck' },
      text: 'Bringing develop in conflicts in src/a.ts, src/b.ts.',
      files: ['src/a.ts', 'src/b.ts'],
      approveWarning: 'Approving will stop on the conflicts with develop. Resolve them first.',
      bringIn: {
        label: SIGN_OFF_BASE_STANDING_COPY.bringIn('develop'),
        detail: 'An agent brings the base in.',
        busy: false,
      },
    })
  })

  it('shows the bring-in working at once once asked, before the host answers', () => {
    const row = signOffBaseStandingRow(conflicting, 'main', true)
    expect(row).toMatchObject({
      badge: { label: SIGN_OFF_BASE_STANDING_COPY.bringingIn('develop'), tone: 'working' },
      text: SIGN_OFF_BASE_STANDING_COPY.bringingInText('develop'),
      files: ['src/a.ts', 'src/b.ts'],
      bringIn: { label: SIGN_OFF_BASE_STANDING_COPY.bringingIn('develop'), busy: true },
    })
    expect(row?.approveWarning).toBeUndefined()
  })

  it('reads clean after the bring-in, with nothing to do', () => {
    expect(signOffBaseStandingRow(clean, 'main', false)).toEqual({
      state: 'clean',
      badge: { label: 'Up to date', tone: 'done' },
      text: 'Has everything on develop and merges cleanly.',
      files: [],
    })
  })

  it('keeps a standing that reads clean as it is even while a bring-in was asked', () => {
    expect(signOffBaseStandingRow(clean, 'main', true)).toEqual(
      signOffBaseStandingRow(clean, 'main', false),
    )
  })

  it('names the repo base when the host gave no standing behind its view', () => {
    const row = signOffBaseStandingRow(
      { baseStandingView: conflicting.baseStandingView! },
      'main',
      false,
    )
    expect(row?.bringIn?.label).toBe(SIGN_OFF_BASE_STANDING_COPY.bringIn('main'))
    expect(row?.files).toEqual([])
  })

  it.each([
    ['the host standing names an empty base', { ...conflicting.baseStanding!, baseRef: '' }, ''],
    ['neither the host nor the repo name the base', undefined, ''],
  ])('says "the base" when %s', (_case, baseStanding, repoBaseRef) => {
    const source: SignOffBaseStandingSource = {
      ...(baseStanding ? { baseStanding } : {}),
      baseStandingView: conflicting.baseStandingView!,
    }
    const theBase = SIGN_OFF_BASE_STANDING_COPY.theBase
    expect(signOffBaseStandingRow(source, repoBaseRef, false)?.bringIn?.label).toBe(
      'Bring in the base',
    )
    const working = signOffBaseStandingRow(source, repoBaseRef, true)
    expect(working?.badge.label).toBe(SIGN_OFF_BASE_STANDING_COPY.bringingIn(theBase))
    expect(working?.bringIn?.label).toBe('Bringing in the base…')
    expect(working?.text).toBe(SIGN_OFF_BASE_STANDING_COPY.bringingInText(theBase))
    expect(working?.text).not.toMatch(/^ /)
  })

  it('names the repo base when the host standing names an empty base', () => {
    const row = signOffBaseStandingRow(
      { ...conflicting, baseStanding: { ...conflicting.baseStanding!, baseRef: '' } },
      'main',
      false,
    )
    expect(row?.bringIn?.label).toBe(SIGN_OFF_BASE_STANDING_COPY.bringIn('main'))
  })

  it.each([
    ['behind', 'review'],
    ['unknown', 'empty'],
  ] as const)('tones a %s standing %s and offers no bring-in', (state, tone) => {
    const row = signOffBaseStandingRow(
      { baseStandingView: { state, badge: 'B', text: 'T' } },
      'main',
      false,
    )
    expect(row).toEqual({ state, badge: { label: 'B', tone }, text: 'T', files: [] })
  })
})
