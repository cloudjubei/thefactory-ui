import { DEFAULT_PROCESS_MANAGER_SETTINGS } from 'thefactory-tools/constants'
import { FAKE_GROUP_ID, FAKE_GROUPS } from './fixtures/projects'
import { describe, expect, it, vi } from 'vitest'
import { sdkOperations } from '../headless/utils/testUtils/sdkContract'
import { FakeBackendSocket } from './FakeBackendSocket'
import {
  FAKE_BACKEND_HAND_WRITTEN_ROUTES,
  FAKE_CHAT_ATTACHMENT_REFUSED,
  FAKE_CHAT_RECORDING_REFUSED_CODE,
} from './fakeBackendConstants'
import { fakeBackendRoutes } from './fakeBackendRoutes'
import { answerFakeRequest, matchFakeRoute } from './fakeBackendUtils'
import { FAKE_CHATS } from './fixtures/chats'
import {
  FAKE_FORKED_FROM_TEMPLATE_ID,
  FAKE_FORKED_TEMPLATE_PROVENANCE_COMMIT,
  FAKE_FORKED_TEMPLATE_UPSTREAM_COMMIT,
  FAKE_PROJECT_ID,
} from './fixtures/projects'
import { FAKE_RUN_THROUGH_RUN_ID } from './fixtures/runThroughRun'
import {
  FAKE_NEW_PROJECT,
  FAKE_NEW_PROJECT_FAILED_GROUP_RUN,
  FAKE_NEW_PROJECT_GROUP_RUN,
  FAKE_NEW_PROJECT_PLAN,
} from './fixtures/groupNewProject'
import {
  FAKE_GROUP_LAUNCH_VALUES,
  FAKE_GROUP_LEGS_RUN_ID,
  FAKE_GROUP_PROCESS_RUN_ID,
} from './fixtures/groupProcessLaunch'
import { EMPTY_STORY, QUEUE_STORIES, STORY } from './fixtures/stories'
import { FAKE_VARIANT_RUN_ID } from './fixtures/variantRun'

const TOKEN = 'fake-token'
const FAKE_BACKEND_ROUTES = fakeBackendRoutes()

const get = (pathname: string, search = '') =>
  answerFakeRequest(
    {
      method: 'GET',
      pathname,
      query: new URLSearchParams(search),
      authorization: `Bearer ${TOKEN}`,
      body: undefined,
    },
    { routes: FAKE_BACKEND_ROUTES, token: TOKEN },
  )

const post = (pathname: string, body: unknown) =>
  answerFakeRequest(
    {
      method: 'POST',
      pathname,
      query: new URLSearchParams(),
      authorization: `Bearer ${TOKEN}`,
      body,
    },
    { routes: FAKE_BACKEND_ROUTES, token: TOKEN },
  )

const patch = (pathname: string, body: unknown) =>
  answerFakeRequest(
    {
      method: 'PATCH',
      pathname,
      query: new URLSearchParams(),
      authorization: `Bearer ${TOKEN}`,
      body,
    },
    { routes: FAKE_BACKEND_ROUTES, token: TOKEN },
  )

