import { Fragment, useState } from 'react'
import { Pressable, Text, View } from 'react-native'

import {
  GROUP_PLAN_NEW_PROJECT_COPY,
  GROUP_PLAN_ORDER_LABEL,
  type GroupPlanNewProjectView,
  type GroupPlanOrderView,
  type GroupPlanPublishingField,
} from '../../../headless'
import { nativeRadii } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconChevronDown, IconChevronRight } from '../../icons'
import NewProjectPublishing from './NewProjectPublishing'
import PlanGateMarkChip from './PlanGateMarkChip'

export type GroupPlanOrderProps = {
  order: GroupPlanOrderView
  /** The new projects shown open at first, as a tap would open them. */
  initialOpen?: readonly string[]
  /** Changes one publishing choice of a new project the gate may still change. */
  onChoose?: (projectId: string, field: GroupPlanPublishingField, value: string) => void
  /** The publishing chip shown open at first, on its new project, as a tap would open it. */
  initialPublishingOpen?: { projectId: string; field: GroupPlanPublishingField }
}

function NewProjectFold({
  project,
  initialOpen,
  onChoose,
  initialPublishingOpen,
}: {
  project: GroupPlanNewProjectView
  initialOpen: boolean
  onChoose?: GroupPlanOrderProps['onChoose']
  initialPublishingOpen?: GroupPlanPublishingField
}) {
  const { theme, status } = useNativeTheme()
  const [open, setOpen] = useState(initialOpen)
  const Chevron = open ? IconChevronDown : IconChevronRight
  return (
    <View
      style={{
        gap: 8,
        padding: 10,
        borderRadius: nativeRadii[2],
        borderWidth: 1,
        borderColor: theme.border.subtle,
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
        style={{ gap: 6 }}
      >
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          <Chevron size={12} color={theme.text.muted} />
          <Text
            style={{
              fontSize: 11,
              fontWeight: '500',
              color: theme.text.secondary,
              backgroundColor: theme.surface.raised,
              borderRadius: nativeRadii.round,
              paddingHorizontal: 8,
              paddingVertical: 1,
              overflow: 'hidden',
            }}
          >
            {project.title}
          </Text>
          <PlanGateMarkChip mark="new" />
          <Text style={{ fontSize: 12, fontWeight: '500', color: theme.text.primary }}>
            {GROUP_PLAN_NEW_PROJECT_COPY.title}
          </Text>
        </View>
        <Text numberOfLines={1} style={{ fontSize: 12, color: theme.text.secondary }}>
          {project.line}
        </Text>
      </Pressable>
      <View style={{ marginLeft: 20 }}>
        <NewProjectPublishing
          chips={project.publishing}
          {...(onChoose && project.editable
            ? {
                onChoose: (field: GroupPlanPublishingField, value: string) =>
                  onChoose(project.projectId, field, value),
              }
            : {})}
          {...(initialPublishingOpen ? { initialOpen: initialPublishingOpen } : {})}
        />
      </View>
      {open ? (
        <View style={{ gap: 4, marginLeft: 20 }}>
          {project.lines.map((l) => (
            <View key={l.label} style={{ flexDirection: 'row', gap: 8 }}>
              <Text style={{ width: 80, fontSize: 12, color: theme.text.muted }}>{l.label}</Text>
              <Text
                style={{
                  flex: 1,
                  fontSize: l.mono ? 11.5 : 12,
                  color: theme.text.primary,
                  ...(l.mono ? { fontFamily: 'Menlo' } : {}),
                }}
              >
                {l.value}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
      {project.error ? (
        <Text accessibilityRole="alert" style={{ fontSize: 12, color: status.stuck.softFg }}>
          {GROUP_PLAN_NEW_PROJECT_COPY.failed}: {project.error}
        </Text>
      ) : null}
    </View>
  )
}

/** Native peer of the web `GroupPlanOrder`. */
export default function GroupPlanOrder({
  order,
  initialOpen = [],
  onChoose,
  initialPublishingOpen,
}: GroupPlanOrderProps) {
  const { theme } = useNativeTheme()
  return (
    <>
      <View
        accessibilityLabel={GROUP_PLAN_ORDER_LABEL}
        style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}
      >
        {order.steps.map((step, i) => (
          <Fragment key={step[0].legId}>
            {i > 0 ? <Text style={{ fontSize: 11.5, color: theme.text.muted }}>→</Text> : null}
            {step.map((chip) => (
              <View key={chip.legId} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text
                  style={{
                    fontSize: 11.5,
                    color: theme.text.primary,
                    backgroundColor: theme.accent.softBg,
                    borderColor: theme.accent.softBorder,
                    borderWidth: 1,
                    borderRadius: nativeRadii.round,
                    paddingHorizontal: 8,
                    paddingVertical: 1,
                    overflow: 'hidden',
                  }}
                >
                  {chip.projectName}
                </Text>
                {chip.isNew ? <PlanGateMarkChip mark="new" /> : null}
              </View>
            ))}
          </Fragment>
        ))}
      </View>
      {order.newProjects.map((p) => (
        <NewProjectFold
          key={p.projectId}
          project={p}
          initialOpen={initialOpen.includes(p.projectId)}
          {...(onChoose ? { onChoose } : {})}
          {...(initialPublishingOpen?.projectId === p.projectId
            ? { initialPublishingOpen: initialPublishingOpen.field }
            : {})}
        />
      ))}
    </>
  )
}
