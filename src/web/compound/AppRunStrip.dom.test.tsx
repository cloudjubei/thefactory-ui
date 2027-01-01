import type { ReactNode } from 'react'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ProcessRun } from 'thefactory-tools/types'

import { ApiProvider, useApi } from '../../headless/api/ApiContext'
import { AuthProvider } from '../../headless/api/AuthContext'
import { ProjectsContext, type ProjectsContextValue } from '../../headless/contexts/ProjectsContext'
import { client } from '../../headless/api/generated/client.gen'
import { processRunCache, processRunListCache } from '../../headless/hooks/processViewCache'
import {
  STRIP_PROJECT_ID,
  STRIP_RUN_ID,
  STRIP_TRANSCRIPTS,
  stripEntry,
  stripParked,
  stripRun,
  stripRunAt,
} from '../../testing/appRunStripRuns'
import AppRunStrip from './AppRunStrip'

vi.mock('../../headless/contexts/createChatsContext', () => ({
  useChats: () => CHATS,
}))
const CHATS = {
  isLoaded: true,
  getChat: () => null,
  loadChat: async () => {},
  findChat: async () => {},
}

type Sent = { url: string; body: Record<string, unknown> }
type Answer = (body: Record<string, unknown>) => unknown

const sent: Sent[] = []
let run: ProcessRun
let answers: Record<string, Answer>
let push: (run: ProcessRun) => void
const previousAdapter = client.getConfig().adapter

class Refused extends Error {}

async function backend(config: InternalAxiosRequestConfig): Promise<AxiosResponse> {
  const { pathname } = new URL(config.url ?? '', 'http://backend.invalid')
  const response = { data: null, status: 200, statusText: '', headers: {}, config }
  if (config.method?.toUpperCase() === 'POST') {
    const body = typeof config.data === 'string' ? JSON.parse(config.data) : (config.data ?? {})
    sent.push({ url: pathname, body })
    const answer = Object.entries(answers).find(([end]) => pathname.endsWith(end))?.[1]
    try {
      if (!answer) throw new Refused('nothing')
      return { ...response, data: await answer(body) }
    } catch {
      throw new AxiosError('no', undefined, config, undefined, {
        ...response,
        status: 409,
        data: { message: 'E_CONFLICT park moved' },
      })
    }
  }
  if (pathname.endsWith('/process-runs')) return { ...response, data: [run] }
  if (pathname.includes('/process-runs/')) return { ...response, data: run }
  const talk = pathname.split('/').at(-1) ?? ''
  return {
    ...response,
    data: { id: talk, status: 'running', createdAt: 1, transcript: STRIP_TRANSCRIPTS[talk] ?? [] },
  }
}

function Pushes({ children }: { children: ReactNode }) {
  const { ws } = useApi()
  push = (next) => {
    run = next
    ;(ws as unknown as { onMessage: (m: { data: string }) => void }).onMessage({
      data: JSON.stringify({
        event: 'process:run-update',
        data: { runId: next.id, projectId: next.projectId, run: next },
      }),
    })
  }
  return children
}

const onOpenRun = vi.fn()

function show(at: ProcessRun) {
  run = at
  return render(
    <AuthProvider storage={{ read: () => 'token', write: () => {} }}>
      <ApiProvider apiBaseUrl="http://backend.invalid" wsBaseUrl={null} client="web">
        <Pushes>
          <AppRunStrip projectId={STRIP_PROJECT_ID} onOpenRun={onOpenRun} />
        </Pushes>
      </ApiProvider>
    </AuthProvider>,
  )
}

const NO_ONE_SHOT = (at: ProcessRun): ProcessRun => {
  const { oneShot: _oneShot, ...plan } = at.plan
  return { ...at, plan }
}

function showInProject(at: ProcessRun, metadata: Record<string, unknown>) {
  run = at
  const projects = { projects: [{ id: STRIP_PROJECT_ID, metadata }] } as unknown
  return render(
    <AuthProvider storage={{ read: () => 'token', write: () => {} }}>
      <ApiProvider apiBaseUrl="http://backend.invalid" wsBaseUrl={null} client="web">
        <ProjectsContext.Provider value={projects as ProjectsContextValue}>
          <AppRunStrip projectId={STRIP_PROJECT_ID} onOpenRun={onOpenRun} />
        </ProjectsContext.Provider>
      </ApiProvider>
    </AuthProvider>,
  )
}