describe('fakeBackendRoutes', () => {
  it('holds only operations the generated client knows, on their own method', () => {
    const operations = sdkOperations()
    const unknown = FAKE_BACKEND_ROUTES.map((route) => `${route.method} ${route.path}`).filter(
      (route) =>
        route !== 'GET /health/startup' &&
        !FAKE_BACKEND_HAND_WRITTEN_ROUTES.includes(route) &&
        !operations.has(route),
    )
    expect(unknown).toEqual([])
  })

  it('names as hand-written only routes the generated client does not know, each one served', () => {
    const operations = sdkOperations()
    const served = new Set(FAKE_BACKEND_ROUTES.map((route) => `${route.method} ${route.path}`))
    expect(FAKE_BACKEND_HAND_WRITTEN_ROUTES.filter((route) => operations.has(route))).toEqual([])
    expect(FAKE_BACKEND_HAND_WRITTEN_ROUTES.filter((route) => !served.has(route))).toEqual([])
  })

  it('walks a browser beside a chat through its routes, refusing as the backend does', () => {
    const socket = new FakeBackendSocket()
    const sent = vi.fn()
    socket.onSend(sent)
    const routes = fakeBackendRoutes(socket)
    const context = JSON.stringify({ type: 'PROJECT_TOPIC', projectId: 'acme', topicId: 't1' })
    const answer = (method: string, pathname: string, body?: unknown, search = { context }) =>
      answerFakeRequest(
        {
          method,
          pathname,
          query: new URLSearchParams(search),
          authorization: `Bearer ${TOKEN}`,
          body,
        },
        { routes, token: TOKEN },
      )
    const base = '/api/v1/projects/acme/remote-browser/sessions'
    expect(answer('GET', base)).toEqual({ status: 200, body: [] })
    const opened = answer('POST', base, { url: 'https://example.com' })
    expect(opened.body).toMatchObject({ url: 'https://example.com', holder: { kind: 'person' } })
    const id = (opened.body as { sessionId: string }).sessionId
    expect(
      answer('POST', `${base}/${id}/input`, { kind: 'scroll', x: 0, y: 0, deltaX: 0, deltaY: 1 })
        .body,
    ).toMatchObject({ ok: true })
    expect(answer('POST', `${base}/${id}/resize`, { width: 400, height: 300 }).body).toMatchObject({
      ok: true,
    })
    expect(answer('POST', `${base}/${id}/pick`, { x: 1, y: 299 }).body).toMatchObject({ ok: false })
    expect(
      answer('POST', `${base}/${id}/mark`, { x: 1, y: 2, width: 30, height: 40 }).body,
    ).toMatchObject({
      target: { kind: 'area' },
    })
    expect(answer('DELETE', `${base}/${id}`)).toEqual({ status: 200, body: { closed: true } })
    expect(sent).toHaveBeenCalledWith(expect.objectContaining({ event: 'remoteBrowser:ended' }))
    expect(answer('DELETE', `${base}/${id}`).status).toBe(404)
    expect(answer('POST', `${base}/${id}/input`, {}).status).toBe(404)
    expect(answer('POST', `${base}/${id}/resize`, { width: 1, height: 1 }).status).toBe(404)
    expect(answer('POST', `${base}/${id}/pick`, { x: 1, y: 1 }).status).toBe(404)
    expect(answer('POST', `${base}/${id}/mark`, { x: 1, y: 1, width: 1, height: 1 }).status).toBe(
      404,
    )
    expect(answer('GET', base, undefined, { context: '' }).status).toBe(400)
    expect(answer('POST', base, { url: 'https://example.com' }, { context: 'x' }).status).toBe(400)
  })

  it('records a browser beside a chat, keeping its clip with the pages visited, and asks before a local address', () => {
    const socket = new FakeBackendSocket()
    const sent = vi.fn()
    socket.onSend(sent)
    const routes = fakeBackendRoutes(socket)
    const chat = { type: 'PROJECT_TOPIC', projectId: 'acme', topicId: 't1' }
    const context = JSON.stringify(chat)
    const answer = (method: string, pathname: string, body?: unknown) =>
      answerFakeRequest(
        {
          method,
          pathname,
          query: new URLSearchParams({ context }),
          authorization: `Bearer ${TOKEN}`,
          body,
        },
        { routes, token: TOKEN },
      )
    const base = '/api/v1/projects/acme/remote-browser'
    const local = answer('POST', `${base}/sessions`, { url: 'http://192.168.1.20:8080/' })
    expect(local).toMatchObject({
      status: 400,
      body: { code: 'localAddress', host: '192.168.1.20:8080' },
    })
    expect(answer('POST', `${base}/allowed-hosts`, { host: '192.168.1.20:8080' }).body).toEqual({
      hosts: ['192.168.1.20:8080'],
    })
    const opened = answer('POST', `${base}/sessions`, { url: 'http://192.168.1.20:8080/' })
    expect(opened.status).toBe(200)
    const id = (opened.body as { sessionId: string }).sessionId
    const started = answer('POST', `${base}/sessions/${id}/recording/start`, { client: 'web' })
    expect(started.body).toMatchObject({ sessionId: id, maxSec: 600 })
    expect(answer('POST', `${base}/sessions/${id}/recording/start`, {}).status).toBe(409)
    expect(sent).toHaveBeenCalledWith(
      expect.objectContaining({
        event: 'remoteBrowser:recording',
        data: expect.objectContaining({ sessionId: id, state: 'recording' }),
      }),
    )
    const stopped = answer('POST', `${base}/sessions/${id}/recording/stop`)
    const value = stopped.body as {
      file: string
      ref: { source: { kind: string; title?: string }; streams: string[] }
      pages: unknown[]
    }
    expect(stopped.status).toBe(200)
    expect(value.ref).toMatchObject({
      clip: value.file,
      streams: ['video', 'pages'],
      ticked: ['video', 'pages'],
      source: { kind: 'browser', sessionId: id },
    })
    expect(answer('POST', `${base}/sessions/${id}/recording/stop`).status).toBe(404)
    const media = answerFakeRequest(
      {
        method: 'POST',
        pathname: '/api/v1/chat-attachments/media-url',
        query: new URLSearchParams(),
        authorization: `Bearer ${TOKEN}`,
        body: { context: chat, path: value.file },
      },
      { routes, token: TOKEN },
    )
    expect(media.status).toBe(200)
    expect((media.body as { pagesVisited: unknown[] }).pagesVisited).toEqual(value.pages)
  })

  it('walks a deployment through its routes, refusing as the backend does', () => {
    const answer = (method: string, pathname: string, body?: unknown) =>
      answerFakeRequest(
        { method, pathname, query: new URLSearchParams(), authorization: `Bearer ${TOKEN}`, body },
        { routes: FAKE_BACKEND_ROUTES, token: TOKEN },
      )
    const started = answer('POST', '/api/v1/projects/thefactory-overseer-web/deployments', {})
    expect(started.body).toMatchObject({ status: 'failed' })
    const retried = answer(
      'POST',
      `/api/v1/deployments/${(started.body as { id: string }).id}/retry`,
      { stepId: 'deploy' },
    )
    expect(retried.body).toMatchObject({ status: 'succeeded' })
    const amplify = answer('POST', '/api/v1/projects/overseer-local/deployments', {})
    expect(amplify).toMatchObject({ status: 409, body: { signIn: { provider: 'aws' } } })
    expect(
      answer('POST', '/api/v1/projects/overseer-local/deployments/sign-in-check', {}).body,
    ).toMatchObject({ signIn: { provider: 'aws' } })
    expect(
      answer('POST', '/api/v1/groups/x/deployments/sign-in-check', {
        projects: [{ projectId: 'thefactory-tools' }],
      }).body,
    ).toEqual({ signIn: null })
    expect(answer('POST', '/api/v1/groups/x/deployments/sign-in-check', {}).body).toEqual({
      signIn: null,
    })
    const id = (started.body as { id: string }).id
    expect(answer('GET', `/api/v1/deployments/${id}`).status).toBe(200)
    expect(answer('GET', `/api/v1/deployments/${id}/steps/deploy/log`).body).toMatchObject({
      attempt: 2,
    })
    expect(answer('GET', '/api/v1/deployments/missing').status).toBe(404)
    expect(answer('POST', `/api/v1/deployments/${id}/stop`, {})).toEqual({
      status: 409,
      body: { error: 'That deployment has already ended.' },
    })
    expect(
      answer('PUT', '/api/v1/projects/thefactory-ui/deployment-recipe', { steps: [] }),
    ).toEqual({
      status: 400,
      body: { error: 'A deployment recipe needs at least one step.' },
    })
  })

  it('walks a goal loop through its routes, scene to scene', () => {
    const routes = fakeBackendRoutes()
    const answer = (method: string, pathname: string, body?: unknown, search = '') =>
      answerFakeRequest(
        {
          method,
          pathname,
          query: new URLSearchParams(search),
          authorization: `Bearer ${TOKEN}`,
          body,
        },
        { routes, token: TOKEN },
      )
    const project = `/api/v1/projects/${FAKE_PROJECT_ID}`
    const read = () =>
      (answer('GET', `${project}/goal-loop`).body as { loop: Record<string, unknown> }).loop
    const act = (action: string, body: object = {}) =>
      answer('POST', `/api/v1/goal-loops/${String(read().id)}/${action}`, {
        ...body,
        decidedVia: 'web',
      })
    const show = (scene: string) => answer('POST', '/api/v1/fake/goal-loop-scene', { scene })

    const { signOff } = read().waits as {
      signOff: { confirmation: { devSha: string; commit: string } }
    }
    const { devSha, commit } = signOff.confirmation
    const diff = answer('POST', `${project}/git/diff-summary`, { baseRef: devSha, headRef: commit })
    expect(diff.body).toMatchObject({ baseRef: devSha, headRef: commit })
    expect(
      answer('POST', `${project}/git/diff-summary`, { baseRef: 'a', headRef: 'b' }).status,
    ).toBe(404)
    expect(act('look').status).toBe(200)
    expect(act('sign-off', { choice: 'approve', commit }).status).toBe(200)
    expect(read()).toMatchObject({ state: 'working', live: { runId: 'fake-goal-round-16' } })
    const runs = answer('GET', '/api/v1/process-runs', undefined, `projectId=${FAKE_PROJECT_ID}`)
    expect((runs.body as { id: string }[]).map((run) => run.id)).toContain('fake-goal-round-16')
    expect(answer('GET', '/api/v1/process-runs/fake-goal-round-16').status).toBe(200)
    expect(act('stop').status).toBe(200)
    expect(act('stop').status).toBe(409)
    expect(act('revive').status).toBe(200)
    expect(show('budget').status).toBe(200)
    expect(act('budget', { byUsd: 250 }).status).toBe(200)
    expect(show('host-fault').status).toBe(200)
    expect(act('go-on').status).toBe(200)
    expect(show('agents').status).toBe(200)
    const lastRead = read().agents
    expect(act('agents/try-again', { agentAt: 0, lastRead }).status).toBe(200)
    const agents = [{ runner: 'cli', cliTool: 'cursor-agent', cliModel: 'auto' }]
    expect(act('agents', { agents, lastRead })).toMatchObject({
      status: 400,
      body: { agentAt: 0, error: expect.stringContaining('Agent 1 of the list: auto') },
    })
    expect(act('agents', { agents: [{ runner: 'api' }], lastRead }).status).toBe(200)
    expect(show('none').status).toBe(200)
    expect(read()).toBeUndefined()
    expect(
      answer('POST', '/api/v1/goal-loops', {
        projectId: FAKE_PROJECT_ID,
        goalId: 'fake-goal-breaks',
        agents: [{ runner: 'api' }],
        spendCapUsd: 250,
        decidedVia: 'web',
      }).status,
    ).toBe(200)
    expect(answer('GET', '/api/v1/fake/goal-loop-scene').body).toMatchObject({ scene: 'none' })
    expect(show('x').status).toBe(404)
  })

  it('lists each route once', () => {
    const routes = FAKE_BACKEND_ROUTES.map((route) => `${route.method} ${route.path}`)
    expect(routes).toEqual([...new Set(routes)])
  })

  it('leaves only the routes the real backend leaves open without a token', () => {
    const open = FAKE_BACKEND_ROUTES.filter((route) => route.isPublic).map((route) => route.path)
    expect(open.sort()).toEqual(['/health', '/health/startup'])
  })

  it('answers a run of variants, and what it filed by run', () => {
    const run = get(`/api/v1/process-runs/${FAKE_VARIANT_RUN_ID}`)
    expect(run.status).toBe(200)
    const evidence = get(`/api/v1/process-runs/${FAKE_VARIANT_RUN_ID}/evidence`)
    expect((evidence.body as { groups: unknown[] }).groups).toHaveLength(4)
    expect(get('/api/v1/process-runs/other/evidence').body).toEqual({ runId: 'other', groups: [] })
  })

  it('resolves an item a run filed, as a chip or the evidence page asks for it', () => {
    const evidence = get(`/api/v1/process-runs/${FAKE_VARIANT_RUN_ID}/evidence`).body as {
      groups: { evidence: { id: string }[] }[]
    }
    const filedId = evidence.groups[1]!.evidence[0]!.id
    const { status, body } = get(
      '/api/v1/review-evidence/resolve',
      `projectId=${FAKE_PROJECT_ID}&evidenceId=${filedId}&at=90`,
    )
    expect(status).toBe(200)
    expect(body).toMatchObject({
      evidenceId: filedId,
      reference: `&${FAKE_PROJECT_ID}/evidence/${filedId}@90`,
      media: { kind: 'video', url: expect.stringMatching(/^data:video\//) },
    })
  })

  it('refuses a target that is not one, and answers an item never filed as gone', () => {
    const resolve = (search: string) => get('/api/v1/review-evidence/resolve', search).status
    expect(resolve(`projectId=${FAKE_PROJECT_ID}`)).toBe(400)
    expect(resolve('reference=%23thefactory-tools/story-1')).toBe(400)
    expect(resolve(`projectId=${FAKE_PROJECT_ID}&evidenceId=gone`)).toBe(404)
    expect(
      resolve(`reference=%26${FAKE_PROJECT_ID}/evidence/0b6f5a52-6c1e-4d0c-9a51-3f2f6a1d9e10`),
    ).toBe(404)
  })

  it('reads a group’s launch form where the run starts, and starts it in the group', () => {
    const group = { kind: 'group', groupId: 'g1' }
    const form = post('/api/v1/process-runs/preview', {
      scope: group,
      processId: 'survey-group',
      inputValues: FAKE_GROUP_LAUNCH_VALUES,
    })
    expect(form.status).toBe(200)
    expect(form.body).toMatchObject({ proposal: { name: 'Survey the group' } })
    expect((form.body as { problem?: string }).problem).toBeUndefined()
    expect(
      (
        post('/api/v1/process-runs/preview', { scope: group, processId: 'survey-group' }).body as {
          problem?: string
        }
      ).problem,
    ).toBeDefined()
    const started = post('/api/v1/process-runs', {
      scope: group,
      processId: 'survey-group',
      inputValues: FAKE_GROUP_LAUNCH_VALUES,
    })
    expect(started.body).toMatchObject({ id: FAKE_GROUP_PROCESS_RUN_ID, scope: group })
    expect((started.body as { projectId?: string }).projectId).toBeUndefined()
    expect(get(`/api/v1/process-runs/${FAKE_GROUP_PROCESS_RUN_ID}`).status).toBe(200)
  })

  it('names the step a group cannot run, and refuses to start it', () => {
    const launch = {
      scope: { kind: 'group', groupId: 'g1' },
      processId: 'fix-across',
      inputValues: FAKE_GROUP_LAUNCH_VALUES,
    }
    expect(post('/api/v1/process-runs/preview', launch).body).toMatchObject({
      problem:
        'Process "Fix across projects" cannot run for a group: step "Build the fix" works in a project\'s checkout. A group\'s run changes code only through a nested process step, run as one leg per member project.',
    })
    expect(post('/api/v1/process-runs', launch).status).toBe(400)
    expect(post('/api/v1/process-runs/preview', { ...launch, processId: 'gone' }).status).toBe(404)
  })

  it('names the steps a group runs as legs, with a group story picked or for its planner to write', () => {
    const launch = {
      scope: { kind: 'group', groupId: 'g1' },
      processId: 'build-across',
      inputValues: FAKE_GROUP_LAUNCH_VALUES,
    }
    const form = post('/api/v1/process-runs/preview', launch).body as {
      legSteps?: string[]
      problem?: string
    }
    expect(form.legSteps).toEqual(['Build in each project'])
    expect(form.problem).toBeUndefined()
    expect(post('/api/v1/process-runs', launch).status).toBe(200)
    const picked = { ...launch, groupStoryId: 'group-story-1' }
    expect(
      (post('/api/v1/process-runs/preview', picked).body as { problem?: string }).problem,
    ).toBeUndefined()
    expect(post('/api/v1/process-runs', picked).status).toBe(200)
  })

  it('stops a group’s run with no group story on its legs step, and goes on once one is attached', () => {
    const run = get(`/api/v1/process-runs/${FAKE_GROUP_LEGS_RUN_ID}`).body as {
      status: string
      park?: { stepId: string }
    }
    expect(run).toMatchObject({ status: 'parked', park: { stepId: 'build' } })
    const attached = post(`/api/v1/process-runs/${FAKE_GROUP_LEGS_RUN_ID}/group-story`, {
      groupStoryId: 'group-story-1',
      decidedVia: 'web',
    })
    expect(attached.body).toMatchObject({ status: 'running', groupStoryId: 'group-story-1' })
    expect(
      post(`/api/v1/process-runs/${FAKE_GROUP_LEGS_RUN_ID}/group-story`, {
        groupStoryId: 'gone',
        decidedVia: 'web',
      }).status,
    ).toBe(400)
    expect(
      post('/api/v1/process-runs/other/group-story', { groupStoryId: 'group-story-1' }).status,
    ).toBe(404)
  })

  it('keeps a project’s launch on the variant form it always read', () => {
    const launch = { scope: { kind: 'project', projectId: FAKE_PROJECT_ID }, processId: 'x' }
    expect(post('/api/v1/process-runs/preview', launch).body).toMatchObject({
      proposal: { processId: 'try-variants' },
    })
    expect(post('/api/v1/process-runs', launch).body).toMatchObject({ id: FAKE_VARIANT_RUN_ID })
  })

  it('lists a group’s own processes for the group alone, over the shared library', () => {
    const ids = (search: string) =>
      (get('/api/v1/processes', search).body as { id: string }[]).map((one) => one.id)
    expect(ids('groupId=g1')).toEqual(
      expect.arrayContaining(['survey-group', 'fix-across', 'try-variants']),
    )
    expect(ids('')).not.toContain('survey-group')
    expect(ids(`projectId=${FAKE_PROJECT_ID}`)).not.toContain('survey-group')
  })

  it('answers a tester’s run-through, and the issues it flagged by run', () => {
    expect(get(`/api/v1/process-runs/${FAKE_RUN_THROUGH_RUN_ID}`).status).toBe(200)
    const evidence = get(`/api/v1/process-runs/${FAKE_RUN_THROUGH_RUN_ID}/evidence`).body as {
      groups: { evidence: { issue?: { severity: string } }[] }[]
    }
    const severities = evidence.groups[0]!.evidence.flatMap((ref) =>
      ref.issue ? [ref.issue.severity] : [],
    )
    expect(severities).toEqual(['blocker', 'major', 'minor'])
  })

  it('goes over the run-through’s issues: answers each, then makes the story and closes the run', () => {
    const routes = fakeBackendRoutes()
    const on = (method: 'GET' | 'POST', pathname: string, body?: unknown) =>
      answerFakeRequest(
        { method, pathname, query: new URLSearchParams(), authorization: `Bearer ${TOKEN}`, body },
        { routes, token: TOKEN },
      )
    const run = `/api/v1/process-runs/${FAKE_RUN_THROUGH_RUN_ID}`
    const issueIds = (
      on('GET', `${run}/evidence`).body as {
        groups: { evidence: { id: string; issue?: unknown }[] }[]
      }
    ).groups[0]!.evidence.flatMap((ref) => (ref.issue ? [ref.id] : []))
    expect(on('POST', `${run}/issues/finish`, { decidedVia: 'web' }).status).toBe(400)
    expect(on('POST', `${run}/issues/nope/answer`, { answer: 'fix' }).status).toBe(404)
    expect(
      on('POST', '/api/v1/process-runs/other/issues/finish', { decidedVia: 'web' }).status,
    ).toBe(404)
    for (const [index, issueId] of issueIds.entries()) {
      const answered = on('POST', `${run}/issues/${issueId}/answer`, {
        answer: index === 0 ? 'not-an-issue' : 'fix',
      })
      expect(answered.status).toBe(200)
    }
    const finished = on('POST', `${run}/issues/finish`, { decidedVia: 'web' })
    expect(finished.body).toMatchObject({
      status: 'succeeded',
      issueReview: { fixes: 2, notIssues: 1 },
    })
    const storyId = (finished.body as { issueReview: { storyId: string } }).issueReview.storyId
    expect(on('GET', run).body).toMatchObject({ status: 'succeeded' })
    expect(on('GET', `/api/v1/projects/${FAKE_PROJECT_ID}/stories/${storyId}`).status).toBe(200)
    expect(get(run).body).toMatchObject({ status: 'parked' })
    expect(get(`/api/v1/projects/${FAKE_PROJECT_ID}/stories/${storyId}`).status).toBe(404)
  })

  it('lists a project’s evidence by run, so a chip reads what an issue says', () => {
    const listed = (search: string, projectId = FAKE_PROJECT_ID) =>
      get(`/api/v1/projects/${projectId}/review-evidence`, search)
    const { status, body } = listed(`runId=${FAKE_RUN_THROUGH_RUN_ID}`)
    expect(status).toBe(200)
    expect(
      (body as { issue?: { happened: string } }[]).map((ref) => ref.issue?.happened),
    ).toContain('Tapping Create account left the form as it was, with no message.')
    expect(listed('', 'no-such-project').status).toBe(404)
  })

  it('resolves every evidence reference a stored chat cites: a screenshot, an issue and a moment', () => {
    const cited = FAKE_CHATS.flatMap((chat) => chat.messages ?? []).flatMap((message) => [
      ...String(message.content).matchAll(/`(&[^`]+\/evidence\/[^`]+)`/g),
    ])
    const resolved = cited.map(([, reference]) =>
      get('/api/v1/review-evidence/resolve', `reference=${encodeURIComponent(reference!)}`),
    )
    expect(resolved.map(({ status }) => status)).toEqual(cited.map(() => 200))
    const items = resolved.map(
      ({ body }) => body as { kind: string; severity?: string; at?: number },
    )
    expect(items.some((item) => item.kind === 'screenshot' && !item.severity)).toBe(true)
    expect(items.some((item) => item.severity)).toBe(true)
    expect(items.some((item) => item.kind === 'recording' && item.at !== undefined)).toBe(true)
  })

  it('offers the process that starts from a form', () => {
    const ids = (get('/api/v1/processes').body as { id: string }[]).map((p) => p.id)
    expect(ids).toContain('try-variants')
  })

  it('answers the image check every client runs at start-up', () => {
    const { status, body } = post('/api/v1/cli-images/check', {})
    expect(status).toBe(200)
    expect(body).toEqual(get('/api/v1/cli-images').body)
  })

  it('answers the new-item counts every client reads, one per connection it lists', () => {
    const { status, body } = get('/api/v1/provider-connections/new-items')
    expect(status).toBe(200)
    const listed = get('/api/v1/provider-connections').body as { id: string }[]
    expect((body as { connectionId: string }[]).map((c) => c.connectionId)).toEqual(
      listed.map((c) => c.id),
    )
  })

  it('lists a ticket connection with new tickets, so the badge can be shown', () => {
    const [connection] = get('/api/v1/provider-connections').body as {
      id: string
      provider: string
    }[]
    expect(connection?.provider).toBe('jira')
    const [counts] = get('/api/v1/provider-connections/new-items').body as { newCount: number }[]
    expect(counts?.newCount).toBeGreaterThan(1)
  })

  it('lists the connection’s assigned tickets, and 404s another connection’s', () => {
    const [connection] = get('/api/v1/provider-connections').body as { id: string }[]
    const { status, body } = get(`/api/v1/provider-connections/${connection!.id}/assigned-items`)
    expect(status).toBe(200)
    expect((body as unknown[]).length).toBeGreaterThan(1)
    expect(get('/api/v1/provider-connections/other/assigned-items').status).toBe(404)
  })

  it('clears the new tickets once the listed ones are marked seen, on that table only', () => {
    const routes = fakeBackendRoutes()
    const on = (method: 'GET' | 'POST', pathname: string, body?: unknown) =>
      answerFakeRequest(
        {
          method,
          pathname,
          query: new URLSearchParams(),
          authorization: `Bearer ${TOKEN}`,
          body,
        },
        { routes, token: TOKEN },
      )
    const [counts] = on('GET', '/api/v1/provider-connections/new-items').body as {
      connectionId: string
      identityEpoch: string
    }[]
    const items = on('GET', `/api/v1/provider-connections/${counts!.connectionId}/assigned-items`)
      .body as {
      provider: string
      externalId: string
      sourceTenant?: string
      sourceItemId?: string
    }[]
    const seen = on('POST', `/api/v1/provider-connections/${counts!.connectionId}/seen`, {
      identityEpoch: counts!.identityEpoch,
      items: items.map(({ provider, externalId, sourceTenant, sourceItemId }) => ({
        provider,
        externalId,
        sourceTenant,
        sourceItemId,
      })),
    })
    expect(seen.status).toBe(200)
    expect(seen.body).toMatchObject({ connectionId: counts!.connectionId, newCount: 0 })
    expect(on('GET', '/api/v1/provider-connections/new-items').body).toMatchObject([
      { newCount: 0 },
    ])
    expect(
      (get('/api/v1/provider-connections/new-items').body as { newCount: number }[])[0]?.newCount,
    ).toBeGreaterThan(0)
  })

  it('marks nothing seen under an identity the connection does not have', () => {
    const [connection] = get('/api/v1/provider-connections').body as { id: string }[]
    const refused = post(`/api/v1/provider-connections/${connection!.id}/seen`, {
      identityEpoch: 'stale',
      items: [],
    })
    expect(refused.status).toBe(404)
  })

  it('lists the group recording its work at sign-off, and a project leaving that to its group', () => {
    const groups = get('/api/v1/projects-groups').body as { capabilities?: unknown }[]
    expect(groups[0]?.capabilities).toEqual({ signOffRecording: true })
    const projects = get('/api/v1/projects').body as {
      id: string
      metadata?: { capabilities?: unknown }
    }[]
    expect(projects.find((p) => p.id === FAKE_PROJECT_ID)?.metadata?.capabilities).toBeUndefined()
  })

  it('switches which of a group’s projects are reference only, and lists the group with them', () => {
    const at = `/api/v1/projects-groups/${FAKE_GROUP_ID}`
    const listed = () =>
      (get('/api/v1/projects-groups').body as { referenceOnlyProjects?: string[] }[])[0]
        ?.referenceOnlyProjects
    expect(listed()).toEqual(['thefactory-overseer-mobile'])
    expect(patch(at, { referenceOnlyProjects: ['thefactory-ui'] }).status).toBe(200)
    expect(listed()).toEqual(['thefactory-ui'])
    expect(patch(at, { referenceOnlyProjects: ['wargames'] }).status).toBe(400)
    expect(patch('/api/v1/projects-groups/nope', { referenceOnlyProjects: [] }).status).toBe(404)
    patch(at, { referenceOnlyProjects: ['thefactory-overseer-mobile'] })
    expect(listed()).toEqual(['thefactory-overseer-mobile'])
  })

  it('answers the run list with the project asked for only', () => {
    const { body } = get('/api/v1/process-runs', 'projectId=overseer-local')
    expect(body).toEqual([])
  })

  it('lists a run for its home project, for a further project and for its group', () => {
    const ids = (search: string) =>
      (get('/api/v1/process-runs', search).body as { id: string }[]).map((run) => run.id)
    expect(ids('projectId=thefactory-backend')).toEqual(['run-review-ticket'])
    expect(ids('rootOnly=true&projectId=thefactory-ui')).toEqual([
      'run-ui-request',
      'run-review-ticket',
    ])
    expect(ids('groupId=overseer')).toEqual(['run-review-ticket'])
    expect(ids('groupId=another-group')).toEqual([])
    expect(ids('groupId=overseer&projectIds=overseer-local')).toEqual([])
    expect(ids('rootOnly=true&projectIds=thefactory-tools&orGroupId=overseer')).toEqual([
      'run-story',
      'run-review-ticket',
    ])
    expect(ids('projectIds=overseer-local&orGroupId=overseer&status=parked')).toEqual([])
  })

  it('leaves a child run out of a root-only list', () => {
    const { body } = get('/api/v1/process-runs', 'rootOnly=true&projectId=thefactory-tools')
    expect((body as { id: string }[]).map((run) => run.id)).toEqual(['run-story'])
  })

  it('keeps a child run in a list that does not ask for roots only', () => {
    const { body } = get('/api/v1/process-runs', 'projectId=thefactory-tools')
    expect((body as { id: string }[]).map((run) => run.id)).toEqual(['run-story', 'run-feature'])
  })

  it('answers a group’s dependency map, and 404s another group’s', () => {
    const map = get('/api/v1/projects-groups/overseer/constellation')
    expect((map.body as { projects: unknown[] }).projects).toHaveLength(6)
    expect(get('/api/v1/projects-groups/nothing/constellation').status).toBe(404)
  })

  it('lists a project’s MCP servers, its own and the ones its group gives it', () => {
    const { status, body } = get('/api/v1/projects/thefactory-tools/mcp-servers')
    expect(status).toBe(200)
    const rows = body as { id: string; source: string; groupId?: string }[]
    expect(rows.map((row) => row.source).sort()).toEqual(['group', 'project'])
    expect(rows.find((row) => row.source === 'group')?.groupId).toBe('overseer')
  })

  it('gives another member of the group the group’s servers alone, and a project outside it none', () => {
    const member = get('/api/v1/projects/thefactory-backend/mcp-servers').body
    expect((member as { source: string }[]).map((row) => row.source)).toEqual(['group'])
    expect(get('/api/v1/projects/wargames/mcp-servers')).toEqual({ status: 200, body: [] })
    expect(get('/api/v1/projects/wargames/mcp-servers/status')).toEqual({ status: 200, body: [] })
  })

  it('answers how each MCP server a project lists stands, one standing per server', () => {
    const rows = get('/api/v1/projects/thefactory-tools/mcp-servers').body as { id: string }[]
    const { status, body } = get('/api/v1/projects/thefactory-tools/mcp-servers/status')
    expect(status).toBe(200)
    const standings = body as { serverId: string; toolCount: number; tools: unknown[] }[]
    expect(standings.map((standing) => standing.serverId)).toEqual(rows.map((row) => row.id))
    for (const standing of standings) expect(standing.tools).toHaveLength(standing.toolCount)
    expect(standings.some((standing) => standing.toolCount > 0)).toBe(true)
  })

  it('lists a group’s MCP servers and how they stand, and 404s another group’s', () => {
    const rows = get('/api/v1/projects-groups/overseer/mcp-servers').body as {
      id: string
      source: string
    }[]
    expect(rows.map((row) => row.source)).toEqual(['group'])
    const standings = get('/api/v1/projects-groups/overseer/mcp-servers/status').body
    expect((standings as { serverId: string }[]).map((standing) => standing.serverId)).toEqual(
      rows.map((row) => row.id),
    )
    expect(get('/api/v1/projects-groups/nothing/mcp-servers').status).toBe(404)
    expect(get('/api/v1/projects-groups/nothing/mcp-servers/status').status).toBe(404)
  })

  it('names no credential of an MCP server', () => {
    const listed = [
      get('/api/v1/projects/thefactory-tools/mcp-servers'),
      get('/api/v1/projects-groups/overseer/mcp-servers'),
    ]
    expect(JSON.stringify(listed)).not.toMatch(/"(apiKey|token|password|secret|refreshToken)":/)
  })

  it('answers a project’s device automation switch as off', () => {
    expect(get('/api/v1/projects/thefactory-tools/device-automation')).toEqual({
      status: 200,
      body: { enabled: false },
    })
  })

  it('offers the AWS sign-in alone, as the fake can finish no other', () => {
    expect(get('/api/v1/provider-connections/oauth/setup')).toEqual({
      status: 200,
      body: { github: false, jira: false, slack: false, aws: true },
    })
  })

  it('signs in to AWS with a code, lists the connection, and signs out, on that table only', () => {
    const routes = fakeBackendRoutes()
    const answer = (method: string, pathname: string, body?: unknown) =>
      answerFakeRequest(
        { method, pathname, query: new URLSearchParams(), authorization: `Bearer ${TOKEN}`, body },
        { routes, token: TOKEN },
      )
    const providers = () =>
      (answer('GET', '/api/v1/provider-connections').body as { provider: string }[]).map(
        (c) => c.provider,
      )
    expect(providers()).toEqual(['jira'])
    const started = answer('POST', '/api/v1/provider-connections/oauth/aws/start', {
      name: 'AWS',
      region: 'eu-west-2',
    }).body as { signInId: string; session: { id: string } }
    const session = `/api/v1/sign-in-sessions/${started.session.id}`
    expect(answer('PUT', `${session}/return-link`, { url: 'overseer://sign-in' }).status).toBe(200)
    expect(answer('PUT', `${session}/return-link`, { url: 'https://example.com' })).toEqual({
      status: 400,
      body: {
        error: 'A return link must be the app’s own: overseer:// or thefactory-overseer://.',
      },
    })
    expect(answer('GET', '/api/v1/sign-in-sessions').body).toEqual({ sessions: [started.session] })
    expect(answer('POST', `${session}/alternative`, {}).status).toBe(200)
    expect(answer('POST', `${session}/answer`, { text: 'ABCD-1234' }).body).toEqual({
      accepted: true,
    })
    expect(
      answer('GET', `/api/v1/provider-connections/oauth/sign-ins/${started.signInId}`).body,
    ).toEqual({ signInId: started.signInId, status: 'signed-in', connectionId: 'conn-aws' })
    expect(providers()).toEqual(['jira', 'aws'])
    expect(get('/api/v1/provider-connections').body).toHaveLength(1)
    expect(answer('DELETE', '/api/v1/provider-connections/conn-aws').status).toBe(200)
    expect(providers()).toEqual(['jira'])
    expect(answer('DELETE', '/api/v1/provider-connections/conn-aws').status).toBe(404)
  })

  it('signs in to AWS from the address its browser came back to, and 404s one no sign-in waits for', () => {
    const routes = fakeBackendRoutes()
    const answer = (method: string, pathname: string, body?: unknown) =>
      answerFakeRequest(
        { method, pathname, query: new URLSearchParams(), authorization: `Bearer ${TOKEN}`, body },
        { routes, token: TOKEN },
      )
    const started = answer('POST', '/api/v1/provider-connections/oauth/aws/start', {
      name: 'AWS',
    }).body as { signInId: string; session: { surface: { url: string } } }
    const state = new URL(started.session.surface.url).searchParams.get('state')
    const address = `http://localhost:5173/sign-in?code=abc&state=${state}`
    expect(answer('POST', '/api/v1/sign-in-returns', { address })).toEqual({
      status: 200,
      body: { outcome: 'signed-in' },
    })
    expect(answer('GET', '/api/v1/sign-in-sessions').body).toEqual({ sessions: [] })
    expect(
      answer('GET', `/api/v1/provider-connections/oauth/sign-ins/${started.signInId}`).body,
    ).toEqual({ signInId: started.signInId, status: 'signed-in', connectionId: 'conn-aws' })
    expect(answer('POST', '/api/v1/sign-in-returns', { address })).toEqual({
      status: 404,
      body: { error: 'No open sign-in has this address’s state.' },
    })
  })

  it('holds a deploy that asks for the AWS sign-in before Retry', () => {
    const { body } = get('/api/v1/deployments/deploy-local-sign-in')
    const run = body as { status: string; steps: Record<string, { attempts: unknown[] }> }
    expect(run.status).toBe('failed')
    expect(run.steps['deploy-main']!.attempts.at(-1)).toMatchObject({ needsSignIn: 'aws' })
  })

  it('answers a CLI run it holds, and 404s one it does not', () => {
    const { status, body } = get('/api/v1/cli-runs/cli-run-reads')
    expect(status).toBe(200)
    expect((body as { status: string }).status).toBe('succeeded')
    expect(get('/api/v1/cli-runs/nothing').status).toBe(404)
  })

  it('narrows the run list by status', () => {
    const { body } = get('/api/v1/process-runs', 'rootOnly=true&status=running')
    expect((body as { id: string }[]).map((run) => run.id)).toEqual([
      'run-story',
      'run-ui-request',
      'run-review-ticket',
    ])
  })

  it('narrows the run list by how a run was left', () => {
    const ids = (search: string) =>
      (get('/api/v1/process-runs', search).body as { id: string }[]).map((run) => run.id)
    expect(ids('ending=unmerged')).toEqual(['run-mobile-unmerged'])
    expect(ids('ending=abandoned')).toEqual(['run-web-abandoned'])
  })

  it('reads several projects at once', () => {
    const { body } = get('/api/v1/process-runs', 'projectIds=wargames&projectIds=thefactory-tools')
    expect((body as unknown[]).length).toBe(2)
  })

  it('leaves out every project a group read does not name', () => {
    expect(get('/api/v1/process-runs', 'projectIds=wargames&projectIds=overseer').body).toEqual([])
  })

  it('narrows runs to a story', () => {
    expect(get('/api/v1/process-runs', 'storyId=nope').body).toEqual([])
  })

  it('answers a story the fixtures do not hold as not found', () => {
    const { status, body } = get('/api/v1/projects/thefactory-tools/stories/nope')
    expect(status).toBe(404)
    expect(body).toMatchObject({ error: expect.stringContaining("'nope'") })
  })

  it('finds a story in its own project only', () => {
    expect(get(`/api/v1/projects/thefactory-backend/stories/${STORY.id}`).status).toBe(404)
  })

  it('answers a run the fixtures do not hold as not found', () => {
    expect(get('/api/v1/process-runs/nope').status).toBe(404)
  })

  it('gives a project with no stories an empty list, not an error', () => {
    expect(get('/api/v1/projects/wargames/stories')).toEqual({ status: 200, body: [] })
  })

  it('searches a group’s members', () => {
    type Members = { members: { projectId: string; result?: unknown; error?: string }[] }
    const found = post('/api/v1/groups/overseer/files/search', { query: 'routes' }).body as Members
    expect(found.members.map((m) => m.projectId)).toEqual(FAKE_GROUPS[0]?.projects)
    expect(found.members.find((m) => m.projectId === 'thefactory-overseer-mobile')?.error).toBe(
      'Project thefactory-overseer-mobile has no checkout here.',
    )
    expect(found.members.find((m) => m.projectId === 'thefactory-backend')?.result).toHaveLength(1)
    expect(found.members.find((m) => m.projectId === 'thefactory-tools')?.result).toEqual([])
    expect(post('/api/v1/groups/overseer/files/search', {}).status).toBe(400)
    expect(post('/api/v1/groups/nope/files/search', { query: 'x' }).status).toBe(404)
  })

  it('reads no log when the screen shows none', () => {
    const { body } = get('/api/v1/projects/thefactory-tools/git/bundle', 'all=true&maxCount=0')
    expect((body as { log: { commits: unknown[] } }).log.commits).toEqual([])
  })

  it('reads the log a screen asks for', () => {
    const { body } = get('/api/v1/projects/thefactory-tools/git/bundle', 'all=true&maxCount=2')
    expect((body as { log: { commits: unknown[] } }).log.commits.length).toBe(2)
  })

  it('narrows cli models to the cli asked for', () => {
    const { body } = get('/api/v1/cli-runs/probe/models', 'cli=codex')
    const { models } = body as { models: { cli: string }[] }
    expect(new Set(models.map(({ cli }) => cli))).toEqual(new Set(['codex']))
  })

  it('answers a costs read with the chat it was asked about', () => {
    const { body } = get('/api/v1/costs/PROJECT-x')
    expect(body).toMatchObject({ chatKey: 'PROJECT-x', totalCostUSD: 0 })
  })

  it('answers the scope and range of usage asked for', () => {
    const { body } = get('/api/v1/usage', 'scope=project:thefactory-tools&range=1y')
    expect(body).toMatchObject({
      scope: { kind: 'project', projectId: 'thefactory-tools' },
      range: '1y',
      bucket: 'month',
      totals: { calls: 0 },
    })
  })

  it('answers the last 24 hours by the hour, and no sign-in with uncovered runs', () => {
    expect(get('/api/v1/usage', 'scope=all&range=1d').body).toMatchObject({
      range: '1d',
      bucket: 'hour',
    })
    expect(get('/api/v1/usage/uncovered-sign-ins').body).toEqual([])
  })

  it('keeps provider billing keys: refused with the provider’s words, saved, read on Usage, removed', () => {
    expect(
      (get('/api/v1/usage', 'scope=all&range=30d').body as { providerBilling: unknown[] })
        .providerBilling,
    ).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: 'none:anthropic', state: 'none' })]),
    )
    const refused = post('/api/v1/usage/provider-billing-keys', {
      provider: 'anthropic',
      key: 'nope',
    })
    expect(refused.status).toBe(422)
    expect(refused.body).toMatchObject({
      error: expect.stringContaining('Anthropic refused this key'),
    })
    expect(
      post('/api/v1/usage/provider-billing-keys', { provider: 'anthropic', key: 'fake-admin-1' })
        .body,
    ).toMatchObject({ id: 'key-anthropic', state: 'saved' })
    expect(
      (get('/api/v1/usage', 'scope=all&range=30d').body as { providerBilling: unknown[] })
        .providerBilling,
    ).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: 'key-anthropic', state: 'saved' })]),
    )
    expect(post('/api/v1/usage/provider-billing-keys/key-anthropic/pull', {}).status).toBe(200)
    expect(get('/api/v1/usage/provider-billing-keys').body).toHaveLength(1)
  })

  it('saves a CLI sign-in’s plan, and a cover writes coveredFrom on it, as the backend does', () => {
    const plan = { presetId: 'ultra', billing: 'subscription', feeMonthlyUSD: 200, paidBy: 'me' }
    const id = 'cli-1'
    expect(patch(`/api/v1/cli-auth-caches/${id}`, { plan }).body).toMatchObject({ id, plan })
    const covered = patch(`/api/v1/cli-auth-caches/${id}`, { coverFrom: '2026-09-01' })
    expect(covered.body).toMatchObject({ id, plan: { ...plan, coveredFrom: '2026-09-01' } })
    expect(get('/api/v1/cli-auth-caches').body).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id, plan: { ...plan, coveredFrom: '2026-09-01' } }),
      ]),
    )
    expect(patch('/api/v1/cli-auth-caches/nope', { coverFrom: '2026-09-01' }).status).toBe(404)
  })

  it('refuses a chat read with no context', () => {
    expect(post('/api/v1/chats/get', {}).status).toBe(404)
  })

  it('keeps an app note on the message a chat send stored', () => {
    const context = {
      type: 'PROJECT_TOPIC',
      projectId: 'thefactory-tools',
      topicId: 'route-note',
    }
    const note = {
      id: 'app-note-1',
      projectId: 'thefactory-tools',
      comment: 'Make the renewal date easier to find.',
      targets: [
        {
          kind: 'element',
          selector: '#renewal',
          outerHtml: '<p id="renewal">Renews November 20</p>',
        },
      ],
    }
    const message = { role: 'user', content: 'Look at the renewal date.', appNotes: [note] }
    expect(post('/api/v1/chats/messages', { context, messages: [message] }).status).toBe(200)
    const stored = post('/api/v1/chats/get', { context }).body as {
      messages: { content: string; appNotes?: unknown[] }[]
    }
    expect(stored.messages.at(-1)).toMatchObject({ content: message.content, appNotes: [note] })
    expect(
      post('/api/v1/completions/send-with-tools', {
        request: { chatContext: context, llmConfig: { model: 'm', provider: 'anthropic' } },
        settings: {},
      }).body,
    ).toEqual({ resultType: 'success', results: [] })
    const cli = {
      type: 'PROJECT_TOPIC',
      projectId: 'thefactory-tools',
      topicId: 'route-note-cli',
    }
    expect(
      post('/api/v1/completions/send-chat-with-cli', { chatContext: cli, message }).status,
    ).toBe(200)
    const cliChat = post('/api/v1/chats/get', { context: cli }).body as {
      messages: { appNotes?: unknown[] }[]
    }
    expect(cliChat.messages.at(-1)?.appNotes).toEqual([note])
  })

  it('answers the summary of a stored chat', () => {
    const context = { type: 'PROJECT', projectId: 'thefactory-tools' }
    expect(post('/api/v1/chats/summary', { context }).body).toMatchObject({ messageCount: 4 })
  })

  it('answers a summary of a chat never stored as not found, as a client drops it', () => {
    const context = { type: 'PROJECT', projectId: 'wargames' }
    expect(post('/api/v1/chats/summary', { context }).status).toBe(404)
  })

  it('tells a literal path from a parameter, as the run actions sit beside a run id', () => {
    const match = matchFakeRoute(FAKE_BACKEND_ROUTES, 'GET', '/api/v1/cli-runs/summaries')
    expect(match?.route.path).toBe('/api/v1/cli-runs/summaries')
  })

  it('offers two chat contexts different rows over the route', () => {
    const rows = (search: string) => get('/api/v1/tools/chat-catalog', search).body
    expect(rows('type=PROJECT&projectId=p1')).not.toEqual(rows('type=GENERAL'))
  })

  it('answers a catalogue read with no chat with the transport alone', () => {
    const { body } = get('/api/v1/tools/chat-catalog', 'runner=cli')
    expect((body as { name: string }[]).map((row) => row.name)).toContain('spawnAgent')
    expect((body as { name: string }[]).map((row) => row.name)).not.toContain('sendChatMessage')
  })

  it('shows template updates available for a forked project behind the catalog tip', () => {
    const { status, body } = get(
      `/api/v1/projects/${FAKE_FORKED_FROM_TEMPLATE_ID}/template-updates`,
    )
    expect(status).toBe(200)
    expect(body).toEqual({
      available: true,
      status: 'updates-available',
      provenance: {
        templateId: 'investment-planner',
        commit: FAKE_FORKED_TEMPLATE_PROVENANCE_COMMIT,
      },
      upstreamCommit: FAKE_FORKED_TEMPLATE_UPSTREAM_COMMIT,
    })
  })

  it('reports not-from-template when the project has no provenance', () => {
    const { body } = get(`/api/v1/projects/${FAKE_PROJECT_ID}/template-updates`)
    expect(body).toEqual({ available: false, status: 'not-from-template' })
  })

  it('404s template-updates for an unknown project', () => {
    expect(get('/api/v1/projects/missing/template-updates').status).toBe(404)
  })

  it('lists the person’s recording sites, none signed in to yet', () => {
    expect(get('/api/v1/recording-sites')).toEqual({
      status: 200,
      body: { sites: [{ id: 'loom', name: 'Loom', state: 'unknown', signingIn: false }] },
    })
  })

  it('answers a recording site’s sign-in with the site signing in and its session, and 404s a site it does not hold', () => {
    expect(post('/api/v1/recording-sites/loom/sign-in', undefined)).toEqual({
      status: 200,
      body: {
        site: { id: 'loom', name: 'Loom', state: 'unknown', signingIn: true },
        session: {
          id: 'fake-sign-in-loom',
          kind: 'recording-site',
          subject: 'loom',
          title: 'Sign in to Loom',
          status: 'open',
          surface: { kind: 'browser' },
          startedAt: '2026-01-05T09:00:00.000Z',
          expiresAt: '2026-01-05T09:15:00.000Z',
        },
      },
    })
    expect(post('/api/v1/recording-sites/vimeo/sign-in', undefined).status).toBe(404)
  })

  it('answers a CLI agent’s sign-in with its prompt session, one per stored login or per CLI', () => {
    expect(post('/api/v1/cli-auth/login', { cli: 'codex', label: 'Codex' })).toEqual({
      status: 200,
      body: {
        session: {
          id: 'fake-sign-in-cli-codex',
          kind: 'cli-login',
          subject: 'codex',
          title: 'Sign in to Codex',
          status: 'open',
          surface: {
            kind: 'prompt',
            message: 'Sign in on the page, then enter this code there.',
            url: 'https://auth.cli.example/device',
            code: 'FAKE-1234',
          },
          startedAt: '2026-01-05T09:00:00.000Z',
          expiresAt: '2026-01-05T09:15:00.000Z',
        },
      },
    })
    const again = post('/api/v1/cli-auth/login', {
      cli: 'claude-code',
      label: 'Fake Claude Code',
      credentialId: 'cli-1',
    }).body as { session: Record<string, unknown> }
    expect(again.session).toMatchObject({
      id: 'fake-sign-in-cli-cli-1',
      subject: 'cli-1',
      title: 'Sign in to Claude Code',
      surface: {
        kind: 'prompt',
        message: 'Sign in on the page. If it shows a code, paste it here.',
        url: 'https://auth.cli.example/sign-in',
        input: { label: 'Code' },
      },
    })
  })

  it('answers a GitHub sign-in, for a git credential or the overseer, with the page to open in the person’s own browser, a way back and a code instead, never ending', () => {
    const session = (subject: string) => ({
      id: `fake-sign-in-github-${subject}`,
      kind: 'github',
      subject,
      title: 'Sign in to GitHub',
      status: 'open',
      surface: {
        kind: 'prompt',
        message: 'Finish signing in in your browser.',
        url: `https://github.example/login/oauth/authorize?state=fake-github-${subject}`,
        input: { label: 'Paste the address your browser ended up on', fallback: true },
        alternative: 'Use a code instead',
      },
      startedAt: '2026-01-05T09:00:00.000Z',
      expiresAt: '2026-01-05T09:15:00.000Z',
    })
    expect(post('/api/v1/git-credentials/github/sign-in', {})).toEqual({
      status: 200,
      body: { session: session('git-credential') },
    })
    expect(post('/api/v1/overseer/github/sign-in', undefined)).toEqual({
      status: 200,
      body: { session: session('bootstrap') },
    })
  })

  it('lists no open sign-in session: it runs no browser to show one in', () => {
    expect(get('/api/v1/sign-in-sessions')).toEqual({ status: 200, body: { sessions: [] } })
  })
})

