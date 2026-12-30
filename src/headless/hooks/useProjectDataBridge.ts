import { useCallback } from 'react'
import { dispatchProjectDataBridge } from '../api/projectData'
import { dispatchFilesBridge } from '../api/filesBridge'
import { dispatchLiveDataBridge } from '../api/liveDataBridge'
import { dispatchActivitiesBridge } from '../api/activitiesBridge'
import { dispatchTrainerToolsBridge } from '../api/trainerToolsBridge'
import { dispatchAppSettingsBridge } from '../api/appSettingsBridge'
import { dispatchRunnersBridge } from '../api/runnersBridge'
import { dispatchProjectsBridge } from '../api/projectsBridge'
import { dispatchWorkBridge } from '../api/workBridge'
import { dispatchRunBridge } from '../api/runBridge'
import { dispatchUserBridge } from '../api/userBridge'
import { dispatchToolCallsBridge } from '../api/toolCallsBridge'
import { dispatchEfficiencyBridge } from '../api/efficiencyBridge'
import { useStories } from '../contexts/StoriesContext'
import { useProjects } from '../contexts/ProjectsContext'
import { useLLMConfigs } from '../contexts/LLMConfigsContext'
import { bridgeMessageName, type BridgeRequest } from '../utils/appBridge'
import type { SaveAppFile } from '../utils/appFilesTypes'

/**
 * Build the `onBridgeMessage` handler that services an embedded app's
 * `overseer:data.*` (read/write the project's own records), `files.*` (keep, list and remove the
 * files it hands over; save one to the person's device through the platform's `saveFile`),
 * `live-data.*` (read its
 * subscribed live data; read, refresh and schedule its own declared sources),
 * `user.current` (who the person is), `run.read` (where a run of the project stands),
 * `analysis.*` (run an analysis job), `activities.*`
 * (start/observe a detached background activity), and `settings.*` (read/write
 * layered user-global + per-app settings) requests against the active project.
 * Each dispatcher returns `undefined` for messages it doesn't own; an unhandled
 * message resolves to `undefined`. Analysis jobs run on the user's active
 * **agent-run** LLM config; activities run on the active **activity** CLI
 * selection when one is set, else the active **activity** config, falling back
 * to the agent-run one until the user picks an activity model (all selected
 * client-side). When `opts.activitiesApiOnly` is set (the embedded app declared
 * its activities are API-only, e.g. knowledge-analyze), the activity CLI model is
 * never sent — those activities run on the API config, matching the chip UI.
 */
export function useProjectDataBridge(
  projectId: string | undefined,
  opts: { saveFile: SaveAppFile; activitiesApiOnly?: boolean; cliActivities?: string[] },
): (req: BridgeRequest) => Promise<unknown> {
  const { stories, isLoaded: storiesLoaded, loadError: storiesError } = useStories()
  const { activeProjectId } = useProjects()
  const { saveFile, activitiesApiOnly = false, cliActivities } = opts
  const {
    activeAgentRunConfigId,
    activeActivityConfigId,
    activeActivityCliModel,
    activeActivityApiEffort,
  } = useLLMConfigs()
  return useCallback(
    async (req: BridgeRequest) => {
      const data = await dispatchProjectDataBridge(projectId, req)
      if (data !== undefined) return data
      const files = await dispatchFilesBridge(projectId, req, saveFile)
      if (files !== undefined) return files
      const live = await dispatchLiveDataBridge(projectId, req)
      if (live !== undefined) return live
      const settings = await dispatchAppSettingsBridge(projectId, req)
      if (settings !== undefined) return settings
      const trainerTool = await dispatchTrainerToolsBridge(projectId, req)
      if (trainerTool !== undefined) return trainerTool
      // An app can be API-only overall yet allow CLI for SPECIFIC activities (declared via
      // `cliActivities`, e.g. the trainer's `research-training-papers` deep-research). Send the CLI model
      // only when the launched activity permits it; otherwise those activities run on the API config.
      const startType =
        bridgeMessageName(req.type) === 'activities.start'
          ? ((req.payload as { activityType?: string } | undefined)?.activityType ?? undefined)
          : undefined
      const cliAllowed =
        !activitiesApiOnly || (!!startType && !!cliActivities && cliActivities.includes(startType))
      const activities = await dispatchActivitiesBridge(
        projectId,
        req,
        activeActivityConfigId ?? activeAgentRunConfigId ?? undefined,
        cliAllowed ? (activeActivityCliModel ?? undefined) : undefined,
        activeActivityApiEffort ?? undefined,
      )
      if (activities !== undefined) return activities
      const runners = await dispatchRunnersBridge(req)
      if (runners !== undefined) return runners
      const projects = await dispatchProjectsBridge(req)
      if (projects !== undefined) return projects
      const user = await dispatchUserBridge(req)
      if (user !== undefined) return user
      const toolCalls = await dispatchToolCallsBridge(req)
      if (toolCalls !== undefined) return toolCalls
      const efficiency = await dispatchEfficiencyBridge(req)
      if (efficiency !== undefined) return efficiency
      const work = await dispatchWorkBridge(
        projectId,
        req,
        projectId === activeProjectId
          ? { stories, isLoaded: storiesLoaded, loadError: storiesError }
          : undefined,
      )
      if (work !== undefined) return work
      const run = await dispatchRunBridge(projectId, req)
      if (run !== undefined) return run
      return undefined
    },
    [
      projectId,
      saveFile,
      activeProjectId,
      stories,
      storiesLoaded,
      storiesError,
      activeAgentRunConfigId,
      activeActivityConfigId,
      activeActivityCliModel,
      activeActivityApiEffort,
      activitiesApiOnly,
      cliActivities,
    ],
  )
}
