import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { AxiosError, type AxiosAdapter, type AxiosResponse } from 'axios'
import {
  ApiProvider,
  AppSettingsProvider,
  AuthProvider,
  ChatsProvider,
  LLMConfigsProvider,
  ProjectsGroupsProvider,
  ProjectsProvider,
  StoriesProvider,
  useApi,
  useOptionalProjectsGroups,
  type SyncKVStorage,
} from 'thefactory-ui/headless'
import { client } from '../../src/headless/api/generated/client.gen'
import { FAKE_CLI_RUN } from '../../src/fakeBackend/fixtures/cliRuns'
import { FAKE_LLM_CONFIGS } from '../../src/fakeBackend/fixtures/models'
import { FAKE_PROCESSES, fakeProcessRunsMatching } from '../../src/fakeBackend/fixtures/processRuns'
import { FAKE_GROUPS, FAKE_PROJECTS } from '../../src/fakeBackend/fixtures/projects'
import { FAKE_GROUP_CONSTELLATION } from '../../src/fakeBackend/fixtures/projectsGroups'
import { FAKE_STORIES_BY_PROJECT } from '../../src/fakeBackend/fixtures/stories'
import { FAKE_RUN_SLOTS } from '../../src/fakeBackend/fixtures/workQueue'
import { busyTimeout, holdPageBusy } from './pageBusy'

const noop = () => {}
const MEMORY: SyncKVStorage = { get: () => null, set: noop, keys: () => [] }
const TOKEN = 'fake-playground'
const BASE_URL = 'http://fake-backend.invalid'

/**
 * What one read in the page is answered with. Throw to answer 404, or a
 * `FixtureRefusal` to answer with its status and body. A write is
 * answered only where a state names it, as `POST /api/v1/…`, and is passed its
 * body: nothing here remembers it.
 */
export type FixtureRoutes = Readonly<
  Record<
    string,
    (params: Record<string, string>, query: URLSearchParams, body?: unknown) => unknown
  >
>

/** The reads the connected scenes make, answered from the fake backend's fixtures. */
const FIXTURE_ROUTES: FixtureRoutes = {
  '/health/startup': () => ({ serving: true, ready: true }),
  '/api/v1/projects': () => FAKE_PROJECTS,
  '/api/v1/projects-groups': () => FAKE_GROUPS,
  '/api/v1/projects-groups/{id}/constellation': () => FAKE_GROUP_CONSTELLATION,
  '/api/v1/projects/{projectId}/stories': ({ projectId }) =>
    FAKE_STORIES_BY_PROJECT[projectId ?? ''] ?? [],
  '/api/v1/projects/{projectId}/stories/order': ({ projectId }) =>
    (FAKE_STORIES_BY_PROJECT[projectId ?? ''] ?? []).map((story) => story.id),
  '/api/v1/projects/{projectId}/data': () => [],
  '/api/v1/process-runs': (_, query) => fakeProcessRunsMatching(query),
  '/api/v1/process-runs/slots': () => FAKE_RUN_SLOTS,
  '/api/v1/processes': () => FAKE_PROCESSES,
  '/api/v1/processes/capabilities': () => ({
    kinds: ['agent', 'check', 'gate'],
    implemented: ['agent', 'check', 'gate'],
  }),
  '/api/v1/cli-runs/{runId}': () => FAKE_CLI_RUN,
  '/api/v1/llm-configs': () => FAKE_LLM_CONFIGS,
  '/api/v1/provider-connections/oauth/setup': () => ({ github: true, jira: true }),
  '/api/v1/provider-connections/{id}/statuses': () => ({
    statuses: ['Done', 'In Progress', 'In Review', 'To Do'],
  }),
  '/api/v1/settings/{key}': ({ key }) => ({ key, value: null }),
  '/api/v1/chats/summaries': () => [],
}

/** Thrown by a fixture route to refuse as the backend does: the status and the body it answers with. */
export class FixtureRefusal extends Error {
  readonly status: number
  readonly data: unknown

  constructor(status: number, data: unknown) {
    super(`${status}`)
    this.status = status
    this.data = data
  }
}

