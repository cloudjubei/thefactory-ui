import { useMemo, useRef, useState, type ReactNode } from 'react'
import { ScrollView, Text, View } from 'react-native'
import type { ProcessRun, ProcessStep } from 'thefactory-tools/types'
import {
  GROUP_STORY_LIST_FILTER_DEFAULT,
  OWNER_TOOLS_COPY,
  PROCESS_KIND_BLURB,
  ProjectsContext,
  patchToolsChipOf,
  processLaunchDraft,
  processLaunchProblem,
  processLaunchRepos,
  processRunAskView,
  processRunAttentionSections,
  processRunHome,
  toolsRemoteNext,
  visibleGroups,
  visibleProjectIds,
  visibleProjects,
  type GroupStoryListFilter,
  type OwnerToolsSide,
  type ProcessLaunchDraft,
  type ProcessVariantFact,
  type ProcessRunHome,
  type ToolsFileRef,
  type ToolsRemoteView,
  type ToolsTreeRoot,
} from '../../src/headless'
import ProcessLaunchFields from '../../src/native/compound/chat/ProcessLaunchFields'
import ToolAskCard from '../../src/native/compound/chat/ToolAskCard'
import ToolsFilePicker from '../../src/native/compound/files/ToolsFilePicker'
import GroupStoriesList from '../../src/native/compound/groupStories/GroupStoriesList'
import GroupStoryPage from '../../src/native/compound/groupStories/GroupStoryPage'
import { GroupToolsStoriesSection } from '../../src/native/compound/groupStories/GroupStoryScreens'
import ToolsStoryList from '../../src/native/compound/ownerTools/ToolsStoryList'
import ProcessScriptPick from '../../src/native/compound/process/ProcessScriptPick'
import { VariantFacts } from '../../src/native/compound/process/ProcessVariantReport'
import { ToolsRemoteSection } from '../../src/native/compound/settings/ToolsRemoteSection'
import NavDrawer from '../../src/native/compound/shell/NavDrawer'
import ProjectName from '../../src/native/compound/chips/ProjectName'
import DependencyBullet from '../../src/native/compound/stories/DependencyBullet'
import { ScrollRevealProvider } from '../../src/native/compound/ScrollRevealContext'
import { useScrollRevealFor } from '../../src/native/hooks/useScrollRevealFor'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import { IconChat, IconCollection } from '../../src/native/icons'
import { nativeRadii } from '../../src/tokens/native'
import {
  OwnerToolsFileScreen,
  OwnerToolsPanel,
  OwnerToolsTab,
} from '../../src/native/screens/OwnerToolsView'
import { RunSection } from '../../src/native/screens/ProcessRunsView'
import {
  ACME_WEB,
  ALL_PROJECTS,
  GROUP_ROOT,
  GROUP_STORY_WITH_TOOLS,
  GROUP_TOOLS,
  GROUP_TOOLS_FILES,
  GROUP_TOOLS_RUNS,
  GROUP_TOOLS_STORIES,
  OPEN_FILE,
  PICKED_SCRIPT,
  PROJECT_ROOT,
  PROJECT_RUNS,
  PROJECT_TOOLS,
  PROJECT_TOOLS_FILES,
  PROJECT_TOOLS_RUNS,
  PROJECT_TOOLS_STORIES,
  SCRIPT_DEFINITION_INPUTS,
  SCRIPT_STEP,
  TOOLS_BAD_URL,
  TOOLS_REFUSED,
  TOOLS_REMOTE_URL,
  TOOLS_REF_FEATURE,
  TOOLS_REF_STORY,
  TRIAL_INPUTS,
  PATCH_NOTES,
  PATCH_READ_FROM,
  VARIANT_PATCH_EMPTY,
  VARIANT_PATCH_FOLDED,
  VARIANT_PATCH_INPUTS,
  VARIANT_PATCH_PICKED,
  COLD_GROUP_SECTIONS,
  LATE_SECTIONS,
  LOADING_HEIGHT,
  projectsValue,
  useLateSectionHeight,
  type LateSectionProps,
} from '../scenes/ownerToolsFixtures'
import type { NativeView } from './views'

const noop = () => {}
const asyncNoop = async () => {}

/** A phone's screen. */
function Phone({ children, scroll = false }: { children: ReactNode; scroll?: boolean }) {
  const { theme } = useNativeTheme()
  return (
    <View
      style={{
        width: 390,
        height: 760,
        overflow: 'hidden',
        borderRadius: nativeRadii[3],
        borderWidth: 1,
        borderColor: theme.border.subtle,
        backgroundColor: theme.surface.base,
      }}
    >
      {scroll ? (
        <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 24 }}>
          {children}
        </ScrollView>
      ) : (
        children
      )}
    </View>
  )
}

