import { describe, expect, it } from 'vitest'
import {
  ATTACHMENT_SCENE_MEDIA,
  ATTACHMENT_SCENE_NOTES,
  ATTACHMENT_SCENE_SAME_SECOND,
  attachmentSceneHtmlMedia,
  attachmentScenePicturePath,
} from './attachmentPointingFixtures'

describe('attachmentScenePicturePath', () => {
  it('keeps a moment’s crop apart from the whole frame at the same second', () => {
    const area = ATTACHMENT_SCENE_SAME_SECOND[0]!
    const whole = { ...area, targets: [{ kind: 'moment' as const, timeSec: 13 }] }
    expect(attachmentScenePicturePath(area)).not.toBe(attachmentScenePicturePath(whole))
    expect(attachmentScenePicturePath(area)).toMatch(/-t13-250-150-220-105\.png$/)
    expect(attachmentScenePicturePath(whole)).toMatch(/-t13\.png$/)
  })

  it('names a page’s area by its page and box, and none for lines', () => {
    const page = ATTACHMENT_SCENE_NOTES.pdf.mine[0]!
    expect(attachmentScenePicturePath(page)).toMatch(/-p\d+-\d+-\d+-\d+-\d+\.png$/)
    expect(attachmentScenePicturePath(ATTACHMENT_SCENE_NOTES.code.mine[0]!)).toBeUndefined()
  })
})

describe('attachmentSceneHtmlMedia', () => {
  it('tells the HTML file’s size in every state, as the file itself does', () => {
    for (const state of ['on-file', 'left', 'left-unknown'] as const)
      expect(attachmentSceneHtmlMedia(state).size).toBe(ATTACHMENT_SCENE_MEDIA.html.size)
    expect(ATTACHMENT_SCENE_MEDIA.html.size).toBeGreaterThan(0)
  })
})
