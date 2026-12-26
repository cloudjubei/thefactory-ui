import { beforeEach, describe, expect, it, vi } from 'vitest'

const client = vi.hoisted(() => ({ post: vi.fn() }))

vi.mock('./generated/client.gen', () => ({ client }))

import { removeGroupPlanLeg, runApprovedGroupPlanLegs } from './groupPlanApi'

const VIEW = { groupRunId: 'g1', legs: [] }
const STOPS = { web: 7 }

beforeEach(() => client.post.mockReset().mockResolvedValue({ data: VIEW }))

describe('the calls that change a held group’s legs', () => {
  it.each([
    {
      route: '/plan/legs/{legId}/remove',
      act: () => removeGroupPlanLeg('g1', 'web', 'web', STOPS),
    },
    { route: '/plan/run-approved', act: () => runApprovedGroupPlanLegs('g1', 'web', STOPS) },
  ])('name the plan gates shown to $route', async ({ route, act }) => {
    expect(await act()).toEqual(VIEW)
    expect(client.post).toHaveBeenCalledWith(
      expect.objectContaining({
        url: `/api/v1/process-group-runs/{groupRunId}${route}`,
        body: { decidedVia: 'web', stops: STOPS },
      }),
    )
  })
})
