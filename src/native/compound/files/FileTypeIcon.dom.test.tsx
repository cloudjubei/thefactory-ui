import { cleanup, render } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import FileTypeIcon from './FileTypeIcon'

vi.mock('react-native', () => ({
  View: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
}))
vi.mock('../../icons/IconFileTypes', () => ({
  IconFileBadge: ({ badgeText }: { badgeText?: string }) => <i>{`badge ${badgeText}`}</i>,
  IconFileDefault: () => <i>default</i>,
  IconFileImage: () => <i>image</i>,
  IconFileJson: () => <i>json</i>,
  IconFileText: () => <i>text</i>,
  IconFileZip: () => <i>zip</i>,
}))

afterEach(cleanup)

describe('native FileTypeIcon', () => {
  it('a video shows its kind as a badge, as every previewed video does', () => {
    expect(render(<FileTypeIcon path="a/signup-run.mp4" />).getByText('badge MP4')).toBeTruthy()
    cleanup()
    expect(render(<FileTypeIcon path="clip.webm" />).getByText('badge WEBM')).toBeTruthy()
    cleanup()
    expect(render(<FileTypeIcon path="screen.MOV" />).getByText('badge MOV')).toBeTruthy()
  })

  it('other kinds keep their icons', () => {
    expect(render(<FileTypeIcon path="spec.pdf" />).getByText('badge PDF')).toBeTruthy()
    cleanup()
    expect(render(<FileTypeIcon path="notes.bin" />).getByText('default')).toBeTruthy()
  })
})