function Projects({ children }: { children: ReactNode }) {
  const value = useMemo(() => projectsValue(), [])
  return <ProjectsContext.Provider value={value}>{children}</ProjectsContext.Provider>
}

function AgentTools() {
  const { theme } = useNativeTheme()
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <Text style={{ fontSize: 12.5, color: theme.text.muted }}>
        {OWNER_TOOLS_COPY.agentTools}: the tool runner the app shows today
      </Text>
    </View>
  )
}

type Owner = 'project' | 'group'

function ToolsTab({
  owner,
  hasTools = true,
  side: start = 'owner',
  remote = false,
}: {
  owner: Owner
  hasTools?: boolean
  side?: OwnerToolsSide
  remote?: boolean
}) {
  const [side, setSide] = useState<OwnerToolsSide>(start)
  return (
    <Phone>
      <OwnerToolsTab
        label={owner === 'group' ? GROUP_TOOLS : PROJECT_TOOLS}
        hasTools={hasTools}
        side={side}
        onSideChange={setSide}
        agentTools={<AgentTools />}
        owner={
          <OwnerToolsPanel
            files={owner === 'group' ? GROUP_TOOLS_FILES : PROJECT_TOOLS_FILES}
            filesLoaded
            onOpenFile={noop}
            stories={owner === 'group' ? GROUP_TOOLS_STORIES : PROJECT_TOOLS_STORIES}
            runs={owner === 'group' ? GROUP_TOOLS_RUNS : PROJECT_TOOLS_RUNS}
            now={0}
            remoteUrl={remote ? TOOLS_REMOTE_URL : undefined}
            onOpenStory={noop}
            onSelectRun={noop}
            onOpenRemoteSettings={noop}
          />
        }
      />
    </Phone>
  )
}

/** The drawer with the projects run through the shared helpers: the tools projects never show. */
function Drawer() {
  const projects = visibleProjects(ALL_PROJECTS)
  const [acme] = visibleGroups(
    [{ id: 'acme', projects: ALL_PROJECTS.map((p) => p.id) }],
    ALL_PROJECTS,
  )
  const ids = visibleProjectIds(acme?.projects ?? [], ALL_PROJECTS)
  return (
    <Phone>
      <NavDrawer
        open
        onClose={noop}
        title="Overseer"
        leadItem={{
          key: 'assistant',
          label: 'Assistant',
          icon: <IconChat size={18} color="#666" />,
          onPress: noop,
        }}
        navItems={[]}
        groups={[
          {
            key: 'acme',
            label: 'Acme',
            icon: <IconCollection size={18} color="#666" />,
            onPress: noop,
            projects: ids.map((id) => ({
              key: id,
              label: projects.find((p) => p.id === id)?.title ?? id,
              active: id === ACME_WEB.id,
              onPress: noop,
            })),
          },
        ]}
      />
    </Phone>
  )
}

function Runs({
  runs,
  home,
}: {
  runs: readonly ProcessRun[]
  home: (run: ProcessRun) => ProcessRunHome | undefined
}) {
  const sections = useMemo(() => processRunAttentionSections(runs, 0), [runs])
  return (
    <View style={{ paddingHorizontal: 4 }}>
      {sections.map((section) => (
        <RunSection
          key={section.id}
          section={section}
          badgeColor="red"
          now={0}
          stopNow={0}
          chatNews={new Map()}
          selectedRunId={undefined}
          onSelectRun={noop}
          homeOf={home}
        />
      ))}
    </View>
  )
}

function GroupList() {
  const [filter, setFilter] = useState<GroupStoryListFilter>(GROUP_STORY_LIST_FILTER_DEFAULT)
  return (
    <ScrollView>
      <GroupStoriesList
        stories={[GROUP_STORY_WITH_TOOLS]}
        filter={filter}
        onFilterChange={(change) => setFilter((f) => ({ ...f, ...change }))}
        loading={false}
        onOpenStory={noop}
        onRun={noop}
        onOpenRun={noop}
        onNew={noop}
      />
      <GroupToolsStoriesSection
        label={GROUP_TOOLS}
        stories={GROUP_TOOLS_STORIES}
        onOpenStory={noop}
      />
    </ScrollView>
  )
}

