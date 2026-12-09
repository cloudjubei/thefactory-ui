import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { STORY_WRITE_CARD_SCENES } from './storyWriteCards'
import { FAKE_STORY, storyBulletOf } from './storyWriteCardFixtures'
import { GREP_FILES_CALLS } from './grepFilesCardFixtures'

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

  it.each([
    ['add-feature-unknown', RECOVER],
    ['add-feature-whole', RECOVER],
    ['update-feature-whole', REMEMBER],
    ['update-feature-unknown', REMEMBER],
  ])('%s draws a plain feature card when the list does not hold the story', (stateId, feature) => {
    const shown = story(stateId)
    expect(shown).toContain(`aria-label="Feature ${feature.id} ${feature.title}"`)
    expect(shown).toContain(`title="${feature.title}"`)
    expect(shown).not.toContain('· new')
    expect(shown).not.toContain('No feature data')
  })

  it("draws the plain card from the answer's own item, which carries no description", () => {
    expect(story('add-feature-unknown')).not.toContain(RECOVER.description)
  })

  it('draws the written change into the plain card of a short updateFeature answer', () => {
    expect(story('update-feature-unknown')).toContain(REMEMBER.description)
  })

  it.each(['add-feature-unknown', 'update-feature-unknown'])(
    '%s names its story in the plain card header',
    (stateId) => {
      expect(story(stateId)).toContain(storyBulletOf(FAKE_STORY.id).display)
    },
  )

  it('draws no feature card for a write that did not go through', () => {
    const shown = story('update-feature-denied')
    expect(shown).not.toContain('aria-label="Feature ')
    expect(shown).not.toContain('No feature data')
  })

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

  it('has a grep files state for every call', () => {
    const scene = STORY_WRITE_CARD_SCENES.find((s) => s.id === 'grep-files-card')
    expect(scene?.states.map((s) => s.id)).toEqual(GREP_FILES_CALLS.map((c) => c.id))
  })

  const grep = (stateId: string) => markup('grep-files-card', stateId)

  it('lists each file a folder search matched in, with its lines and count', () => {
    const shown = grep('several-files')
    expect(shown).toContain(': 7 matches in 3 files')
    const at = [
      'src/auth/passkey.ts',
      '3:export async function registerPasskey',
      'src/auth/session.ts',
      '1:import { passkeyOptions }',
      'src/settings/AddPasskey.tsx',
    ].map((t) => shown.indexOf(t))
    expect(at.every((i) => i > -1)).toBe(true)
    expect([...at].sort((a, b) => a - b)).toEqual(at)
    expect(shown).not.toContain('src/auth/passkey.ts:3:')
  })

  it("shows a one-file search's lines without naming the file again", () => {
    const shown = grep('several-files')
    expect(shown).toContain(': 2 matches')
    expect(shown).toContain('3:TODO: passkeys on Android\n5:TODO: recovery codes')
    expect(shown.split('README.md').length - 1).toBe(1)
  })

  it('shows the lines around each match, and -- between the groups of one file', () => {
    const shown = grep('context-lines')
    expect(shown).toContain(': 3 matches in 2 files')
    expect(shown).toContain('3-export async function registerPasskey')
    expect(shown).toContain(
      '5-  return startRegistration(options)\n--\n7-\n8:export async function',
    )
  })

  it('says how many of all its matches a limited query shows', () => {
    const shown = grep('limited')
    expect(shown).toContain(': 3 of 12 matches')
    expect(shown).toContain('3:log.debug')
    expect(shown).not.toContain('4:log.debug')
    expect(shown).not.toContain('Raise limit')
  })

  it("counts the matches a query cut short by the call's room shows, without the cut-off file", () => {
    const shown = grep('room-cut')
    expect(shown).toContain(': 2 of 3 matches')
    expect(shown).toContain(': None of 3 matches shown')
    expect(shown).toContain('8:export async function passkeyOptions')
    expect(shown).not.toContain('session.ts')
    expect(shown).not.toContain('No matches')
  })

  it("says when a query found nothing, and shows a bad pattern's error", () => {
    const shown = grep('no-matches')
    expect(shown).toContain(': No matches')
    expect(shown).toMatch(/: Invalid regular expression/)
  })
})
