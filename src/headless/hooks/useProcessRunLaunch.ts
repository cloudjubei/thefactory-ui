import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import type { ProcessDefinition, UiStackSetting, WorkScope } from 'thefactory-tools/types'
import { workScopeKey } from 'thefactory-tools/utils'

import {
  extractErrorMessage,
  previewProcessRun,
  startProcessRun,
  useAuth,
  type PreviewProcessRunResponse,
  type ProcessRun,
} from '../api'
import { processRunsWithoutStory, processStartsFromForm } from '../utils/processEditorInputs'
import { useOptionalProjectsGroups } from '../contexts/ProjectsGroupsContext'
import { useProjects } from '../contexts/ProjectsContext'
import {
  processLaunchDraft,
  processLaunchGaps,
  processLaunchInputValues,
  processLaunchMarked,
  processLaunchPlainProblem,
  processLaunchProblem,
  processLaunchProblems,
  processLaunchRepos,
} from '../utils/processLaunchForm'
import {
  PROCESS_LAUNCH_COPY,
  PROCESS_LAUNCH_PREVIEW_DEBOUNCE_MS,
} from '../utils/processLaunchFormConstants'
import type {
  ProcessLaunchDraft,
  ProcessLaunchGap,
  ProcessLaunchInputValues,
  ProcessLaunchProblem,
  ProcessLaunchRepos,
} from '../utils/processLaunchFormTypes'
import { processRunPreviewBody, processRunStartBody } from '../utils/processRunLaunchGrant'
import type { ProcessLaunchStart } from '../utils/processRunLaunchGrantTypes'
import { processLaunchDrafts } from './processLaunchDrafts'
import { processLaunchStarts } from './processLaunchStarts'
import { useProcesses } from './useProcesses'

export type UseProcessRunLaunch = {
  /** The form as the backend read it: what it asks for, the steps, the base branches and caps. */
  form: PreviewProcessRunResponse | undefined
  /** Why this process cannot be started from a form at all. */
  refusal: string | undefined
  repos: ProcessLaunchRepos
  /** The form as filled so far; `undefined` until what it asks for is read. */
  draft: ProcessLaunchDraft | undefined
  setDraft: (next: ProcessLaunchDraft) => void
  /** What the form sends. */
  inputValues: ProcessLaunchInputValues
  /** The first thing wrong: the form's own reading, else the backend's. */
  problem: ProcessLaunchProblem | undefined
  /** The problems drawn in red: of fields edited and left, or all once Start run was pressed. */
  marked: readonly ProcessLaunchProblem[]
  /** Every field the form still needs, by name, in the order it draws them. */
  gaps: readonly ProcessLaunchGap[]
}

/** The serve stack a project answers to: its own, else its main group's; none for a group. */
function useProjectStack(scope: WorkScope | undefined): UiStackSetting | undefined {
  const { allProjects: projects } = useProjects()
  const groups = useOptionalProjectsGroups()?.groups
  const projectId = scope?.kind === 'project' ? scope.projectId : undefined
  return useMemo(() => {
    if (!projectId) return undefined
    const project = projects.find((p) => p.id === projectId)
    const own = project?.metadata?.serveStack as UiStackSetting | undefined
    if (own) return own
    return groups?.find((g) => g.id === project?.mainGroupId)?.serveStack
  }, [projects, groups, projectId])
}

/**
 * A process's launch form where the run would start — a project, or a group —
 * read from `POST /process-runs/preview` and kept in step with what is typed, a
 * moment behind it. What is filled lives under `key`, outside this screen, so a
 * screen pushed over it edits the same form.
 */