function Refs() {
  const { theme } = useNativeTheme()
  return (
    <Projects>
      <Phone scroll>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <DependencyBullet
            resolved={{
              kind: 'story',
              display: '1',
              storyId: 't1',
              story: TOOLS_REF_STORY,
              projectId: 'acme-web-tools',
              project: PROJECT_TOOLS,
              tools: true,
            }}
          />
          <DependencyBullet
            resolved={{
              kind: 'feature',
              display: '1.1',
              storyId: 't1',
              featureId: 'f1',
              feature: TOOLS_REF_FEATURE,
              projectId: 'acme-web-tools',
              project: PROJECT_TOOLS,
              tools: true,
            }}
          />
          <DependencyBullet
            resolved={{ kind: 'missing', display: '?', project: PROJECT_TOOLS, tools: true }}
          />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12 }}>
          <Text style={{ fontSize: 12, color: theme.text.secondary }}>Feature request</Text>
          <ProjectName projectId="acme-api" style={{ fontSize: 12, color: theme.text.secondary }} />
          <Text style={{ fontSize: 12, color: theme.text.muted }}>→</Text>
          <ProjectName projectId="group-acme-tools" />
        </View>
      </Phone>
    </Projects>
  )
}

function Label({ state }: { state: string }) {
  if (state === 'refs') return <Refs />
  if (state === 'project-runs') {
    return (
      <Phone scroll>
        <Runs runs={PROJECT_RUNS} home={(run) => processRunHome(run, ACME_WEB.id, ALL_PROJECTS)} />
      </Phone>
    )
  }
  if (state === 'project-stories') {
    return (
      <Phone scroll>
        <ToolsStoryList stories={PROJECT_TOOLS_STORIES} label={PROJECT_TOOLS} onOpenStory={noop} />
      </Phone>
    )
  }
  if (state === 'group-runs') {
    return (
      <Phone scroll>
        <Runs runs={GROUP_TOOLS_RUNS} home={() => ({ label: GROUP_TOOLS, tools: true })} />
      </Phone>
    )
  }
  if (state === 'group-stories') {
    return (
      <Projects>
        <Phone>
          <GroupList />
        </Phone>
      </Projects>
    )
  }
  return (
    <Projects>
      <Phone>
        <GroupStoryPage
          story={GROUP_STORY_WITH_TOOLS}
          onRun={noop}
          onOpenRun={noop}
          onOpenLegRun={noop}
          onEdit={noop}
          onDelete={asyncNoop}
          onOpenPartStory={noop}
          onOpenChat={noop}
        />
      </Phone>
    </Projects>
  )
}

const BOTH = [PROJECT_ROOT, GROUP_ROOT]
const REPOS = processLaunchRepos({ kind: 'project', projectId: 'acme-web' }, undefined)

function LaunchCard({ picked }: { picked: ToolsFileRef | undefined }) {
  const [draft, setDraft] = useState<ProcessLaunchDraft>(() =>
    processLaunchDraft(TRIAL_INPUTS, REPOS, {
      persona: 'A shop owner trying Acme for the first time, on a phone.',
      ...(picked ? { script: picked } : {}),
    }),
  )
  const problem = useMemo(() => processLaunchProblem(TRIAL_INPUTS, draft), [draft])
  return (
    <ToolAskCard
      view={processRunAskView('Persona trial')}
      busy={false}
      onApprove={noop}
      onDeny={noop}
      onLater={noop}
    >
      <ProcessLaunchFields
        inputs={TRIAL_INPUTS}
        draft={draft}
        repos={REPOS}
        problem={problem}
        marked={false}
        notes={[]}
        busy={false}
        toolsRoots={BOTH}
        onChange={setDraft}
      />
    </ToolAskCard>
  )
}

function VariantPatchCard({ values }: { values: Record<string, unknown> }) {
  const [draft, setDraft] = useState<ProcessLaunchDraft>(() =>
    processLaunchDraft(VARIANT_PATCH_INPUTS, REPOS, values),
  )
  const problem = useMemo(() => processLaunchProblem(VARIANT_PATCH_INPUTS, draft), [draft])
  return (
    <ToolAskCard
      view={processRunAskView('Compare versions')}
      busy={false}
      onApprove={noop}
      onDeny={noop}
      onLater={noop}
    >
      <ProcessLaunchFields
        inputs={VARIANT_PATCH_INPUTS}
        draft={draft}
        repos={REPOS}
        problem={problem}
        marked={false}
        notes={PATCH_NOTES}
        busy={false}
        toolsRoots={BOTH}
        onChange={setDraft}
      />
    </ToolAskCard>
  )
}