describe('fakeBackendRoutes: chat files and recordings', () => {
  const ask = (
    routes: ReturnType<typeof fakeBackendRoutes>,
    method: string,
    pathname: string,
    search: Record<string, string>,
    body?: unknown,
  ) =>
    answerFakeRequest(
      {
        method,
        pathname,
        query: new URLSearchParams(search),
        authorization: `Bearer ${TOKEN}`,
        body,
      },
      { routes, token: TOKEN },
    )
  const GENERAL = { type: 'GENERAL' }
  const PROJECT = { type: 'PROJECT', projectId: FAKE_PROJECT_ID }
  const clipQuery = (context: unknown) => ({
    name: 'recording-2026-12-09T10-00-00-000Z.webm',
    context: JSON.stringify(context),
  })
  const MANIFEST = {
    v: 1,
    startedAt: '2026-12-09T10:00:00.000Z',
    durationMs: 4000,
    clip: null,
    source: { kind: 'overseer', path: '/assistant', title: 'Assistant' },
    client: { app: 'web' },
    streams: {
      video: { file: 'clip', count: 1, truncated: false },
      console: { file: 'console.jsonl', count: 1, truncated: false },
    },
    ticked: ['video'],
  }

  it('keeps a clip, its recording beside it, and a message that carries the recording', () => {
    const routes = fakeBackendRoutes()
    const upload = ask(
      routes,
      'POST',
      '/api/v1/chat-attachments',
      clipQuery(GENERAL),
      new Uint8Array([1, 2, 3]),
    )
    expect(upload.status).toBe(200)
    const clip = (upload.body as { path: string }).path
    const kept = ask(
      routes,
      'POST',
      '/api/v1/chat-recordings',
      { context: JSON.stringify(GENERAL) },
      { clip, manifest: MANIFEST, streams: { console: [{ t: 1, level: 'log', text: 'hi' }] } },
    )
    expect(kept.status).toBe(200)
    const { ref } = kept.body as { bundle: string; ref: Record<string, unknown> }
    expect(ref).toMatchObject({ clip, streams: ['video', 'console'], ticked: ['video'] })
    const message = { role: 'user', content: 'The list jumps.', recordings: [ref] }
    expect(
      ask(routes, 'POST', '/api/v1/chats/messages', {}, { context: GENERAL, messages: [message] })
        .status,
    ).toBe(200)
    const chat = ask(routes, 'POST', '/api/v1/chats/get', {}, { context: GENERAL }).body as {
      messages: { recordings?: unknown[] }[]
    }
    expect(chat.messages.at(-1)?.recordings).toEqual([ref])
    expect(
      ask(routes, 'GET', '/api/v1/chat-attachments/digest', {
        path: clip,
        context: JSON.stringify(GENERAL),
      }).body,
    ).toEqual({ stage: 'ready', sizeBytes: 3 })
    expect(
      ask(routes, 'GET', '/api/v1/chat-attachments/timeline', {
        path: clip,
        context: JSON.stringify(GENERAL),
      }).body,
    ).toMatchObject({ state: 'done', entries: [] })
  })

  it('keeps a project chat’s file on its project, and refuses another chat there', () => {
    const routes = fakeBackendRoutes()
    const path = `/api/v1/projects/${FAKE_PROJECT_ID}/chat-attachments`
    expect(ask(routes, 'POST', path, clipQuery(PROJECT), new Uint8Array([1])).status).toBe(200)
    const other = ask(routes, 'POST', path, clipQuery(GENERAL), new Uint8Array([1]))
    expect(other.status).toBe(400)
    expect(other.body).toMatchObject({
      error: FAKE_CHAT_ATTACHMENT_REFUSED.notProjectChat(FAKE_PROJECT_ID),
    })
  })

  it('refuses a context that is not a chat, and a body sent as JSON instead of the file', () => {
    const routes = fakeBackendRoutes()
    const bad = { name: 'a.webm', context: '{nope' }
    expect(ask(routes, 'POST', '/api/v1/chat-attachments', bad, new Uint8Array([1])).body).toEqual(
      expect.objectContaining({ error: FAKE_CHAT_ATTACHMENT_REFUSED.badContext }),
    )
    expect(
      ask(routes, 'POST', '/api/v1/chat-recordings', { context: '[]' }, { clip: null }).status,
    ).toBe(400)
    expect(
      ask(routes, 'GET', '/api/v1/chat-attachments/digest', { path: 'x', context: '' }).status,
    ).toBe(400)
    expect(
      ask(routes, 'POST', '/api/v1/chat-attachments', clipQuery(GENERAL), { not: 'bytes' }).body,
    ).toEqual(expect.objectContaining({ error: FAKE_CHAT_ATTACHMENT_REFUSED.noFile }))
  })

  it('refuses a recording of a clip the chat never kept with the real code', () => {
    const routes = fakeBackendRoutes()
    const answer = ask(
      routes,
      'POST',
      '/api/v1/chat-recordings',
      { context: JSON.stringify(GENERAL) },
      { clip: '.factory/attachments/x/a.webm', manifest: MANIFEST, streams: {} },
    )
    expect(answer.status).toBe(400)
    expect(answer.body).toMatchObject({ code: FAKE_CHAT_RECORDING_REFUSED_CODE })
  })
})

