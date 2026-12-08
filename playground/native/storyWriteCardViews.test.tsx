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
import { FAKE_STORY, STORY_WRITE_CALLS } from '../scenes/storyWriteCardFixtures'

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

const CARDLESS: Record<string, string[]> = {
  'add-feature-whole': ['feature · new', RECOVER.title],
  'update-feature-whole': [REMEMBER.id, FAKE_STORY.id],
  'update-feature-unknown': [REMEMBER.id, FAKE_STORY.id],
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

describe('story write cards on mobile', () => {
  it('covers every call the web scene shows', () => {
    expect([...Object.keys(EXPECTED), ...Object.keys(CARDLESS)].sort()).toEqual(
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

  it.each(Object.entries(CARDLESS))(
    '%s draws no feature card when the list does not hold the story, as the hosts do',
    (state, words) => {
      const text = shown('story-write-cards', state)
      expect(featureCards(state)).toBe(0)
      for (const word of words) expect(text).toContain(word)
      expect(text).not.toMatch(/No (story|feature|reorder) data/)
    },
  )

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
})