export function useProcessRunLaunch(input: {
  key: string
  scope: WorkScope | undefined
  processId: string | undefined
  /** What an agent already named. */
  asked?: Readonly<Record<string, unknown>>
  /** A group's run: the group story its legs would run, as picked so far. */
  groupStoryId?: string
}): UseProcessRunLaunch {
  const { key, scope, processId, asked, groupStoryId } = input
  const { token } = useAuth()
  const stack = useProjectStack(scope)
  const scopeKey = scope ? workScopeKey(scope) : undefined
  const repos = useMemo(
    () => (scope ? processLaunchRepos(scope, stack) : { repos: [] }),
    // `scopeKey` stands for `scope`: a new object for the same place must not read the form again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [scopeKey, stack],
  )
  const [form, setForm] = useState<PreviewProcessRunResponse | undefined>()
  const [refusal, setRefusal] = useState<string | undefined>()
  const listen = useCallback(
    (onChange: () => void) => processLaunchDrafts.listen(key, onChange),
    [key],
  )
  const read = useCallback(() => processLaunchDrafts.read(key), [key])
  const draft = useSyncExternalStore(listen, read, read)
  const setDraft = useCallback(
    (next: ProcessLaunchDraft) => processLaunchDrafts.write(key, next),
    [key],
  )
  const inputs = form?.inputs
  const inputValues = useMemo(
    () => (inputs && draft ? processLaunchInputValues(inputs, draft) : {}),
    [inputs, draft],
  )
  const sent = JSON.stringify(inputValues)

  useEffect(() => {
    if (!token || !scope || !processId) return
    let live = true
    const wait = setTimeout(
      () => {
        void previewProcessRun({
          body: processRunPreviewBody(
            scope,
            processId,
            JSON.parse(sent) as ProcessLaunchInputValues,
            groupStoryId,
          ),
          throwOnError: true,
        })
          .then(({ data }) => {
            if (!live) return
            setForm(data)
            setRefusal(undefined)
          })
          .catch((err: unknown) => {
            if (live) setRefusal(extractErrorMessage(err, 'The form could not be read.'))
          })
      },
      form ? PROCESS_LAUNCH_PREVIEW_DEBOUNCE_MS : 0,
    )
    return () => {
      live = false
      clearTimeout(wait)
    }
    // `form` only says whether to wait, and `scopeKey` stands for `scope`: neither must read the form again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, scopeKey, processId, sent, groupStoryId])

  useEffect(() => {
    if (inputs && !processLaunchDrafts.read(key)) {
      processLaunchDrafts.write(key, processLaunchDraft(inputs, repos, asked))
    }
  }, [key, inputs, repos, asked])

  const problem = useMemo((): ProcessLaunchProblem | undefined => {
    if (!inputs || !draft) return undefined
    const own = processLaunchProblem(inputs, draft)
    if (own) return own
    return form?.problem
      ? { message: processLaunchPlainProblem(inputs, draft, form.problem), fieldKey: '' }
      : undefined
  }, [inputs, draft, form?.problem])

  const problems = useMemo(
    () => (inputs && draft ? processLaunchProblems(inputs, draft) : []),
    [inputs, draft],
  )
  const marked = useMemo(
    () => (draft ? processLaunchMarked(problems, draft) : []),
    [problems, draft],
  )
  const gaps = useMemo(
    () => (inputs && draft ? processLaunchGaps(inputs, draft, problems) : []),
    [inputs, draft, problems],
  )

  return { form, refusal, repos, draft, setDraft, inputValues, problem, marked, gaps }
}

export type UseProcessLaunchStart = {
  /** The launch on its way from here, or refused with why. */
  pending: ProcessLaunchStart | undefined
  /** Start a process with a card's decision; pressing again while one is on its way answers that one. */
  start: (processId: string, metadata: Readonly<Record<string, unknown>>) => Promise<ProcessRun>
  /** Let go of a refusal once its form is closed. */
  dismiss: () => void
}

/**
 * Starts processes where the run belongs — a project, or a group — from a
 * card's decision. The page shows the launch on its way at once; the run
 * resolves, and a refused launch throws with the backend's reason, kept for
 * the form to say when it opens again.
 */
export function useProcessLaunchStart(scope: WorkScope | undefined): UseProcessLaunchStart {
  const key = scope ? workScopeKey(scope) : ''
  const listen = useCallback(
    (onChange: () => void) => processLaunchStarts.listen(key, onChange),
    [key],
  )
  const read = useCallback(() => processLaunchStarts.read(key), [key])
  const pending = useSyncExternalStore(listen, read, read)
  const start = useCallback(
    (processId: string, metadata: Readonly<Record<string, unknown>>) => {
      if (!scope) return Promise.reject(new Error(PROCESS_LAUNCH_COPY.noPlace))
      return processLaunchStarts.start(key, processId, async () => {
        const { data } = await startProcessRun({
          body: processRunStartBody(scope, processId, metadata),
          throwOnError: true,
        })
        return data as ProcessRun
      })
    },
    // `key` stands for `scope`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key],
  )
  const dismiss = useCallback(() => processLaunchStarts.dismiss(key), [key])
  return { pending, start, dismiss }
}

/**
 * The processes a place can run with no story: a project's own and the shared
 * ones it reads, or for a group the shared library.
 */
export function useStorylessProcesses(scope: WorkScope | undefined): ProcessDefinition[] {
  const { processes } = useProcesses(
    scope?.kind === 'project' ? scope.projectId : undefined,
    scope?.kind === 'group' ? scope.groupId : undefined,
  )
  const placed = scope !== undefined
  return useMemo(
    () => (placed ? processes.filter(processRunsWithoutStory) : []),
    [placed, processes],
  )
}

/** The processes a place starts from a form: those it runs with no story that ask for something. */
export function useLaunchableProcesses(scope: WorkScope | undefined): ProcessDefinition[] {
  const storyless = useStorylessProcesses(scope)
  return useMemo(() => storyless.filter(processStartsFromForm), [storyless])
}
