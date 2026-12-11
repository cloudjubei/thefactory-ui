import { describe, expect, it, vi } from 'vitest'
const post = vi.hoisted(() => vi.fn())
vi.mock('./generated/client.gen', () => ({ client: { post } }))
import { GROUP_EVIDENCE_HOME_PREFIX } from '../utils/evidenceHomeConstants'
import { readReviewEvidenceMediaUrl } from './reviewEvidenceMediaApi'

describe('evidence media grant', () => {
  it('encodes both identifiers and requests a signed URL, not content bytes', async () => {
    const grant = { url: '/content?mediaToken=scoped', expiresAt: '2030-01-01' }
    post.mockResolvedValue({ data: grant })
    expect(await readReviewEvidenceMediaUrl('project /', 'evidence /')).toEqual(grant)
    expect(post).toHaveBeenCalledExactlyOnceWith({
      url: '/api/v1/projects/project%20%2F/review-evidence/evidence%20%2F/media-url',
      throwOnError: true,
    })
  })

  it('asks a group’s store for its own item’s grant on the group’s route', async () => {
    const grant = {
      url: '/api/v1/groups/ops/review-evidence/e/content?mediaToken=g',
      expiresAt: '2030-01-01',
    }
    post.mockReset().mockResolvedValue({ data: grant })
    expect(
      await readReviewEvidenceMediaUrl(`${GROUP_EVIDENCE_HOME_PREFIX}ops`, 'evidence /'),
    ).toEqual(grant)
    expect(post).toHaveBeenCalledExactlyOnceWith({
      url: '/api/v1/groups/ops/review-evidence/evidence%20%2F/media-url',
      throwOnError: true,
    })
  })
})
