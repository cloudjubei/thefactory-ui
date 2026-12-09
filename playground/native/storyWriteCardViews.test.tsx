// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('react-native', () => vi.importActual('react-native-web'))
vi.mock('react-native-markdown-display', () => vi.importActual('./stubs/markdown.tsx'))
vi.mock('react-native-gesture-handler', () => vi.importActual('./stubs/gestureHandler.tsx'))
vi.mock('react-native-reanimated', () => vi.importActual('./stubs/reanimated.tsx'))
vi.mock('react-native-webview', () => vi.importActual('./stubs/webview.tsx'))
vi.mock('nativewind', () => ({ useColorScheme: () => ({ colorScheme: 'light' }) }))
vi.mock('react-native-svg', () => ({
  default: 'svg',
  Circle: 'circle',
  Path: 'path',
  Polygon: 'polygon',
  Polyline: 'polyline',
  Rect: 'rect',
}))

import { STORY_WRITE_CARD_VIEWS } from './storyWriteCardViews'
import { FAKE_STORY, STORY_WRITE_CALLS, storyBulletOf } from '../scenes/storyWriteCardFixtures'

afterEach(cleanup)

const [REGISTER, REMEMBER, RECOVER] = FAKE_STORY.features

function rendered(viewId: string, state?: string): HTMLElement {
  const view = STORY_WRITE_CARD_VIEWS.find((v) => v.id === viewId)!
  return render(<>{view.render(new URLSearchParams(state ? { state } : {}))}</>).container
}

function shown(viewId: string, state?: string): string {
  return rendered(viewId, state).textContent ?? ''
}

const featureCards = (state: string) =>
  rendered('story-write-cards', state).querySelectorAll('[aria-label^="Feature "]').length

const PLAIN: Record<string, string> = {
  'add-feature-unknown': RECOVER.title,
  'add-feature-whole': RECOVER.title,
  'update-feature-whole': REMEMBER.title,
  'update-feature-unknown': REMEMBER.title,
}

const EXPECTED: Record<string, string[]> = {
  'add-story-answer': [FAKE_STORY.title],
  'add-story-whole': [FAKE_STORY.title],
  'update-story-answer': [FAKE_STORY.title],
  'update-story-whole': [FAKE_STORY.title],
  'update-story-unknown': [FAKE_STORY.title],
  'add-feature-answer': [RECOVER.title],
  'update-feature-answer': [REMEMBER.title],
  'reorder-feature-answer': [REGISTER.title, RECOVER.title, REMEMBER.title],
  'reorder-feature-whole': [REGISTER.title, RECOVER.title, REMEMBER.title],
}

const NOT_WRITTEN = ['update-feature-denied']

describe('story write cards on mobile', () => {
  it.each(['add-feature-unknown', 'update-feature-unknown'])(
    '%s names its story in the plain card header',
    (state) => {
      expect(shown('story-write-cards', state)).toContain(storyBulletOf(FAKE_STORY.id).display)
    },
  )

  it('draws the written change into the plain card of a short updateFeature answer', () => {
    expect(shown('story-write-cards', 'update-feature-unknown')).toContain(REMEMBER.description)
  })

  it('covers every call the web scene shows', () => {
    expect([...Object.keys(EXPECTED), ...Object.keys(PLAIN), ...NOT_WRITTEN].sort()).toEqual(
      STORY_WRITE_CALLS.map(({ id }) => id).sort(),
    )
  })

  it.each(Object.entries(EXPECTED))('%s shows its card, in order', (state, titles) => {
    const text = shown('story-write-cards', state)
    const at = titles.map((title) => text.indexOf(title))
    expect(
      at.every((i) => i > -1),
      text,
    ).toBe(true)
    expect([...at].sort((a, b) => a - b)).toEqual(at)
    expect(text).not.toMatch(/No (story|feature|reorder) data/)
    expect(text).not.toContain('· new')
  })

  it.each(['add-feature-answer', 'update-feature-answer'])(
    '%s draws the feature card the story list holds',
    (state) => {
      expect(featureCards(state)).toBe(1)
    },
  )

  it.each(Object.entries(PLAIN))(
    '%s draws a plain feature card when the list does not hold the story',
    (state, title) => {
      const text = shown('story-write-cards', state)
      expect(featureCards(state)).toBe(1)
      expect(text).toContain(title)
      expect(text).not.toContain('· new')
      expect(text).not.toMatch(/No (story|feature|reorder) data/)
    },
  )

  it.each(NOT_WRITTEN)('%s draws no feature card for a write that did not go through', (state) => {
    expect(featureCards(state)).toBe(0)
    expect(shown('story-write-cards', state)).not.toContain('No feature data')
  })

  it('counts what each read brought back, in the order asked', () => {
    const text = shown('read-file-ranges-card')
    const at = [': 1820 chars', ': 640 chars', ': 910 chars', ': 2300 chars'].map((n) =>
      text.indexOf(n),
    )
    expect(at.every((i) => i > -1)).toBe(true)
    expect([...at].sort((a, b) => a - b)).toEqual(at)
  })

  it('names every read by its lines, open ends included', () => {
    const text = shown('read-file-ranges-card')
    for (const line of [
      'L40:L90 src/auth/passkey.ts',
      'L120:Lend src/auth/session.ts',
      'L1:L30 src/auth/recovery.ts',
      'L1:Lend README.md',
    ]) {
      expect(text).toContain(line)
    }
    expect(text).not.toContain('L?')
  })

  const grep = (state: string) => shown('grep-files-card', state)

  it('lists each file a folder search matched in, with its lines and count', () => {
    const text = grep('several-files')
    expect(text).toContain(': 7 matches in 3 files')
    const at = [
      'src/auth/passkey.ts',
      '3:export async function registerPasskey',
      'src/auth/session.ts',
      'src/settings/AddPasskey.tsx',
    ].map((t) => text.indexOf(t))
    expect(at.every((i) => i > -1)).toBe(true)
    expect([...at].sort((a, b) => a - b)).toEqual(at)
    expect(text).toContain('3:TODO: passkeys on Android\n5:TODO: recovery codes')
  })

  it('shows the lines around each match, and -- between the groups of one file', () => {
    expect(grep('context-lines')).toContain('5-  return startRegistration(options)\n--\n7-')
  })

  it("counts the matches a query cut short by the call's room shows, without the cut-off file", () => {
    const text = grep('room-cut')
    expect(text).toContain(': 2 of 3 matches')
    expect(text).toContain(': None of 3 matches shown')
    expect(text).not.toContain('session.ts')
    expect(text).not.toContain('No matches')
  })

  it('says how many of all its matches a limited query shows', () => {
    const text = grep('limited')
    expect(text).toContain(': 3 of 12 matches')
    expect(text).not.toContain('Raise limit')
  })

  it("says when a query found nothing, and shows a bad pattern's error", () => {
    const text = grep('no-matches')
    expect(text).toContain(': No matches')
    expect(text).toMatch(/: Invalid regular expression/)
  })
})