function paramsOf(pattern: string, pathname: string): Record<string, string> | undefined {
  const wanted = pattern.split('/')
  const actual = pathname.split('/')
  if (wanted.length !== actual.length) return undefined
  const params: Record<string, string> = {}
  for (const [index, segment] of wanted.entries()) {
    const value = actual[index] ?? ''
    if (segment.startsWith('{')) params[segment.slice(1, -1)] = decodeURIComponent(value)
    else if (segment !== value) return undefined
  }
  return params
}

function queryOf(url: URL, params: unknown): URLSearchParams {
  const query = new URLSearchParams(url.search)
  for (const [key, value] of Object.entries((params ?? {}) as Record<string, unknown>)) {
    for (const item of Array.isArray(value) ? value : [value]) {
      if (item !== undefined && item !== null) query.append(key, String(item))
    }
  }
  return query
}

function answerOf(
  routes: FixtureRoutes,
  url: URL,
  query: URLSearchParams,
  method: string,
  body: unknown,
): unknown {
  let best:
    | {
        params: Record<string, string>
        answer: FixtureRoutes[string]
      }
    | undefined
  for (const [pattern, answer] of [...Object.entries(routes), ...Object.entries(FIXTURE_ROUTES)]) {
    const [verb, path] = pattern.includes(' ') ? pattern.split(' ') : ['GET', pattern]
    const params = verb === method ? paramsOf(path ?? '', url.pathname) : undefined
    if (!params) continue
    // A literal segment beats a parameter, as on the fake backend: `/slots` is
    // not a run id, even when a scene answers `/process-runs/{runId}` for any id.
    if (!best || Object.keys(params).length < Object.keys(best.params).length) {
      best = { params, answer }
    }
  }
  if (best) return best.answer(best.params, query, body)
  throw new Error(`No fixture for ${method} ${url.pathname}`)
}

function bodyOf(data: unknown): unknown {
  return typeof data === 'string' ? JSON.parse(data) : data
}

/** Answers the SDK in the page from the fixtures: reads and the writes a state names, nothing on the network. */
const answerInPage =
  (routes: FixtureRoutes): AxiosAdapter =>
  async (config) => {
    const url = new URL(config.url ?? '', BASE_URL)
    const response: AxiosResponse = { data: null, status: 200, statusText: '', headers: {}, config }
    try {
      const method = (config.method ?? 'get').toUpperCase()
      const query = queryOf(url, config.params)
      const data = await answerOf(routes, url, query, method, bodyOf(config.data))
      return { ...response, data }
    } catch (err) {
      const refused =
        err instanceof FixtureRefusal
          ? { ...response, status: err.status, data: err.data }
          : { ...response, status: 404 }
      throw new AxiosError(String(err), undefined, config, undefined, refused)
    }
  }

/**
 * The adapter each mounted scene replaced. The generated client is one shared
 * instance: a scene answers it from fixtures while it is mounted, then puts the
 * previous adapter back. The design frame changes the address without a reload,
 * and the start screen reads the account through this same client.
 *
 * Axios types that field as a function, a named adapter (`xhr`, `http`,
 * `fetch`), or a list of those. Saving only the function type rejects the
 * value `getConfig()` actually returns.
 *
 * The next scene renders before the one it replaces restores, so the adapter
 * on the client at that moment is the previous scene's. Remember which scene
 * that was. When it leaves, scenes that took over from it restore what it
 * would have, and a scene that is not the one showing does not write the client.
 */
type SavedAdapter = ReturnType<typeof client.getConfig>['adapter']

type AdapterEntry = {
  id: string
  previous: SavedAdapter
  /** The scene that was showing when this one installed, if one was. */
  tookOverFrom?: string
  installed: AxiosAdapter
}

const adapterStack: AdapterEntry[] = []
/** The scene whose adapter is on the client, when one is showing. */
let showingAdapterId: string | null = null

function installFixtureAdapter(id: string, routes: FixtureRoutes): void {
  const installed = answerInPage(routes)
  const existing = adapterStack.find((entry) => entry.id === id)
  if (existing) {
    existing.installed = installed
  } else {
    const owner =
      showingAdapterId === null
        ? undefined
        : adapterStack.find((entry) => entry.id === showingAdapterId)
    adapterStack.push({
      id,
      previous: client.getConfig().adapter,
      installed,
      ...(owner ? { tookOverFrom: owner.id } : {}),
    })
  }
  const top = adapterStack[adapterStack.length - 1]
  if (top?.id !== id) return
  showingAdapterId = id
  client.setConfig({ adapter: installed })
}

