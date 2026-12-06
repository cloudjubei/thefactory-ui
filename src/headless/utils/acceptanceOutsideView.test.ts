import { describe, expect, it } from 'vitest'

import { acceptanceOutsideByCriterion, acceptanceOutsideRows } from './acceptanceOutsideView'
import { ACCEPTANCE_OUTSIDE_HINT } from './acceptanceOutsideViewConstants'

const TITLES: Record<string, string> = { 'thefactory-backend': 'TheFactory Backend' }
const titleOf = (id: string) => TITLES[id]

describe('acceptanceOutsideRows', () => {
  it('says which project each point belongs to, by its title, in order', () => {
    expect(
      acceptanceOutsideRows(
        [
          { line: 'The run list loads from the backend.', owner: 'thefactory-backend' },
          { line: 'The app shows the new badge.', owner: 'thefactory-overseer-web' },
        ],
        titleOf,
      ),
    ).toEqual([
      {
        key: '0',
        line: 'The run list loads from the backend.',
        owners: ['thefactory-backend'],
        label: 'Belongs to TheFactory Backend',
        hint: ACCEPTANCE_OUTSIDE_HINT,
      },
      {
        key: '1',
        line: 'The app shows the new badge.',
        owners: ['thefactory-overseer-web'],
        label: 'Belongs to thefactory-overseer-web',
        hint: ACCEPTANCE_OUTSIDE_HINT,
      },
    ])
  })

  it('gives a point several projects own one row naming them all', () => {
    const line = 'The backend stores it and the app shows it.'
    expect(
      acceptanceOutsideRows(
        [
          { line, owner: 'thefactory-backend' },
          { line, owner: 'app' },
          { line, owner: 'web' },
          { line: 'Other.', owner: 'app' },
        ],
        titleOf,
      ).map((r) => [r.key, r.owners, r.label]),
    ).toEqual([
      ['0', ['thefactory-backend', 'app', 'web'], 'Belongs to TheFactory Backend, app and web'],
      ['1', ['app'], 'Belongs to app'],
    ])
  })

  it('names a project once though it owns a point twice', () => {
    const rows = acceptanceOutsideRows(
      [
        { line: 'x', owner: 'app' },
        { line: 'x', owner: 'app' },
      ],
      titleOf,
    )
    expect(rows.map((r) => r.label)).toEqual(['Belongs to app'])
  })

  it('names the project by its id when no title is known', () => {
    const [row] = acceptanceOutsideRows([{ line: 'x', owner: 'lib' }], () => undefined)
    expect(row.label).toBe('Belongs to lib')
  })

  it('names the project by its id when its title is blank', () => {
    const [row] = acceptanceOutsideRows([{ line: 'x', owner: 'lib' }], () => '  ')
    expect(row.label).toBe('Belongs to lib')
  })

  it('keeps the point’s words trimmed and drops a blank one', () => {
    expect(
      acceptanceOutsideRows(
        [
          { line: '  The app shows it.  ', owner: 'app' },
          { line: '   ', owner: 'app' },
        ],
        titleOf,
      ).map((r) => r.line),
    ).toEqual(['The app shows it.'])
  })

  it('is empty when no point belongs to another project', () => {
    expect(acceptanceOutsideRows(undefined, titleOf)).toEqual([])
    expect(acceptanceOutsideRows([], titleOf)).toEqual([])
  })
})

describe('acceptanceOutsideByCriterion', () => {
  const rows = acceptanceOutsideRows(
    [
      { line: 'The backend stores it', owner: 'thefactory-backend' },
      { line: 'Shown in the app', owner: 'app' },
    ],
    titleOf,
  )

  it('marks each criterion another project owns, matched by its words', () => {
    const { marks, rest } = acceptanceOutsideByCriterion(
      ['Works offline', 'the backend  stores it.', 'Shown in the app'],
      rows,
    )
    expect(marks.map((m) => m?.label)).toEqual([
      undefined,
      'Belongs to TheFactory Backend',
      'Belongs to app',
    ])
    expect(rest).toEqual([])
  })

  it('keeps apart a point no criterion matches', () => {
    const { marks, rest } = acceptanceOutsideByCriterion(['Works offline'], rows)
    expect(marks).toEqual([undefined])
    expect(rest.map((r) => r.line)).toEqual(['The backend stores it', 'Shown in the app'])
  })

  it('marks nothing when no point belongs to another project', () => {
    expect(acceptanceOutsideByCriterion(['Works'], [])).toEqual({ marks: [undefined], rest: [] })
  })
})
