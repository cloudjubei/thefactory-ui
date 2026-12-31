import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, expect, it } from 'vitest'

import ProjectTemplateField from './ProjectTemplateField'

afterEach(cleanup)

function Field({ onChange }: { onChange: (metadata: Record<string, unknown>) => void }) {
  const [metadata, setMetadata] = useState<Record<string, unknown>>({ icon: 'box' })
  return (
    <ProjectTemplateField
      metadata={metadata}
      onChange={(next) => {
        setMetadata(next)
        onChange(next)
      }}
    />
  )
}

const tick = (name: string) => screen.getByRole<HTMLInputElement>('checkbox', { name })

it('offers the tabs once the project is a template, App and Settings fixed', () => {
  let saved: Record<string, unknown> = {}
  render(<Field onChange={(next) => (saved = next)} />)
  expect(screen.queryByRole('checkbox')).toBeNull()

  fireEvent.click(screen.getByRole('switch', { name: 'This project is a template' }))
  expect(saved).toEqual({ icon: 'box', isTemplate: true })
  expect(screen.getAllByRole('checkbox')).toHaveLength(17)
  for (const name of ['App', 'Settings']) {
    expect(tick(name).checked).toBe(true)
    expect(tick(name).disabled).toBe(true)
  }
  expect(tick('Chat').checked).toBe(true)
  expect(tick('Files').checked).toBe(false)

  fireEvent.click(tick('Files'))
  fireEvent.click(tick('Chat'))
  expect(saved.templateTabs).toEqual(['app', 'files', 'settings'])
})