const button = (name: string) => screen.findByRole('button', { name })
const settle = () => act(() => new Promise((done) => setTimeout(done, 20)))
const later = <T,>() => {
  let done!: (value: T) => void
  let fail!: () => void
  const promise = new Promise<T>((resolve, reject) => {
    done = resolve
    fail = () => reject(new Refused('late'))
  })
  return { promise, done, fail }
}

beforeEach(() => {
  sent.length = 0
  answers = {}
  onOpenRun.mockClear()
  window.localStorage.clear()
  processRunCache.clear()
  processRunListCache.clear()
  client.setConfig({ adapter: backend })
})
afterEach(() => {
  cleanup()
  client.setConfig({ adapter: previousAdapter })
})

describe('AppRunStrip', () => {
  it('shows nothing for a project without a one-shot run', async () => {
    const { oneShot: _oneShot, ...plan } = stripRun().plan
    const { container } = show(stripRun({ plan }))
    await settle()
    expect(container.textContent).toBe('')
  })

  it('shows what is happening now, live', async () => {
    show(stripRunAt('researching'))
    expect(await screen.findByText('Research')).toBeTruthy()
    expect(await screen.findByText(/three other bakeries/)).toBeTruthy()
    act(() => push(stripRunAt('finished')))
    expect(await screen.findByText('Corner bakery plan is ready')).toBeTruthy()
  })

  it('sends a permission nowhere until it is pressed', async () => {
    show(stripRunAt('needs-you'))
    await button('Allow')
    act(() => push(stripRunAt('needs-you')))
    fireEvent.click(await button('Show all'))
    await settle()
    expect(sent).toEqual([])
  })

  it('answers a permission once, however often it is pressed, the run page’s way', async () => {
    const reply = later<ProcessRun>()
    answers['/resume'] = () => reply.promise
    show(stripRunAt('needs-you'))
    const allow = await button('Allow')
    act(() => {
      allow.click()
      allow.click()
    })
    expect(screen.queryByRole('button', { name: 'Allow' })).toBeNull()
    expect(screen.queryByText('Needs you')).toBeNull()
    await waitFor(() => expect(sent).toHaveLength(1))
    expect(sent[0]).toEqual({
      url: `/api/v1/process-runs/${STRIP_RUN_ID}/resume`,
      body: {
        choice: 'allow',
        decidedVia: 'web',
        parkedAt: stripRunAt('needs-you').park!.parkedAt,
      },
    })
    await act(async () => reply.done(stripRunAt('researching')))
    await settle()
    expect(sent).toHaveLength(1)
  })

  it('refuses a permission with the note a refusal needs', async () => {
    answers['/resume'] = () => stripRunAt('researching')
    show(stripRunAt('needs-you'))
    fireEvent.click(await button('Don’t allow'))
    await waitFor(() => expect(sent).toHaveLength(1))
    expect(sent[0]!.body).toMatchObject({
      choice: 'decline',
      note: 'Not allowed. Carry on without it.',
    })
  })

  it('puts the ask back and says so plainly when the answer was refused', async () => {
    const reply = later<ProcessRun>()
    answers['/resume'] = () => reply.promise
    show(stripRunAt('needs-you'))
    fireEvent.click(await button('Allow'))
    expect(screen.queryByRole('button', { name: 'Allow' })).toBeNull()
    await act(async () => reply.fail())
    expect((await screen.findByRole('alert')).textContent).toBe(
      'Your answer did not go through. Please try again.',
    )
    expect(await button('Allow')).toBeTruthy()
  })

  it('decides one of several requests on its own', async () => {
    const reply = later<ProcessRun>()
    answers['/answer'] = () => reply.promise
    show(stripRunAt('several'))
    fireEvent.click(await button('Allow'))
    expect(screen.queryByRole('button', { name: 'Allow' })).toBeNull()
    await waitFor(() => expect(sent).toHaveLength(1))
    expect(sent[0]!.url).toContain('/ask-1')
    expect(sent[0]!.body).toMatchObject({ choice: 'allow' })
    await act(async () => reply.fail())
  })

  it('sends a ready answer, or the person’s own words', async () => {
    answers['/resume'] = () => stripRunAt('researching')
    show(stripRunAt('question'))
    fireEvent.change(await screen.findByLabelText('Your answer'), {
      target: { value: '  Sit down on Sundays ' },
    })
    fireEvent.click(await button('Send'))
    await waitFor(() => expect(sent).toHaveLength(1))
    expect(sent[0]!.body).toMatchObject({ choice: 'more-info', note: 'Sit down on Sundays' })
    cleanup()
    processRunCache.clear()
    show(stripRunAt('question'))
    fireEvent.click(await button('Both'))
    await waitFor(() => expect(sent).toHaveLength(2))
    expect(sent[1]!.body).toMatchObject({ choice: 'more-info', note: 'Both' })
  })

  it('opens the full run for what it cannot say plainly, and for technical details', async () => {
    show(stripRunAt('open-only'))
    fireEvent.click(await button('Open to answer'))
    expect(onOpenRun).toHaveBeenCalledWith(STRIP_RUN_ID)
    expect(screen.queryByRole('button', { name: 'Allow' })).toBeNull()
    fireEvent.click(await button('Show all'))
    fireEvent.click(await button('Technical details'))
    expect(onOpenRun).toHaveBeenCalledTimes(2)
    expect(sent).toEqual([])
  })

  it('stops only after asking, and shows it at once', async () => {
    const reply = later<ProcessRun>()
    answers['/cancel'] = () => reply.promise
    show(stripRunAt('researching'))
    fireEvent.click(await button('Stop'))
    expect(sent).toEqual([])
    fireEvent.click(await button('Keep going'))
    expect(sent).toEqual([])
    fireEvent.click(await button('Stop'))
    fireEvent.click(await button('Yes, stop'))
    expect(await screen.findByText('Stopped')).toBeTruthy()
    await waitFor(() => expect(sent).toHaveLength(1))
    expect(sent[0]!.url).toContain('/cancel')
    await act(async () => reply.done(stripRunAt('stopped')))
    expect(await button('Try again')).toBeTruthy()
  })

  it('says so when it could not be stopped', async () => {
    show(stripRunAt('researching'))
    fireEvent.click(await button('Stop'))
    fireEvent.click(await button('Yes, stop'))
    expect((await screen.findByRole('alert')).textContent).toBe(
      'It could not be stopped. Please try again.',
    )
    expect(await button('Stop')).toBeTruthy()
  })

  it('tries a failed step again', async () => {
    answers['/resume'] = () => stripRunAt('writing')
    show(stripRunAt('failed'))
    fireEvent.click(await button('Try again'))
    await waitFor(() => expect(sent).toHaveLength(1))
    expect(sent[0]!.body).toMatchObject({ choice: 'retry' })
  })

  it('takes a stopped run back up and runs its step again, from one press', async () => {
    answers['/revive'] = () => {
      run = stripParked({ reason: 'step-errored', parkedAt: 99 }, 'write')
      return run
    }
    answers['/resume'] = () => {
      run = stripRunAt('writing')
      return run
    }
    show(stripRunAt('stopped'))
    fireEvent.click(await button('Try again'))
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull()
    await waitFor(() => expect(sent).toHaveLength(2))
    expect(sent.map((one) => one.url.split('/').at(-1))).toEqual(['revive', 'resume'])
    expect(sent[1]!.body).toMatchObject({ choice: 'retry', parkedAt: 99 })
    expect(await button('Stop')).toBeTruthy()
    await settle()
    expect(sent).toHaveLength(2)
  })

  it('a run taken back up at a check waits there for the person', async () => {
    answers['/revive'] = () => stripRunAt('gate')
    show(stripRunAt('stopped'))
    fireEvent.click(await button('Try again'))
    expect(await button('Looks good')).toBeTruthy()
    await settle()
    expect(sent).toHaveLength(1)
  })

  it('stays after it finished until dismissed, for that run on this device', async () => {
    const { unmount } = show(stripRunAt('finished'))
    fireEvent.click(await button('Dismiss'))
    expect(screen.queryByText('Corner bakery plan is ready')).toBeNull()
    unmount()
    show(stripRunAt('finished'))
    await settle()
    expect(screen.queryByText('Corner bakery plan is ready')).toBeNull()
    const next = stripRun({
      id: 'next',
      startedAt: stripRun().startedAt + 9e6,
      ledger: [stripEntry('research', 1)],
    })
    act(() => push(next))
    expect(await button('Stop')).toBeTruthy()
  })
})

describe('a run that is not one-shot', () => {
  it('shows, with Allow, where Template leaves the Processes tab out', async () => {
    showInProject(NO_ONE_SHOT(stripRunAt('needs-you')), { templateProvenance: { id: 'x' } })
    expect(await button('Allow')).toBeTruthy()
  })

  it('stays with the Processes tab in Dev', async () => {
    const { container } = showInProject(NO_ONE_SHOT(stripRunAt('needs-you')), { isTemplate: true })
    await settle()
    expect(container.textContent).toBe('')
  })
})
