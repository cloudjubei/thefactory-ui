import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { FileTypeIcon } from './FileTypeIcon'

vi.mock('../../icons/IconFileTypes', () => ({
  IconFileBadge: ({ badgeText }: { badgeText?: string }) => <i>{`badge ${badgeText}`}</i>,
  IconFileDefault: () => <i>default</i>,
  IconFileImage: () => <i>image</i>,
  IconFileJson: () => <i>json</i>,
  IconFileText: () => <i>text</i>,
  IconFileZip: () => <i>zip</i>,
}))

afterEach(cleanup)

describe('web FileTypeIcon', () => {
  it('a video shows its kind as a badge, as on native', () => {
    expect(render(<FileTypeIcon name="a/signup-run.mp4" />).getByText('badge MP4')).toBeTruthy()
    cleanup()
    expect(render(<FileTypeIcon name="clip.webm" />).getByText('badge WEBM')).toBeTruthy()
    cleanup()
    expect(render(<FileTypeIcon name="screen.MOV" />).getByText('badge MOV')).toBeTruthy()
  })

  it('other kinds keep their icons', () => {
    expect(render(<FileTypeIcon name="spec.pdf" />).getByText('badge PDF')).toBeTruthy()
    cleanup()
    expect(render(<FileTypeIcon name="notes.bin" />).getByText('default')).toBeTruthy()
  })
})