const READ_FACTS: ProcessVariantFact[] = [
  { key: 'ref', kind: 'ref', text: 'b71f03d' },
  { key: 'patch', kind: 'tools', file: patchToolsChipOf({ patchFrom: PATCH_READ_FROM })! },
]

const NAMED_FACTS: ProcessVariantFact[] = [
  { key: 'ref', kind: 'ref', text: 'b71f03d' },
  {
    key: 'patch',
    kind: 'tools',
    file: patchToolsChipOf({
      patchTools: { tools: 'group', path: 'patches/staging-endpoints.patch' },
    })!,
  },
]

function PatchFacts() {
  const { theme } = useNativeTheme()
  return (
    <Projects>
      <View style={{ gap: 16 }}>
        <Text style={{ fontSize: 11, color: theme.text.muted }}>Read at the run's tools</Text>
        <VariantFacts facts={READ_FACTS} />
        <Text style={{ fontSize: 11, color: theme.text.muted }}>Named, not read yet</Text>
        <VariantFacts facts={NAMED_FACTS} />
      </View>
    </Projects>
  )
}

function PickerOpen({ roots, picked }: { roots: ToolsTreeRoot[]; picked?: ToolsFileRef }) {
  const [value, setValue] = useState<ToolsFileRef | undefined>(picked)
  return (
    <ToolsFilePicker label="Script" value={value} roots={roots} onPick={setValue} defaultOpen />
  )
}

function EditorStep({ start }: { start: ProcessStep }) {
  const { theme } = useNativeTheme()
  const [step, setStep] = useState(start)
  return (
    <View style={{ gap: 8 }}>
      <Text style={{ fontSize: 13, fontWeight: '600', color: theme.text.primary }}>
        {step.name}
      </Text>
      <Text style={{ fontSize: 11.5, color: theme.text.secondary }}>
        {PROCESS_KIND_BLURB.script}
      </Text>
      <ProcessScriptPick
        definition={{ inputs: SCRIPT_DEFINITION_INPUTS }}
        step={step}
        roots={BOTH}
        onChange={setStep}
      />
    </View>
  )
}

const INPUT_STEP: ProcessStep = {
  ...SCRIPT_STEP,
  script: { note: 'journey', inputs: { PERSONA: 'persona' } },
} as ProcessStep

function Pick({ state }: { state: string }) {
  const body =
    state === 'variant-empty' ? (
      <VariantPatchCard values={VARIANT_PATCH_EMPTY} />
    ) : state === 'variant-picked' ? (
      <VariantPatchCard values={VARIANT_PATCH_PICKED} />
    ) : state === 'variant-folded' ? (
      <VariantPatchCard values={VARIANT_PATCH_FOLDED} />
    ) : state === 'variant-facts' ? (
      <PatchFacts />
    ) : state === 'launch-empty' ? (
      <LaunchCard picked={undefined} />
    ) : state === 'open-both' ? (
      <PickerOpen roots={BOTH} picked={PICKED_SCRIPT} />
    ) : state === 'open-project' ? (
      <PickerOpen roots={[PROJECT_ROOT]} />
    ) : state === 'open-group' ? (
      <PickerOpen roots={[GROUP_ROOT]} />
    ) : state === 'editor' ? (
      <EditorStep start={SCRIPT_STEP} />
    ) : state === 'editor-input' ? (
      <EditorStep start={INPUT_STEP} />
    ) : (
      <LaunchCard picked={PICKED_SCRIPT} />
    )
  return <Phone scroll>{body}</Phone>
}

const REMOTE_STARTS: Record<string, { label: string; view: ToolsRemoteView }> = {
  entry: { label: PROJECT_TOOLS, view: { kind: 'entry' } },
  form: { label: PROJECT_TOOLS, view: { kind: 'form', url: TOOLS_REMOTE_URL } },
  connecting: {
    label: PROJECT_TOOLS,
    view: { kind: 'connected', url: TOOLS_REMOTE_URL, pending: true },
  },
  connected: {
    label: PROJECT_TOOLS,
    view: { kind: 'connected', url: TOOLS_REMOTE_URL, pending: false },
  },
  refused: {
    label: PROJECT_TOOLS,
    view: { kind: 'form', url: TOOLS_BAD_URL, error: TOOLS_REFUSED },
  },
  'group-connected': {
    label: GROUP_TOOLS,
    view: { kind: 'connected', url: 'git@github.com:acme/acme-group-tools.git', pending: false },
  },
}