describe('fakeBackendRoutes: work queues and supervisors', () => {
  const table = () => {
    const routes = fakeBackendRoutes()
    return (method: string, pathname: string, body?: unknown, search = '') =>
      answerFakeRequest(
        {
          method,
          pathname,
          query: new URLSearchParams(search),
          authorization: `Bearer ${TOKEN}`,
          body,
        },
        { routes, token: TOKEN },
      )
  }
  const project = `/api/v1/projects/${FAKE_PROJECT_ID}`
  const group = `/api/v1/groups/${FAKE_GROUP_ID}`
  const next = { kind: 'story', projectId: FAKE_PROJECT_ID, storyId: EMPTY_STORY.id }
  const toAdd = { kind: 'story', projectId: FAKE_PROJECT_ID, storyId: QUEUE_STORIES.emptyStates.id }

  it('reads each scope’s queue with its states, titles, places and the work it may add', () => {
    const answer = table()
    for (const path of [`${project}/queue`, `${group}/queue`, '/api/v1/queue']) {
      const { status, body } = answer('GET', path)
      expect(status).toBe(200)
      expect(body).toMatchObject({
        scope: expect.any(Object),
        entries: expect.any(Array),
        states: expect.any(Object),
        titles: expect.any(Object),
        wheres: expect.any(Object),
        candidates: expect.any(Array),
      })
    }
    expect((answer('GET', `${project}/queue`).body as { entries: unknown[] }).entries[0]).toEqual(
      next,
    )
  })

  it('adds, moves and removes on every scope, kept across reads of one table only', () => {
    for (const path of [`${project}/queue`, `${group}/queue`, '/api/v1/queue']) {
      const answer = table()
      expect(
        (answer('POST', path, { entry: toAdd, index: 0 }).body as { entries: unknown[] })
          .entries[0],
      ).toEqual(toAdd)
      expect(answer('PATCH', path, { entry: toAdd, index: 1 }).status).toBe(200)
      expect((answer('GET', path).body as { entries: unknown[] }).entries[1]).toEqual(toAdd)
      expect(answer('DELETE', path, { entry: toAdd }).body).not.toMatchObject({
        entries: expect.arrayContaining([toAdd]),
      })
      expect(answer('POST', path, { entry: toAdd }).status).toBe(200)
      expect(table()('GET', path).body).not.toMatchObject({
        entries: expect.arrayContaining([toAdd]),
      })
    }
  })

  it('refuses a queue change as the backend does', () => {
    const answer = table()
    expect(answer('POST', `${project}/queue`, { entry: next })).toEqual({
      status: 409,
      body: { error: `story:${FAKE_PROJECT_ID}/${EMPTY_STORY.id} is already in the queue.` },
    })
    expect(
      answer('POST', `${project}/queue`, {
        entry: { kind: 'story', projectId: 'thefactory-ui', storyId: 'x' },
      }),
    ).toEqual({
      status: 400,
      body: {
        error: `The queue of ${FAKE_PROJECT_ID} takes only its own stories, not one of thefactory-ui.`,
      },
    })
    expect(answer('GET', '/api/v1/projects/nope/queue')).toEqual({
      status: 404,
      body: { error: 'Project nope not found.' },
    })
    expect(answer('POST', `${project}/queue`, {}).status).toBe(400)
    expect(answer('PATCH', `${project}/queue`, { entry: next }).status).toBe(400)
  })

  it('reads each scope’s manager defaults: none of its own, the built-in ones in effect', () => {
    const answer = table()
    for (const path of [project, group, '/api/v1']) {
      expect(answer('GET', `${path}/manager-defaults`)).toMatchObject({
        status: 200,
        body: { defaults: {}, effective: DEFAULT_PROCESS_MANAGER_SETTINGS },
      })
    }
    expect(answer('GET', `${project}/manager-defaults`).body).toMatchObject({
      scope: { kind: 'project', projectId: FAKE_PROJECT_ID },
    })
  })

  it('reads the run slots', () => {
    expect(table()('GET', '/api/v1/process-runs/slots')).toEqual({
      status: 200,
      body: { cap: 10, working: 7, waiting: [], planningWaiting: [] },
    })
  })

  it('reads and switches each scope’s supervisor, refusing the fields it no longer takes', () => {
    const answer = table()
    for (const path of [`${project}/supervisor`, `${group}/supervisor`, '/api/v1/supervisor']) {
      expect(answer('GET', path).body).toMatchObject({ enabled: true })
      expect(answer('GET', path).body).not.toHaveProperty('agent')
      expect(answer('PUT', path, { enabled: false }).body).toMatchObject({ enabled: false })
      expect(answer('GET', path).body).toMatchObject({ enabled: false })
      expect(answer('PUT', path, { fallbackModel: null }).status).toBe(400)
      expect(answer('PUT', path, { agent: true }).status).toBe(400)
    }
    expect(answer('GET', '/api/v1/groups/nope/supervisor')).toEqual({
      status: 404,
      body: { error: 'Group nope not found.' },
    })
  })

  it('lists each scope’s stops, and refuses a project’s or group’s without an id', () => {
    const answer = table()
    const stops = (search: string) =>
      (answer('GET', '/api/v1/stops', undefined, search).body as { stops: unknown[] }).stops
    expect(stops('scope=overseer')).toHaveLength(2)
    expect(stops(`scope=group&id=${FAKE_GROUP_ID}`)).toHaveLength(2)
    expect(stops(`scope=project&id=${FAKE_PROJECT_ID}`)).toEqual([])
    expect(answer('GET', '/api/v1/stops', undefined, 'scope=project')).toEqual({
      status: 400,
      body: { error: '`id` names the project or group whose stops to show.' },
    })
    expect(answer('GET', '/api/v1/stops', undefined, 'scope=elsewhere').status).toBe(400)
    expect(answer('GET', '/api/v1/stops', undefined, 'scope=project&id=nope').status).toBe(404)
  })

  it('takes a stop away once its run is resumed', () => {
    const answer = table()
    const resumed = answer('POST', '/api/v1/process-runs/run-web-parked/resume', {
      choice: 'retry',
      decidedVia: 'web',
    })
    expect(resumed.body).toMatchObject({ id: 'run-web-parked' })
    expect(
      (answer('GET', '/api/v1/stops', undefined, 'scope=overseer').body as { stops: unknown[] })
        .stops,
    ).toHaveLength(1)
    expect(answer('POST', '/api/v1/process-runs/nope/resume', {}).status).toBe(404)
  })
})

