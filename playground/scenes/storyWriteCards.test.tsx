import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { STORY_WRITE_CARD_SCENES } from './storyWriteCards'
import { FAKE_STORY } from './storyWriteCardFixtures'

const [REGISTER, REMEMBER, RECOVER] = FAKE_STORY.features

function markup(sceneId: string, stateId: string): string {
  const state = STORY_WRITE_CARD_SCENES.find((s) => s.id === sceneId)?.states.find(
    (s) => s.id === stateId,
  )
  expect(state, stateId).toBeDefined()
  return renderToStaticMarkup(<>{state!.render()}</>)
}

const story = (stateId: string) => markup('story-write-cards', stateId)

describe('story write cards', () => {
  it.each(['add-story-answer', 'add-story-whole', 'update-story-answer', 'update-story-whole'])(
    '%s shows the story card with its words',
    (stateId) => {
      const shown = story(stateId)
      expect(shown).toContain(FAKE_STORY.title)
      expect(shown).toContain(FAKE_STORY.description)
      expect(shown).not.toContain('No story data')
      expect(shown).not.toContain('· new')
    },
  )

  it("shows the story card from the answer's own item when the list does not hold the story", () => {
    const shown = story('update-story-unknown')
    expect(shown).toContain(FAKE_STORY.title)
    expect(shown).not.toContain('No story data')
  })

  it.each([
    ['add-feature-answer', RECOVER],
    ['update-feature-answer', REMEMBER],
  ])('%s shows the feature card the story list holds', (stateId, feature) => {
    const shown = story(stateId)
    expect(shown).toContain(`<h3 class="text-lg font-semibold mb-2" title="${feature.title}">`)
    expect(shown).toContain(feature.description)
    expect(shown).not.toContain('· new')
  })

  it('shows the new feature as asked for when the list does not hold its story, as the hosts do', () => {
    const shown = story('add-feature-whole')
    expect(shown).not.toContain('<h3')
    expect(shown).toContain('feature · new')
    expect(shown).toContain(RECOVER.title)
  })

  it.each(['update-feature-whole', 'update-feature-unknown'])(
    '%s shows the change without a card when the list does not hold the story, as the hosts do',
    (stateId) => {
      const shown = story(stateId)
      expect(shown).not.toContain('<h3')
      expect(shown).toContain(REMEMBER.id)
      expect(shown).toContain(FAKE_STORY.id)
      expect(shown).not.toContain('No feature data')
    },
  )

  it("shows the older chat's changed words when the list does not hold the story", () => {
    expect(story('update-feature-whole')).toContain('A trusted device skips the second step')
  })

  it.each(['reorder-feature-answer', 'reorder-feature-whole'])(
    '%s lists the features in their new order',
    (stateId) => {
      const shown = story(stateId)
      const at = (title: string) => shown.indexOf(title)
      expect(at(REGISTER.title)).toBeGreaterThan(-1)
      expect(at(REGISTER.title)).toBeLessThan(at(RECOVER.title))
      expect(at(RECOVER.title)).toBeLessThan(at(REMEMBER.title))
      expect(shown).not.toContain('No reorder data')
    },
  )

  it('names every read by its lines, open ends included', () => {
    const shown = markup('read-file-ranges-card', 'open-ended')
    expect(shown).toContain('L40:L90 src/auth/passkey.ts')
    expect(shown).toContain('L120:Lend src/auth/session.ts')
    expect(shown).toContain('L1:L30 src/auth/recovery.ts')
    expect(shown).toContain('L1:Lend README.md')
    expect(shown).not.toContain('L?')
  })

  it('counts what each read brought back, in the order asked', () => {
    const shown = markup('read-file-ranges-card', 'open-ended')
    const at = [': 1820 chars', ': 640 chars', ': 910 chars', ': 2300 chars'].map((n) =>
      shown.indexOf(n),
    )
    expect(at.every((i) => i > -1)).toBe(true)
    expect([...at].sort((a, b) => a - b)).toEqual(at)
  })
})
