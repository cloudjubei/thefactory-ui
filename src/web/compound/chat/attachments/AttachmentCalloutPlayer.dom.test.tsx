import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { attachmentTileOf } from '../../../../headless/utils/attachmentTile'
import AttachmentCalloutPlayer from './AttachmentCalloutPlayer'

const playsOf = (path: string) =>
  attachmentTileOf(path, { pointing: false, removable: false }).plays!

let paused = true
const play = vi.fn(function (this: HTMLMediaElement) {
  paused = false
  this.dispatchEvent(new Event('play'))
  return Promise.resolve()
})
const pause = vi.fn(function (this: HTMLMediaElement) {
  paused = true
  this.dispatchEvent(new Event('pause'))
})
const load = vi.fn()

beforeEach(() => {
  paused = true
  vi.spyOn(HTMLMediaElement.prototype, 'paused', 'get').mockImplementation(() => paused)
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(play)
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(pause)
  vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(load)
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  play.mockClear()
  pause.mockClear()
  load.mockClear()
})

describe('AttachmentCalloutPlayer', () => {
  it('plays a video in place once shown, over its poster, and a press pauses and plays it', async () => {
    const { container } = render(
      <AttachmentCalloutPlayer
        url="blob:v"
        plays={playsOf('.factory/attachments/d/0a-run.mp4')}
        posterUrl="blob:poster"
      />,
    )
    const video = container.querySelector('video')!
    expect(video.getAttribute('src')).toBe('blob:v')
    expect(video.getAttribute('poster')).toBe('blob:poster')
    expect(video.hasAttribute('controls')).toBe(false)
    await vi.waitFor(() => expect(play).toHaveBeenCalledTimes(1))
    fireEvent.click(await screen.findByRole('button', { name: 'Pause 0a-run.mp4' }))
    expect(pause).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByRole('button', { name: 'Play 0a-run.mp4' }))
    await vi.waitFor(() => expect(play).toHaveBeenCalledTimes(2))
    expect(screen.getByRole('button', { name: 'Pause 0a-run.mp4' })).toBeTruthy()
  })

  it('plays a sound in place, a press pausing and playing it', async () => {
    const { container } = render(
      <AttachmentCalloutPlayer url="blob:a" plays={playsOf('call.mp3')} />,
    )
    expect(container.querySelector('audio')?.getAttribute('src')).toBe('blob:a')
    expect(container.querySelector('video')).toBeNull()
    await vi.waitFor(() => expect(play).toHaveBeenCalledTimes(1))
    fireEvent.click(await screen.findByRole('button', { name: 'Pause call.mp3' }))
    expect(pause).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: 'Play call.mp3' })).toBeTruthy()
  })

  it('shows Play when the browser will not start it unpressed, and lets the file go when closed', async () => {
    play.mockImplementationOnce(() => Promise.reject(new Error('NotAllowedError')))
    const { container, unmount } = render(
      <AttachmentCalloutPlayer url="blob:v" plays={playsOf('0a-run.mp4')} />,
    )
    await vi.waitFor(() => expect(play).toHaveBeenCalledTimes(1))
    expect(screen.getByRole('button', { name: 'Play 0a-run.mp4' })).toBeTruthy()
    const video = container.querySelector('video')!
    unmount()
    expect(pause).toHaveBeenCalled()
    expect(video.hasAttribute('src')).toBe(false)
    expect(load).toHaveBeenCalled()
  })
  it('starts muted, so the browser lets it play at once; its corner button sounds it without pausing', async () => {
    const { container } = render(
      <AttachmentCalloutPlayer url="blob:v" plays={playsOf('0a-run.mp4')} />,
    )
    const video = container.querySelector('video')!
    expect(video.muted).toBe(true)
    await vi.waitFor(() => expect(play).toHaveBeenCalledTimes(1))
    fireEvent.click(screen.getByRole('button', { name: 'Unmute 0a-run.mp4' }))
    expect(video.muted).toBe(false)
    fireEvent.click(screen.getByRole('button', { name: 'Mute 0a-run.mp4' }))
    expect(video.muted).toBe(true)
    expect(play).toHaveBeenCalledTimes(1)
    expect(pause).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Pause 0a-run.mp4' })).toBeTruthy()
    cleanup()
    const sound = render(<AttachmentCalloutPlayer url="blob:a" plays={playsOf('call.mp3')} />)
    expect(sound.container.querySelector('audio')!.muted).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Unmute call.mp3' }))
    expect(sound.container.querySelector('audio')!.muted).toBe(false)
  })
})