describe('fakeBackendRoutes: a group run that creates a new project', () => {
  it('reads the group run and its plan, and Try again creates the project', () => {
    const routes = fakeBackendRoutes()
    const answer = (method: string, pathname: string, body?: unknown) =>
      answerFakeRequest(
        {
          method,
          pathname,
          query: new URLSearchParams(),
          authorization: `Bearer ${TOKEN}`,
          body,
        },
        { routes, token: TOKEN },
      )
    const planned = `/api/v1/process-group-runs/${FAKE_NEW_PROJECT_GROUP_RUN.id}`
    const failed = `/api/v1/process-group-runs/${FAKE_NEW_PROJECT_FAILED_GROUP_RUN.id}`
    expect(answer('GET', planned).body).toMatchObject({ newProjects: [FAKE_NEW_PROJECT] })
    expect(answer('GET', `${planned}/plan`).body).toEqual(FAKE_NEW_PROJECT_PLAN)
    expect(answer('GET', `${failed}/plan`).status).toBe(404)
    expect(answer('GET', '/api/v1/process-group-runs/nope').status).toBe(404)
    expect(answer('POST', `${failed}/resume`, { choice: 'retry-leg' }).status).toBe(400)
    const retried = answer('POST', `${failed}/resume`, { choice: 'retry-new-project' })
    expect(retried.status).toBe(200)
    expect(retried.body).toMatchObject({ status: 'running' })
    expect(answer('GET', failed).body).toMatchObject({ status: 'running' })
  })
})
