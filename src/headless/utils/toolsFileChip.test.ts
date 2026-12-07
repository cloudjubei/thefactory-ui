import { describe, expect, it } from 'vitest'

import { patchToolsChipOf, toolsFileChipOwner } from './toolsFileChip'
import { TOOLS_SCOPE_LABEL } from './toolsFileChipConstants'

const FROM = {
  scope: 'project' as const,
  owner: { projectId: 'acme-web' },
  toolsProjectId: 'acme-web-tools',
  commit: '0123456789abcdef0123456789abcdef01234567',
  path: 'patches/a.diff',
}

const ROOTS = [
  { scope: 'project' as const, toolsProjectId: 'acme-web-tools', label: 'Acme web tools' },
  { scope: 'group' as const, toolsProjectId: 'acme-tools', label: 'Acme group tools' },
]

describe('patchToolsChipOf', () => {
  it('shows a file a run read at its owner and short commit', () => {
    expect(
      patchToolsChipOf({ patchFrom: FROM, patchTools: { tools: 'group', path: 'x' } }),
    ).toEqual({
      path: 'patches/a.diff',
      scope: 'project',
      toolsProjectId: 'acme-web-tools',
      commit: '0123456',
    })
  })

  it('names a file a launch picked by its owner from the roots', () => {
    expect(patchToolsChipOf({ patchTools: { tools: 'group', path: 'b.diff' } }, ROOTS)).toEqual({
      path: 'b.diff',
      scope: 'group',
      toolsProjectId: 'acme-tools',
      ownerLabel: 'Acme group tools',
    })
    expect(patchToolsChipOf({ patchTools: { tools: 'group', path: 'b.diff' } })).toEqual({
      path: 'b.diff',
      scope: 'group',
    })
  })

  it('has none for a patch not from a tools file, or a malformed one', () => {
    expect(patchToolsChipOf({})).toBeUndefined()
    expect(patchToolsChipOf({ patchTools: 'b.diff', patchFrom: { path: 'x' } })).toBeUndefined()
  })
})

describe('toolsFileChipOwner', () => {
  it('prefers the name the chip came with', () => {
    const chip = { path: 'a', scope: 'group' as const, ownerLabel: 'Acme group tools' }
    expect(toolsFileChipOwner(chip, { label: 'Other', tools: true })).toBe('Acme group tools')
  })

  it('names a known tools project, else the scope', () => {
    const chip = { path: 'a', scope: 'project' as const, toolsProjectId: 'acme-web-tools' }
    expect(toolsFileChipOwner(chip, { label: 'Acme web tools', tools: true })).toBe(
      'Acme web tools',
    )
    expect(toolsFileChipOwner(chip, { label: 'acme-web-tools', tools: false })).toBe(
      TOOLS_SCOPE_LABEL.project,
    )
    expect(toolsFileChipOwner({ path: 'a', scope: 'group' }, undefined)).toBe('Group tools')
  })
})
