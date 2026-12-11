import { describe, expect, it } from 'vitest'
import { attachmentTileOf } from './attachmentTile'

const PNG = '.factory/attachments/c/0a1b2c-checkout-error.png'

describe('attachmentTileOf', () => {
  it('offers Point at it before Full screen, then Remove, where the host allows each', () => {
    const tile = attachmentTileOf(PNG, { pointing: true, removable: true })
    expect(tile).toEqual({
      path: PNG,
      name: 'checkout-error.png',
      preview: 'image',
      attachment: expect.objectContaining({ viewer: 'image', media: 'image' }),
      point: { label: 'Point at checkout-error.png', title: 'Point at it' },
      fullScreen: { label: 'checkout-error.png full screen' },
      remove: { label: 'Remove checkout-error.png' },
    })
  })

  it('has no Point at it with pointing off, nor on a file no viewer shows', () => {
    const off = attachmentTileOf(PNG, { pointing: false, removable: false })
    expect(off).not.toHaveProperty('point')
    expect(off).not.toHaveProperty('remove')
    const office = attachmentTileOf('.factory/attachments/c/plan.docx', {
      pointing: true,
      removable: false,
      title: 'Plan',
    })
    expect(office).toMatchObject({ name: 'Plan', preview: 'binary' })
    expect(office).not.toHaveProperty('point')
    expect(office).not.toHaveProperty('attachment')
    expect(
      attachmentTileOf('.factory/attachments/c/plan.docx', { pointing: true, removable: false })
        .name,
    ).toBe('plan.docx')
  })
  it('plays a video or a sound in its callout, a press saying Play or Pause', () => {
    const video = attachmentTileOf('.factory/attachments/c/0a1b31-signup-run.mp4', {
      pointing: false,
      removable: false,
    })
    expect(video.plays).toEqual({
      kind: 'video',
      play: 'Play signup-run.mp4',
      pause: 'Pause signup-run.mp4',
      mute: 'Mute signup-run.mp4',
      unmute: 'Unmute signup-run.mp4',
    })
    const sound = attachmentTileOf('voice-note.M4A', { pointing: false, removable: true })
    expect(sound).toMatchObject({ preview: 'binary', name: 'voice-note.M4A' })
    expect(sound.plays).toEqual({
      kind: 'audio',
      play: 'Play voice-note.M4A',
      pause: 'Pause voice-note.M4A',
      mute: 'Mute voice-note.M4A',
      unmute: 'Unmute voice-note.M4A',
    })
    expect(attachmentTileOf(PNG, { pointing: true, removable: true })).not.toHaveProperty('plays')
    expect(
      attachmentTileOf('.factory/attachments/c/plan.docx', { pointing: false, removable: false }),
    ).not.toHaveProperty('plays')
  })
})
