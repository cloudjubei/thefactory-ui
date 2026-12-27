import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const SRC = fileURLToPath(new URL('../..', import.meta.url))
const SCREEN_CODE = ['web', 'native', 'headless']

const EMOJI = /\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F|[\u{1F000}-\u{1FAFF}]/u
const SELLING_WORD =
  /\b(supercharg(e|es|ed|ing)|unleash(es|ed|ing)?|seamless(ly)?|elevate[sd]?|elevating|empower(s|ed|ing)?|effortless(ly)?)\b/i

/** The heading the host puts on a message from another agent, matched so that it can be left out. */
const READ_NOT_SHOWN = ['headless/utils/heldAgentMessages.ts']

const sourcesUnder = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return entry.name === 'generated' ? [] : sourcesUnder(path)
    return /\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) ? [path] : []
  })

const withoutComments = (source: string) =>
  source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')

const linesBreaking = (rule: RegExp, source: string) =>
  withoutComments(source)
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => rule.test(line))

const screens = SCREEN_CODE.flatMap((dir) => sourcesUnder(join(SRC, dir)))
  .map((path) => ({ name: relative(SRC, path), source: readFileSync(path, 'utf8') }))
  .filter(({ name }) => !READ_NOT_SHOWN.includes(name))

const breaking = (rule: RegExp) =>
  screens.flatMap(({ name, source }) =>
    linesBreaking(rule, source).map((line) => `${name}: ${line}`),
  )

describe('docs/UI_RULES.md', () => {
  it('reads the screens', () => {
    expect(screens.length).toBeGreaterThan(500)
  })

  it('no emoji on a screen: an icon instead', () => {
    expect(breaking(EMOJI)).toEqual([])
  })

  it('no selling words', () => {
    expect(breaking(SELLING_WORD)).toEqual([])
  })

  it.each([
    ['<Text>🗑</Text>', EMOJI],
    ["label: '🖼️ Pictures'", EMOJI],
    ['<Button>✨ Suggest</Button>', EMOJI],
    ["title: 'Supercharge your reviews'", SELLING_WORD],
    ["body: 'Works seamlessly'", SELLING_WORD],
  ])('catches %s', (line, rule) => {
    expect(linesBreaking(rule, `const a = 1\n${line}\n`)).toEqual([line])
  })

  it.each([
    ['Merged ✓', EMOJI],
    ['⚠ waiting', EMOJI],
    ['Sign off →', EMOJI],
    ['// 🔒 a note in the code', EMOJI],
    ['/** seamless */', SELLING_WORD],
    ['elevation: 2', SELLING_WORD],
  ])('leaves %s alone', (line, rule) => {
    expect(linesBreaking(rule, line)).toEqual([])
  })
})
