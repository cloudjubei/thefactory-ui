import { useEffect, useRef } from 'react'
import type { DeploymentRun, ProcessRunSummary } from 'thefactory-tools/types'
import { getChatContextKey, processRunChatContext } from 'thefactory-tools/utils'
import { useApi } from '../api/ApiContext'
import { useAppSettings } from '../contexts/AppSettingsContext'
import { useChats } from '../contexts/createChatsContext'
import { useProjectsOptional } from '../contexts/ProjectsContext'
import { chatAsksNewsSince, chatNewsSince } from '../utils/chatNews'
import { chatNotifyLevel } from '../utils/chatNotify'
import { deploymentSignInNews } from '../utils/deployment'
import { DEPLOYMENT_RUN_UPDATE_EVENT } from '../utils/deploymentConstants'
import { CHAT_NEEDS_YOU_NOTIFICATION, CHAT_NEWS_NOTIFICATION } from '../utils/chatNotifyConstants'
import type { ChatNewsMarks } from '../utils/chatNewsTypes'
import type { ChatNotifyLevel } from '../utils/chatNotifyTypes'
import { processRunStopNotification, processRunStopsSince } from '../utils/processRunStopNews'
import type { ProcessRunStopMarks, ProcessRunStopNews } from '../utils/processRunStopNewsTypes'
import {
  finishedRunsSince,
  runStopMoment,
  templateRunNotification,
} from '../utils/templateRunNotice'
import type { NoticeTarget } from '../utils/templateRunNoticeTypes'
import { usePendingAsksByChat } from './usePendingAsksByChat'
import { useProcessRuns } from './useProcessRuns'
import { useProcessStopClock } from './useProcessStopClock'
import { useProjectViews } from './useProjectViews'

/**
 * What the host posts as an OS notification — `run` names the process run one
 * about a run's stop is of; `open` the tab a click opens.
 */
export type ChatNewsNotification = {
  title: string
  tag: string
  body?: string
  run?: ProcessRunStopNews
  open?: NoticeTarget
}

/**
 * Tells the host each time news reaches a chat, or an ask comes to wait on
 * the person in one — each chat read at its notification level, so a chat set
 * to `needs-me` tells only what needs them and one set to `nothing` nothing.
 * A process run's chats are never told, whatever is written in them: its run
 * is, once, when it comes to need the person — a stop that is theirs, or an
 * ask waiting in its chat (`processRunStopsSince`) — with the run to open.
 * A run of a project shown in the Template view is told in the project's name
 * instead, also when it finished, and opens its App (`templateRunNotification`).
 * A deployment that asks the person to sign in — its deploy check holds for
 * one, or the sign-in ends soon with one ahead — is told once per ask, as its
 * run update arrives. Only what arrives after it mounts counts. The host
 * decides whether to post.
 */
export function useChatNewsNotifier(notify: (notification: ChatNewsNotification) => void): void {
  const { chats } = useChats()
  const levels = useAppSettings().settings.notifications.chatNotifyLevels
  const pendingAsks = usePendingAsksByChat()
  const news = useRef<{ since: string; marks: ChatNewsMarks }>({
    since: new Date().toISOString(),
    marks: new Map(),
  })
  const askMarks = useRef<ReadonlyMap<string, number> | undefined>(undefined)
  const { runs, isLoaded: runsLoaded } = useProcessRuns()
  const stopNow = useProcessStopClock()
  const stopMarks = useRef<ProcessRunStopMarks | undefined>(undefined)
  const finishedMarks = useRef<ReadonlySet<string> | undefined>(undefined)
  const projects = useProjectsOptional()?.allProjects
  const { viewOf } = useProjectViews()
  const { ws } = useApi()
  const signInMarks = useRef<ReadonlyMap<string, string>>(new Map())

  useEffect(
    () =>
      ws.on<{ run?: Pick<DeploymentRun, 'id' | 'title' | 'signIn'> }>(
        DEPLOYMENT_RUN_UPDATE_EVENT,
        (data) => {
          if (!data?.run) return
          const news = deploymentSignInNews(data.run, signInMarks.current)
          signInMarks.current = news.marks
          if (news.notification) notify(news.notification)
        },
      ),
    [ws, notify],
  )

  useEffect(() => {
    const check = chatNewsSince(chats, news.current.marks, news.current.since, (chat) =>
      chatNotifyLevel(chat, levels),
    )
    news.current = { ...news.current, marks: check.marks }
    if (check.arrived) notify(CHAT_NEWS_NOTIFICATION)
  }, [chats, levels, notify])

  useEffect(() => {
    if (askMarks.current === undefined) {
      askMarks.current = new Map(pendingAsks)
      return
    }
    const levelByKey = new Map<string, ChatNotifyLevel>(
      chats.map((chat) => [getChatContextKey(chat.context), chatNotifyLevel(chat, levels)]),
    )
    const check = chatAsksNewsSince(
      pendingAsks,
      askMarks.current,
      (key) => levelByKey.get(key) ?? 'everything',
    )
    askMarks.current = check.marks
    if (check.arrived) notify(CHAT_NEEDS_YOU_NOTIFICATION)
  }, [pendingAsks, chats, levels, notify])

  useEffect(() => {
    if (!runsLoaded) return
    const levelByKey = new Map<string, ChatNotifyLevel | undefined>(
      chats.map((chat) => [getChatContextKey(chat.context), chat.notifyLevel]),
    )
    const levelOf = (run: ProcessRunSummary) => {
      const context = processRunChatContext(run)
      const notifyLevel = levelByKey.get(getChatContextKey(context))
      return chatNotifyLevel({ context, ...(notifyLevel ? { notifyLevel } : {}) }, levels)
    }
    const templateProjectOf = (run: ProcessRunSummary | undefined) => {
      const project = projects?.find((p) => p.id === run?.projectId)
      if (!project || viewOf(project) === 'dev') return undefined
      return { id: project.id, title: project.overrides?.title ?? project.title }
    }
    const check = processRunStopsSince(runs, stopNow, stopMarks.current, {
      asksOf: (run) => pendingAsks.get(getChatContextKey(processRunChatContext(run))) ?? 0,
      levelOf,
    })
    stopMarks.current = check.marks
    for (const stop of check.arrived) {
      const run = runs.find(({ id }) => id === stop.runId)
      const project = templateProjectOf(run)
      notify(
        run && project
          ? templateRunNotification(run.id, runStopMoment(run), project)
          : processRunStopNotification(stop),
      )
    }
    const done = finishedRunsSince(runs, finishedMarks.current)
    finishedMarks.current = done.marks
    for (const run of done.arrived) {
      const project = levelOf(run) === 'nothing' ? undefined : templateProjectOf(run)
      if (project) notify(templateRunNotification(run.id, 'finished', project))
    }
  }, [runs, runsLoaded, stopNow, pendingAsks, chats, levels, notify, projects, viewOf])
}
