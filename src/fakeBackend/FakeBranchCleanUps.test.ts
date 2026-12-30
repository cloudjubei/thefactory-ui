import { describe, expect, it } from 'vitest'

import { fakeBackendRoutes } from './fakeBackendRoutes'
import { answerFakeRequest } from './fakeBackendUtils'
import {
  FAKE_CLEAN_UP_KEEP,
  FAKE_CLEAN_UP_REMOVE,
  FAKE_CLEAN_UP_TEXT,
} from './fixtures/branchCleanUp'
import { FAKE_PROJECT_ID } from './fixtures/projects'

const TOKEN = 'fake-token'

function server() {
  const routes = fakeBackendRoutes()
  const ask = (method: string, pathname: string, body?: unknown) =>
    answerFakeRequest(
      { method, pathname, query: new URLSearchParams(), authorization: `Bearer ${TOKEN}`, body },
      { routes, token: TOKEN },
    )
  const url = (id: string) => `/api/v1/projects/${id}/branch-clean-up`
  return {
    read: (id = FAKE_PROJECT_ID) => ask('GET', url(id)),
    confirm: (branches: { branch: string; tip: string }[], id = FAKE_PROJECT_ID) =>
      ask('POST', url(id), { branches }),
    save: (deleteMergedBranches: boolean, id = FAKE_PROJECT_ID) =>
      ask('PATCH', `/api/v1/projects/${id}`, { metadata: { delivery: { deleteMergedBranches } } }),
  }
}
const chosen = FAKE_CLEAN_UP_REMOVE.map(({ branch, tip }) => ({ branch, tip }))

describe('FakeBranchCleanUps', () => {
  it('lists the sample project’s branches, deletes them once confirmed, and lists them no more', () => {
    const fake = server()
    expect(fake.read().body).toMatchObject({
      enabled: true,
      confirmed: false,
      remove: FAKE_CLEAN_UP_REMOVE,
      keep: FAKE_CLEAN_UP_KEEP,
    })
    expect(fake.confirm(chosen)).toEqual({
      status: 200,
      body: { removed: chosen.map(({ branch }) => branch), kept: [] },
    })
    expect(fake.read().body).toMatchObject({ confirmed: true, remove: [] })
  })

  it('keeps a branch that moved, one it does not delete and one it does not know, with why', () => {
    const [first] = chosen
    const answer = server().confirm([
      { ...first!, tip: 'older' },
      { branch: FAKE_CLEAN_UP_KEEP[0]!.branch, tip: 'any' },
      { branch: 'feature/gone', tip: 'any' },
    ])
    expect(answer.body).toEqual({
      removed: [],
      kept: [
        { branch: first!.branch, reason: FAKE_CLEAN_UP_TEXT.moved },
        FAKE_CLEAN_UP_KEEP[0],
        { branch: 'feature/gone', reason: FAKE_CLEAN_UP_TEXT.notPushed },
      ],
    })
  })

  it('lists nothing and refuses to confirm while the setting is off', () => {
    const fake = server()
    expect(fake.read('wargames').body).toEqual({
      enabled: false,
      confirmed: false,
      remove: [],
      keep: [],
    })
    expect(fake.confirm([], 'wargames')).toMatchObject({
      status: 409,
      body: { error: FAKE_CLEAN_UP_TEXT.off },
    })
    expect(fake.read('nope').status).toBe(404)
  })

  it('asks again after the setting was switched off and on', () => {
    const fake = server()
    fake.confirm([])
    expect(fake.read().body).toMatchObject({ confirmed: true })
    fake.save(false)
    fake.save(true)
    expect(fake.read().body).toMatchObject({ confirmed: false, remove: FAKE_CLEAN_UP_REMOVE })
  })
})