function LateSection(section: LateSectionProps) {
  const { theme } = useNativeTheme()
  const height = useLateSectionHeight(section)
  return (
    <View
      style={{
        height: height ?? LOADING_HEIGHT,
        borderWidth: 1,
        borderStyle: 'dashed',
        borderColor: theme.border.subtle,
        borderRadius: 8,
        padding: 12,
        marginBottom: 16,
      }}
    >
      <Text style={{ fontSize: 12.5, color: theme.text.muted }}>
        {height !== undefined ? section.name : `${section.name} · loading…`}
      </Text>
    </View>
  )
}

function OpenedFromTools({
  label,
  sections,
}: {
  label: string
  sections: readonly LateSectionProps[]
}) {
  const scrollRef = useRef<ScrollView>(null)
  const { value, onScrollBeginDrag } = useScrollRevealFor(scrollRef)
  const [view, setView] = useState<ToolsRemoteView>({ kind: 'entry' })
  return (
    <Phone>
      <ScrollRevealProvider value={value}>
        <ScrollView
          ref={scrollRef}
          onScrollBeginDrag={onScrollBeginDrag}
          contentContainerStyle={{ padding: 12, paddingBottom: 400 }}
        >
          {sections.map((section) => (
            <LateSection key={section.name} {...section} />
          ))}
          <ToolsRemoteSection
            label={label}
            view={view}
            onOpen={() => setView((now) => toolsRemoteNext(now, { type: 'open' }))}
            onCancel={() => setView((now) => toolsRemoteNext(now, { type: 'cancel' }))}
            onUrlChange={(url) => setView((now) => toolsRemoteNext(now, { type: 'edit', url }))}
            onSubmit={() => setView((now) => toolsRemoteNext(now, { type: 'submit' }))}
            focus
          />
        </ScrollView>
      </ScrollRevealProvider>
    </Phone>
  )
}

function Remote({ state }: { state: string }) {
  const start = REMOTE_STARTS[state] ?? REMOTE_STARTS.entry!
  const [view, setView] = useState<ToolsRemoteView>(start.view)
  if (state === 'opened-from-tools') {
    return <OpenedFromTools label={PROJECT_TOOLS} sections={LATE_SECTIONS} />
  }
  if (state === 'cold-group-open') {
    return <OpenedFromTools label={GROUP_TOOLS} sections={COLD_GROUP_SECTIONS} />
  }
  return (
    <Phone scroll>
      <ToolsRemoteSection
        label={start.label}
        view={view}
        onOpen={() => setView((now) => toolsRemoteNext(now, { type: 'open' }))}
        onCancel={() => setView((now) => toolsRemoteNext(now, { type: 'cancel' }))}
        onUrlChange={(url) => setView((now) => toolsRemoteNext(now, { type: 'edit', url }))}
        onSubmit={() => setView((now) => toolsRemoteNext(now, { type: 'submit' }))}
      />
    </Phone>
  )
}

function Section({ state }: { state: string }) {
  if (state === 'nav') return <Drawer />
  if (state === 'file') {
    return (
      <Phone>
        <OwnerToolsFileScreen file={OPEN_FILE.project} />
      </Phone>
    )
  }
  if (state === 'group') return <ToolsTab owner="group" />
  if (state === 'project-remote') return <ToolsTab owner="project" remote />
  if (state === 'agent') return <ToolsTab owner="project" side="agent" />
  if (state === 'none-project') return <ToolsTab owner="project" hasTools={false} />
  if (state === 'none-group') return <ToolsTab owner="group" hasTools={false} />
  return <ToolsTab owner="project" />
}

export const OWNER_TOOLS_VIEWS: readonly NativeView[] = [
  {
    id: 'owner-tools-section',
    title: 'Tools tab (?state=project|group|project-remote|agent|none-project|none-group|file|nav)',
    render: (address) => <Section state={address.get('state') ?? 'project'} />,
  },
  {
    id: 'owner-tools-label',
    title:
      'Tools label (?state=refs|project-runs|project-stories|group-runs|group-stories|group-parts)',
    render: (address) => <Label state={address.get('state') ?? 'project-runs'} />,
  },
  {
    id: 'owner-tools-pick',
    title:
      'Pick a tools file (?state=launch|launch-empty|open-both|open-project|open-group|editor|editor-input|variant-empty|variant-picked|variant-folded|variant-facts)',
    render: (address) => <Pick state={address.get('state') ?? 'launch'} />,
  },
  {
    id: 'owner-tools-remote',
    title:
      'Tools remote (?state=entry|form|connecting|connected|refused|group-connected|opened-from-tools|cold-group-open)',
    render: (address) => <Remote state={address.get('state') ?? 'entry'} />,
  },
]