function restoreFixtureAdapter(id: string): void {
  const index = adapterStack.findIndex((entry) => entry.id === id)
  if (index < 0) return
  const entry = adapterStack[index]
  if (!entry) return
  const wasShowing = showingAdapterId === id
  adapterStack.splice(index, 1)
  for (const later of adapterStack) {
    if (later.tookOverFrom !== id) continue
    later.previous = entry.previous
    later.tookOverFrom = entry.tookOverFrom
  }
  if (!wasShowing) return
  const next = adapterStack[adapterStack.length - 1]
  if (next) {
    showingAdapterId = next.id
    client.setConfig({ adapter: next.installed })
    return
  }
  showingAdapterId = null
  client.setConfig({ adapter: entry.previous })
}

/**
 * A connected view on the fake backend's fixtures: the real hooks and providers,
 * reading the data the clients read when they run against the fake. A state stays
 * fixed-data — the answers are in the page, and no clock or socket is involved.
 */
export function OnFixtures({
  routes = {},
  wsBaseUrl = null,
  children,
}: {
  /** Answers this state gives before the fixtures', for a record they do not hold. */
  routes?: FixtureRoutes
  /** A socket to listen on. Left out, no socket is opened and nothing arrives live. */
  wsBaseUrl?: string | null
  children: ReactNode
}) {
  const adapterOwner = useId()
  const routesRef = useRef(routes)
  routesRef.current = routes
  installFixtureAdapter(adapterOwner, routes)
  useLayoutEffect(() => {
    installFixtureAdapter(adapterOwner, routesRef.current)
    return () => restoreFixtureAdapter(adapterOwner)
  }, [adapterOwner])
  return (
    <AuthProvider storage={{ read: () => TOKEN, write: noop }}>
      <ApiProvider apiBaseUrl={BASE_URL} wsBaseUrl={wsBaseUrl} client="web">
        <AppSettingsProvider storage={MEMORY}>
          <ProjectsProvider>
            <ProjectsGroupsProvider>
              <LLMConfigsProvider storage={MEMORY}>
                <StoriesProvider>
                  <ChatsProvider>{children}</ChatsProvider>
                </StoriesProvider>
              </LLMConfigsProvider>
            </ProjectsGroupsProvider>
          </ProjectsProvider>
        </AppSettingsProvider>
      </ApiProvider>
    </AuthProvider>
  )
}

type ListenedSocket = { onMessage: (message: { data: string }) => void }

/** Makes a group the active one, as a person picking it would, once the groups are read. */
export function ActiveGroup({ id, children }: { id: string; children: ReactNode }) {
  const groups = useOptionalProjectsGroups()
  const known = !!groups?.getGroupById(id)
  const setActive = groups?.setActiveGroupId
  useEffect(() => {
    if (known) setActive?.(id)
  }, [known, setActive, id])
  return children
}

/**
 * Tells the socket's listeners what the backend would have sent, through the
 * client's own message handling, then shows what it wraps: what it wraps reads
 * what was heard, as it would after the events arrived.
 */
export function Heard({
  events,
  children,
}: {
  events: readonly { event: string; data: unknown }[]
  children: ReactNode
}) {
  const { ws } = useApi()
  const [told, setTold] = useState(false)
  useEffect(() => {
    return busyTimeout(() => {
      const socket = ws as unknown as ListenedSocket
      for (const event of events) socket.onMessage({ data: JSON.stringify(event) })
      setTold(true)
    }, 0)
  }, [ws, events])
  return told ? children : null
}

function pick(select: HTMLSelectElement, value: string) {
  Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')?.set?.call(select, value)
  select.dispatchEvent(new Event('change', { bubbles: true }))
}

/**
 * Chooses a value in each named picker of what it wraps once the picker offers
 * it, as a person would: the view keeps its filters to itself.
 */
