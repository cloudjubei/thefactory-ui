import { describe, expect, it } from 'vitest'

import { isTechnicalText, plainActivityLines, plainLine, publicSiteOf } from './plainActivity'
import type { ChatMessageLike } from './chatTypes'

const tool = (name: string, args: unknown, type = 'success'): ChatMessageLike => ({
  role: 'tool',
  content: '',
  toolCall: { toolCallId: 't', name, arguments: args },
  toolResult: { result: '', type, durationMs: 0 },
})

describe('plainLine', () => {
  it.each([
    ['**Found:** three bakeries nearby. More to come.', 'Found: three bakeries nearby.'],
    ['## Research\n\n- Rents are 85 to 120 a month', 'Rents are 85 to 120 a month'],
    ['Small units rent for $85 a month', 'Small units rent for $85 a month'],
    ['Read https://www.example.org/a/b?c=1, it helps', 'Read example.org, it helps'],
    ['See [the rent table](https://example.org/x)', 'See the rent table'],
    ['It works on iPhone and macOS too', 'It works on iPhone and macOS too'],
    ['Now I’ll look at rents:', 'Now I’ll look at rents'],
  ])('says %j plainly', (text, line) => expect(plainLine(text)).toBe(line))

  it.each([
    'Saved it to `questions.json`',
    'Updating data/plan/market.md now',
    'Wrote plan.json for you',
    'Calling writeProjectData with the answer',
    'The findings_v2 list is ready',
    'Run npm install --force first',
    'Commit 3f9ac21b is in place',
    'The API answered with an error',
    'Using the tool to read files',
    '```\nls -la\n```',
    'Look in /Users/someone/notes',
    'Done',
    '',
  ])('leaves out %j', (text) => expect(plainLine(text)).toBeUndefined())
})

describe('publicSiteOf', () => {
  it('names a public site and nothing else', () => {
    expect(publicSiteOf('https://www.example.org/a')).toBe('example.org')
    for (const url of [
      'http://localhost:3000',
      'http://10.0.0.4/x',
      'http://box.local/x',
      'file:///etc/hosts',
      'nope',
      7,
    ])
      expect(publicSiteOf(url)).toBeUndefined()
  })
})

describe('plainActivityLines', () => {
  it('shows a page as its site, once, and a search as its words', () => {
    const urls = ['https://www.example.org/a', 'https://example.org/b', 'https://rents.example.com']
    expect(plainActivityLines(tool('mcp__thefactory__webReadURLs', { urls }))).toEqual([
      'Reading a page on example.org',
      'Reading a page on rents.example.com',
    ])
    expect(
      plainActivityLines(tool('WebFetch', '{"url":"https://example.org/a","prompt":"x"}')),
    ).toEqual(['Reading a page on example.org'])
    expect(plainActivityLines(tool('WebSearch', { query: 'shop rents' }))).toEqual([
      'Looking up: shop rents',
    ])
  })

  it('leaves out every other tool, a page it was not let open, and thinking', () => {
    expect(plainActivityLines(tool('Bash', { command: 'ls' }))).toEqual([])
    expect(
      plainActivityLines(tool('WebFetch', { url: 'https://example.org' }, 'not_allowed')),
    ).toEqual([])
    expect(
      plainActivityLines({ role: 'assistant', content: 'Let me think', thinking: 'Let me think' }),
    ).toEqual([])
    expect(plainActivityLines({ role: 'user', content: 'Write the plan please' })).toEqual([])
  })

  it('knows code from words', () => {
    expect(isTechnicalText('writePlan')).toBe(true)
    expect(isTechnicalText('Write the plan')).toBe(false)
  })
})
