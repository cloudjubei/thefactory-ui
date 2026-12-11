import { describe, expect, it } from 'vitest'
import {
  markdownBlockAt,
  markdownBlocksOf,
  markdownHeadingAt,
  markdownOutlineOf,
} from './markdownBlocks'

const NOTES = [
  '# Pricing notes',
  '',
  'Annual plans are billed',
  'once a year.',
  '',
  '## Plans',
  '',
  '| Plan | Monthly | Annual |',
  '| --- | ---: | ---: |',
  '| Team | $12 | $120 |',
  '',
  '- Seats count **monthly**',
  '  and annually',
  '- Trials are free',
  '',
  '> Ask finance',
  '> before changing',
  '',
  '```ts',
  'const x = 1',
  '```',
  '',
  '---',
].join('\n')

describe('markdownBlocksOf', () => {
  it('reads each block a person picks with the lines it spans', () => {
    expect(
      markdownBlocksOf(NOTES).map((block) => [
        block.kind,
        block.startLine,
        block.endLine,
        block.text,
      ]),
    ).toEqual([
      ['heading', 1, 1, 'Pricing notes'],
      ['paragraph', 3, 4, 'Annual plans are billed once a year.'],
      ['heading', 6, 6, 'Plans'],
      ['tableRow', 8, 8, 'Plan Monthly Annual'],
      ['tableRow', 10, 10, 'Team $12 $120'],
      ['listItem', 12, 13, 'Seats count monthly and annually'],
      ['listItem', 14, 14, 'Trials are free'],
      ['quote', 16, 17, 'Ask finance before changing'],
      ['code', 19, 21, 'const x = 1'],
      ['rule', 23, 23, '---'],
    ])
  })

  it('keeps an unclosed fence to the end, and a paragraph stops at the next block', () => {
    expect(
      markdownBlocksOf('text\n# Head\n```\ncode').map((block) => [
        block.kind,
        block.startLine,
        block.endLine,
      ]),
    ).toEqual([
      ['paragraph', 1, 1],
      ['heading', 2, 2],
      ['code', 3, 4],
    ])
    expect(markdownBlocksOf('')).toEqual([])
  })
})

describe('the outline and where a line is', () => {
  const blocks = markdownBlocksOf(NOTES)

  it('lists the headings with their levels and lines', () => {
    expect(markdownOutlineOf(blocks)).toEqual([
      { text: 'Pricing notes', level: 1, line: 1 },
      { text: 'Plans', level: 2, line: 6 },
    ])
  })

  it('finds the block a line is in and the heading it falls under', () => {
    expect(markdownBlockAt(blocks, 13)?.kind).toBe('listItem')
    expect(markdownBlockAt(blocks, 2)).toBeUndefined()
    expect(markdownHeadingAt(blocks, 10)).toBe('Plans')
    expect(markdownHeadingAt(blocks, 4)).toBe('Pricing notes')
    expect(markdownHeadingAt(markdownBlocksOf('plain'), 1)).toBeUndefined()
  })
})
