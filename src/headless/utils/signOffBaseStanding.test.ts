import { describe, expect, it } from 'vitest'

import { signOffBaseStandingRow } from './signOffBaseStanding'
import { SIGN_OFF_BASE_STANDING_COPY, SIGN_OFF_PUSHED_COPY } from './signOffBaseStandingConstants'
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

  describe('commits pushed to its pull request since publish', () => {
    const bringIn = { label: 'Bring them in', detail: 'Merged into the work, checked again.' }
    const pushed: SignOffBaseStandingSource = {
      baseStanding: { ...clean.baseStanding!, pushed: { commits: 2, sha: 'abc' } },
      baseStandingView: {
        ...clean.baseStandingView!,
        pushed: { text: '2 commits pushed since publish', bringIn },
      },
    }

    it('says how many and offers bringing them in, beside the base standing', () => {
      expect(signOffBaseStandingRow(pushed, 'main', false)).toEqual({
        ...signOffBaseStandingRow(clean, 'main', false),
        pushed: {
          text: '2 commits pushed since publish',
          bringIn: { ...bringIn, busy: false },
        },
      })
    })

    it('shows bringing them in at once once asked, before the host answers', () => {
      expect(signOffBaseStandingRow(pushed, 'main', false, true)?.pushed).toEqual({
        text: '2 commits pushed since publish',
        bringIn: { label: SIGN_OFF_PUSHED_COPY.bringingIn, detail: bringIn.detail, busy: true },
      })
    })

    it('keeps saying it while the base is brought in too', () => {
      const both: SignOffBaseStandingSource = {
        baseStanding: { ...conflicting.baseStanding!, pushed: { commits: 1, sha: 'abc' } },
        baseStandingView: {
          ...conflicting.baseStandingView!,
          pushed: { text: '1 commit pushed since publish', bringIn },
        },
      }
      expect(signOffBaseStandingRow(both, 'main', true)?.pushed?.text).toBe(
        '1 commit pushed since publish',
      )
    })

    it('shows nothing pushed when the host says nothing was', () => {
      expect(signOffBaseStandingRow(clean, 'main', false, true)?.pushed).toBeUndefined()
    })
  })

  describe('the base its proof ran on', () => {
    const proven = (stale?: string): SignOffBaseStandingSource => ({
      baseStanding: clean.baseStanding!,
      baseStandingView: {
        ...clean.baseStandingView!,
        proof: { sha: 'b06eaad', text: 'Proven on b06eaad', ...(stale ? { stale } : {}) },
      },
    })

    it('says which base the proof ran on, beside the base standing', () => {
      expect(signOffBaseStandingRow(proven(), 'main', false)).toEqual({
        ...signOffBaseStandingRow(clean, 'main', false),
        proof: { text: 'Proven on b06eaad' },
      })
    })

    it('flags a proof older than the base once it moved on, while bringing it in too', () => {
      const stale = 'Proof older than develop: develop is at 9d5d716 now.'
      expect(signOffBaseStandingRow(proven(stale), 'main', false)?.proof).toEqual({
        text: 'Proven on b06eaad',
        stale,
      })
      const resolving: SignOffBaseStandingSource = {
        ...conflicting,
        baseStandingView: {
          ...conflicting.baseStandingView!,
          proof: proven(stale).baseStandingView!.proof!,
        },
      }
      expect(signOffBaseStandingRow(resolving, 'main', true)?.proof?.stale).toBe(stale)
    })

    it('shows no proof base when the host names none', () => {
      expect(signOffBaseStandingRow(clean, 'main', false)?.proof).toBeUndefined()
    })
  })
})