export function Picked({
  choices,
  children,
}: {
  choices: Readonly<Record<string, string>>
  children: ReactNode
}) {
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const element = root.current
    const left = new Map(Object.entries(choices))
    if (!element || left.size === 0) return
    const hold = holdPageBusy()
    const tryPick = () => {
      for (const [label, value] of left) {
        const select = element.querySelector<HTMLSelectElement>(`select[aria-label="${label}"]`)
        if (!select || ![...select.options].some((option) => option.value === value)) continue
        left.delete(label)
        pick(select, value)
      }
      if (left.size > 0) return
      observer.disconnect()
      hold.done()
    }
    const observer = new MutationObserver(tryPick)
    observer.observe(element, { childList: true, subtree: true })
    tryPick()
    return () => {
      observer.disconnect()
      hold.drop()
    }
  }, [choices])
  return (
    <div ref={root} className="contents">
      {children}
    </div>
  )
}

/** One thing a person does: types into a labelled field or text area, or presses a button by its words. */
export type SceneStep = { fill: string; value: string } | { press: string }

const STEP_GAP_MS = 60

/** What can be pressed: the native panels draw their buttons and choices without a `<button>`, and close a sheet by a press beside it. */
const PRESSABLE = [
  'button:not(:disabled)',
  '[role="button"]:not([aria-disabled="true"])',
  '[role="radio"]:not([aria-disabled="true"])',
  '[aria-label="Dismiss sheet"]',
].join(', ')

function fill(input: HTMLInputElement | HTMLTextAreaElement, value: string) {
  const prototype =
    input instanceof HTMLTextAreaElement
      ? HTMLTextAreaElement.prototype
      : HTMLInputElement.prototype
  Object.getOwnPropertyDescriptor(prototype, 'value')?.set?.call(input, value)
  input.dispatchEvent(new Event('input', { bubbles: true }))
}

/** A press goes to the button of just that name, else to the first that has it in its name. Beside an open menu it closes that first, as a person's does. */
function doStepIn(element: HTMLElement, step: SceneStep): boolean {
  if ('fill' in step) {
    const input = element.querySelector<HTMLInputElement | HTMLTextAreaElement>(
      `input[aria-label="${step.fill}"], textarea[aria-label="${step.fill}"]`,
    )
    if (input) fill(input, step.value)
    return input !== null
  }
  const named = [...element.querySelectorAll<HTMLElement>(PRESSABLE)].map((candidate) => ({
    candidate,
    name: candidate.getAttribute('aria-label') ?? candidate.textContent ?? '',
  }))
  const button = (
    named.find(({ name }) => name === step.press) ??
    named.find(({ name }) => name.includes(step.press))
  )?.candidate
  const isBesideMenu = button && !button.closest('[role="menu"]')
  if (isBesideMenu && document.querySelector('[role="menu"]')) {
    button.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
  }
  button?.click()
  return button !== undefined
}

/** In what the scene wraps, else in the dialog or menu over the page, which is drawn outside of it. */
function doStep(element: HTMLElement, step: SceneStep): boolean {
  if (doStepIn(element, step)) return true
  const dialog = [...document.querySelectorAll<HTMLElement>('[role="dialog"], [role="menu"]')].pop()
  return dialog !== undefined && !element.contains(dialog) && doStepIn(dialog, step)
}

/**
 * Does what a person would, a step at a time, each once it can be done: what
 * the state is about happens after a press the view keeps to itself.
 */
export function Acted({ steps, children }: { steps: readonly SceneStep[]; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null)
  const script = useRef(steps)
  useEffect(() => {
    const element = root.current
    const left = [...script.current]
    if (!element || left.length === 0) return
    const hold = holdPageBusy()
    let timer: number | undefined
    const tryStep = () => {
      timer = undefined
      const step = left[0]
      if (step && doStep(element, step)) left.shift()
      if (left.length === 0) {
        observer.disconnect()
        hold.done()
        return
      }
      timer = window.setTimeout(tryStep, STEP_GAP_MS)
    }
    const observer = new MutationObserver(() => {
      if (timer === undefined) timer = window.setTimeout(tryStep, STEP_GAP_MS)
    })
    observer.observe(element, { childList: true, subtree: true })
    tryStep()
    return () => {
      observer.disconnect()
      window.clearTimeout(timer)
      hold.drop()
    }
  }, [])
  return (
    <div ref={root} className="contents">
      {children}
    </div>
  )
}
