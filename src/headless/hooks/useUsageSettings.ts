import { useMemo, useState } from 'react'
import type { UsageRange } from 'thefactory-tools/types'

import { useProjectsOptional } from '../contexts/ProjectsContext'
import { useOptionalProjectsGroups } from '../contexts/ProjectsGroupsContext'
import {
  usageBreakdownOptions,
  usageEffectiveScope,
  usagePageView,
  usageScopeOptions,
  usageScopeParam,
} from '../utils/usagePage'
import {
  USAGE_DEFAULT_BREAKDOWN,
  USAGE_DEFAULT_RANGE,
  USAGE_DEFAULT_SCOPE,
} from '../utils/usagePageConstants'
import type {
  UsageBreakdownBy,
  UsagePageView,
  UsageScopeChoice,
  UsageScopeTargets,
  UsageSwitchOption,
} from '../utils/usagePageTypes'
import { useProviderBilling, type UseProviderBilling } from './useProviderBilling'
import { useUsageView } from './useUsageView'

export type UseUsageSettings = {
  page: UsagePageView | undefined
  scopeOptions: UsageSwitchOption<UsageScopeChoice>[]
  scope: UsageScopeChoice
  onScopeChange: (scope: UsageScopeChoice) => void
  range: UsageRange
  onRangeChange: (range: UsageRange) => void
  byOptions: UsageSwitchOption<UsageBreakdownBy>[]
  onByChange: (by: UsageBreakdownBy) => void
  computing: boolean
  error: string | undefined
  providerBilling: UseProviderBilling
}

/**
 * Everything Settings › Usage shows, on web and native alike: the scope over
 * the active project and group, the range, the split, and the page worded
 * from the backend's view of them.
 */
export function useUsageSettings({ now }: { now?: number } = {}): UseUsageSettings {
  const projects = useProjectsOptional()
  const groups = useOptionalProjectsGroups()
  const [choice, setChoice] = useState<UsageScopeChoice>(USAGE_DEFAULT_SCOPE)
  const [range, setRange] = useState<UsageRange>(USAGE_DEFAULT_RANGE)
  const [by, setBy] = useState<UsageBreakdownBy>(USAGE_DEFAULT_BREAKDOWN)

  const activeProject = projects?.activeProject
  const activeGroupId = groups?.activeGroupId ?? undefined
  const activeGroup = activeGroupId ? groups?.getGroupById(activeGroupId) : undefined
  const targets = useMemo<UsageScopeTargets>(
    () => ({
      ...(activeProject ? { project: { id: activeProject.id, title: activeProject.title } } : {}),
      ...(activeGroup ? { group: { id: activeGroup.id, title: activeGroup.title } } : {}),
    }),
    [activeProject, activeGroup],
  )
  const allProjects = projects?.allProjects
  const titles = useMemo(
    () => Object.fromEntries((allProjects ?? []).map((p) => [p.id, p.title])),
    [allProjects],
  )

  const scope = usageEffectiveScope(choice, targets)
  const { view, computing, error } = useUsageView(usageScopeParam(choice, targets), range)
  const page = useMemo(
    () => (view ? usagePageView(view, by, titles) : undefined),
    [view, by, titles],
  )

  const providerBilling = useProviderBilling(view?.providerBilling, now)

  return {
    page,
    scopeOptions: usageScopeOptions(targets),
    scope,
    onScopeChange: setChoice,
    range,
    onRangeChange: setRange,
    byOptions: usageBreakdownOptions(scope),
    onByChange: setBy,
    computing,
    error,
    providerBilling,
  }
}
