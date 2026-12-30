import { beforeEach, describe, expect, it, vi } from 'vitest'

const sdk = vi.hoisted(() => ({ getBranchCleanUp: vi.fn(), confirmBranchCleanUp: vi.fn() }))

vi.mock('./generated/sdk.gen', () => sdk)

import { confirmBranchCleanUp, readBranchCleanUp } from './branchCleanUpApi'

beforeEach(() => {
  sdk.getBranchCleanUp.mockReset()
  sdk.confirmBranchCleanUp.mockReset()
})

describe('readBranchCleanUp', () => {
  it('reads the project’s list', async () => {
    const list = { enabled: true, confirmed: false, remove: [], keep: [] }
    sdk.getBranchCleanUp.mockResolvedValue({ data: list })
    expect(await readBranchCleanUp('shop')).toBe(list)
    expect(sdk.getBranchCleanUp).toHaveBeenCalledWith({
      path: { projectId: 'shop' },
      throwOnError: true,
    })
  })
})

describe('confirmBranchCleanUp', () => {
  it('sends the branches at their commits and answers what happened', async () => {
    const result = { removed: ['feature/a'], kept: [] }
    sdk.confirmBranchCleanUp.mockResolvedValue({ data: result })
    const body = { branches: [{ branch: 'feature/a', tip: 'a1' }] }
    expect(await confirmBranchCleanUp('shop', body)).toBe(result)
    expect(sdk.confirmBranchCleanUp).toHaveBeenCalledWith({
      path: { projectId: 'shop' },
      body,
      throwOnError: true,
    })
  })

  it('passes a refusal on', async () => {
    sdk.confirmBranchCleanUp.mockRejectedValue(new Error('off'))
    await expect(confirmBranchCleanUp('shop', { branches: [] })).rejects.toThrow('off')
  })
})
