import { useEffect, useState, type ReactNode } from 'react'
import { ScrollView, View } from 'react-native'
import {
  PROCESS_LAUNCH_COPY,
  processLaunchDraft,
  processLaunchDrafts,
  processLaunchProblems,
  processLaunchRepos,
  processLaunchVariants,
  processRunLaunchGrant,
  processVariantLanes,
  processVariantReport,
  toEvidenceTile,
  type ProcessRunEvidenceGroupView,
} from 'thefactory-ui/headless'
import ProcessLaunchFields, {
  ProcessLaunchVariantForm,
} from '../../src/native/compound/chat/ProcessLaunchFields'
import ProcessRunLaunchPanel from '../../src/native/compound/chat/ProcessRunLaunchPanel'
import ProcessVariantLanes from '../../src/native/compound/process/ProcessVariantLanes'
import ProcessVariantReport, {
  ProcessVariantPage,
} from '../../src/native/compound/process/ProcessVariantReport'
import { RunReportDecision } from '../../src/native/compound/process/RunReportReview'
import ProcessInputsEditor from '../../src/native/compound/process/ProcessInputsEditor'
import { FAKE_GROUPS, FAKE_PROJECT_ID } from '../../src/fakeBackend/fixtures/projects'
import {
  FAKE_COMPARE_BRANCHES,
  FAKE_COMPARE_NOTES,
  FAKE_COMPARE_PARTLY,
  FAKE_COMPARE_TWO_GAPS,
  fakeCompareLog,
  FAKE_COMPARE_STACK,
  FAKE_COMPARE_TOOLS,
  fakeComparePreview,
  FAKE_VARIANT_INPUTS,
  FAKE_VARIANT_NOTES,
  FAKE_VARIANT_PROCESS,
  FAKE_VARIANT_RUN_ID,
  FAKE_VARIANT_TEXTS,
  FAKE_VARIANT_VALUES,
  fakeVariantChildRun,
  fakeVariantEvidence,
  fakeVariantPreview,
  fakeVariantRun,
  type FakeVariantRunState,
} from '../../src/fakeBackend/fixtures/variantRun'
import { processRunParkChoices } from 'thefactory-tools/utils'
import { OnFixtures, type FixtureRoutes } from '../scenes/onFixtures'
import type { NativeView } from './views'

const noop = () => {}
const NOW = 0

const groupsOf = (state: FakeVariantRunState): ProcessRunEvidenceGroupView[] =>
  fakeVariantEvidence(state).groups.map((group) => ({
    ...(group as Omit<ProcessRunEvidenceGroupView, 'tiles'>),
    tiles: group.evidence.map((ref) => {
      const text = FAKE_VARIANT_TEXTS[ref.id]
      return { ...toEvidenceTile(ref), ...(text ? { text } : {}) }
    }),
  }))

const stateOf = (address: URLSearchParams): FakeVariantRunState =>
  (address.get('state') ?? 'running') as FakeVariantRunState

/** The runs a lane or a variant's page reads: each variant's own run. */
const childRoutes = (state: FakeVariantRunState): FixtureRoutes => ({
  '/api/v1/process-runs/{runId}': ({ runId }) =>
    runId === FAKE_VARIANT_RUN_ID
      ? fakeVariantRun(state)
      : fakeVariantChildRun(
          state,
          (runId ?? '').replace('run-variant-', '') as 'current' | 'short' | 'morning',
        ),
})

function Phone({ children }: { children: ReactNode }) {
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }}>
      <View style={{ width: 390, maxWidth: '100%' }}>{children}</View>
    </ScrollView>
  )
}

function Lanes({ state }: { state: FakeVariantRunState }) {
  return (
    <OnFixtures routes={childRoutes(state)}>
      <Phone>
        <ProcessVariantLanes
          view={processVariantLanes(fakeVariantRun(state), groupsOf(state), NOW)}
          onOpen={noop}
          onOpenReport={noop}
        />
      </Phone>
    </OnFixtures>
  )
}

function Report({ state, decision }: { state: FakeVariantRunState; decision: boolean }) {
  const run = fakeVariantRun(state)
  const view = processVariantReport(run, groupsOf(state), NOW)
  return (
    <OnFixtures
      routes={{
        '/api/v1/process-runs/{runId}/integration-options': () => ({
          title: 'Sign-up trial',
          commits: [],
          fastForward: true,
          identities: [],
          accounts: [],
          defaults: {},
          nothingToMerge: true,
        }),
      }}
    >
      <Phone>
        <View style={{ padding: 12 }}>
          <ProcessVariantReport
            view={view}
            projectId={FAKE_PROJECT_ID}
            onOpenVariant={noop}
            {...(decision
              ? {
                  top: (
                    <RunReportDecision
                      run={run}
                      now={NOW}
                      view={view}
                      choices={processRunParkChoices(run)}
                      workBranch={run.workBranch!}
                      onChoose={async () => true}
                      onOpenVariant={noop}
                    />
                  ),
                }
              : {})}
          />
        </View>
      </Phone>
    </OnFixtures>
  )
}

function VariantPage({ state }: { state: FakeVariantRunState }) {
  const view = processVariantReport(fakeVariantRun(state), groupsOf(state), NOW)
  const section = view.sections[1]
  return (
    <OnFixtures routes={childRoutes(state)}>
      <Phone>
        {section ? <ProcessVariantPage section={section} projectId={FAKE_PROJECT_ID} /> : null}
      </Phone>
    </OnFixtures>
  )
}

const REPOS = processLaunchRepos(
  { kind: 'project', projectId: FAKE_PROJECT_ID },
  {
    parts: [
      { role: 'backend', serve: ['serve'] },
      { role: 'web', serve: ['serve'] },
    ],
  },
)
const NOTES = FAKE_VARIANT_NOTES

function Form({ filled, bad }: { filled: boolean; bad: boolean }) {
  const asked = bad
    ? {
        ...FAKE_VARIANT_VALUES,
        variants: FAKE_VARIANT_VALUES.variants.map((one, at) =>
          at === 2 ? { ...one, id: 'short', label: 'Short sign-up' } : one,
        ),
      }
    : FAKE_VARIANT_VALUES
  const [draft, setDraft] = useState(() =>
    processLaunchDraft(FAKE_VARIANT_INPUTS, REPOS, filled ? asked : undefined),
  )
  return (
    <Phone>
      <View style={{ padding: 12 }}>
        <ProcessLaunchFields
          inputs={FAKE_VARIANT_INPUTS}
          draft={draft}
          repos={REPOS}
          marked={bad ? processLaunchProblems(FAKE_VARIANT_INPUTS, draft) : []}
          notes={NOTES}
          busy={false}
          onChange={setDraft}
          onOpenVariant={noop}
        />
      </View>
    </Phone>
  )
}

function VariantForm() {
  const [draft, setDraft] = useState(() =>
    processLaunchDraft(FAKE_VARIANT_INPUTS, REPOS, FAKE_VARIANT_VALUES),
  )
  const input = FAKE_VARIANT_INPUTS[3]!
  const variant = processLaunchVariants(draft, input.name)[1]!
  return (
    <Phone>
      <View style={{ padding: 12 }}>
        <ProcessLaunchVariantForm
          input={input}
          variant={variant}
          props={{
            inputs: FAKE_VARIANT_INPUTS,
            draft,
            repos: REPOS,
            marked: [],
            notes: NOTES,
            busy: false,
            onChange: setDraft,
          }}
        />
      </View>
    </Phone>
  )
}

function Card() {
  useEffect(() => () => processLaunchDrafts.clear('native-card'), [])
  return (
    <OnFixtures
      routes={{
        'POST /api/v1/process-runs/preview': () => fakeVariantPreview(),
        '/api/v1/projects/{projectId}/notes': () => FAKE_VARIANT_NOTES,
      }}
    >
      <Phone>
        <ProcessRunLaunchPanel
          grant={processRunLaunchGrant({
            processId: 'try-variants',
            chatRunner: 'cli',
            agent: { inputValues: FAKE_VARIANT_VALUES },
            onLaunch: async () => {},
            onCancel: noop,
          })}
          scope={{ kind: 'project', projectId: FAKE_PROJECT_ID }}
          launchKey="native-card"
          onDecideLater={noop}
        />
      </Phone>
    </OnFixtures>
  )
}

type CompareState =
  | 'fresh'
  | 'partly'
  | 'pressed'
  | 'ref-open'
  | 'ref-typed'
  | 'ref-commit'
  | 'gaps'
  | 'gap-focused'

/** One thing done to the card: a control pressed by its label or words, or a box typed into by its label. */
type NativeStep = { press: string } | { type: string; text: string }

/** What is done to the card for a state: the ref sheet opened, searched or picked from, or a gap's name pressed. */
const COMPARE_STEPS: Partial<Record<CompareState, readonly NativeStep[]>> = {
  'ref-open': [{ press: 'Backend ref' }],
  'ref-typed': [{ press: 'Backend ref' }, { type: 'Search branches and commits', text: 'fix' }],
  'ref-commit': [{ press: 'Backend ref' }, { press: 'Short sign-up: two steps instead of four' }],
  'gap-focused': [{ press: 'What we are looking for' }],
}

const COMPARE_ASKED: Partial<Record<CompareState, Record<string, unknown>>> = {
  partly: FAKE_COMPARE_PARTLY,
  gaps: FAKE_COMPARE_TWO_GAPS,
  'gap-focused': FAKE_COMPARE_TWO_GAPS,
}

function nativeTarget(step: NativeStep): HTMLElement | undefined {
  if ('type' in step) {
    return [...document.querySelectorAll<HTMLElement>('input,textarea')].find(
      (el) => el.getAttribute('aria-label') === step.type,
    )
  }
  const pressable = [...document.querySelectorAll<HTMLElement>('[role="button"]')]
  return (
    pressable.find((el) => el.getAttribute('aria-label') === step.press) ??
    pressable.find((el) => el.textContent === step.press) ??
    pressable.find((el) => el.getAttribute('aria-label')?.includes(step.press))
  )
}

/** Does each step to the card in order, each once what it acts on is offered. */
function DriveNative({ steps }: { steps: readonly NativeStep[] }) {
  const joined = JSON.stringify(steps)
  useEffect(() => {
    const wanted = JSON.parse(joined) as NativeStep[]
    if (wanted.length === 0) return undefined
    let at = 0
    const timer = setInterval(() => {
      const step = wanted[at]
      const target = step ? nativeTarget(step) : undefined
      if (!step || !target) return
      if ('type' in step) {
        target.focus()
        const proto = Object.getPrototypeOf(target) as object
        Object.getOwnPropertyDescriptor(proto, 'value')?.set?.call(target, step.text)
        target.dispatchEvent(new Event('input', { bubbles: true }))
      } else {
        const init = { bubbles: true, cancelable: true, button: 0, pointerId: 1, isPrimary: true }
        for (const kind of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click']) {
          target.dispatchEvent(
            kind.startsWith('pointer') ? new PointerEvent(kind, init) : new MouseEvent(kind, init),
          )
        }
      }
      at += 1
      if (at >= wanted.length) clearInterval(timer)
    }, 400)
    return () => clearInterval(timer)
  }, [joined])
  return null
}

/** Presses Start run once the form is read and the button is only held by its gaps. */
function PressHeld({ on, children }: { on: boolean; children: ReactNode }) {
  const [host, setHost] = useState<HTMLElement | null>(null)
  useEffect(() => {
    if (!host || !on) return undefined
    const timer = setInterval(() => {
      const found = [
        ...host.querySelectorAll('[role="button"]:not([disabled]):not([aria-disabled="true"])'),
      ].find((el) => el.textContent === PROCESS_LAUNCH_COPY.verb)
      if (!found) return
      const at = { bubbles: true, cancelable: true, button: 0, pointerId: 1, isPrimary: true }
      for (const kind of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click']) {
        found.dispatchEvent(
          kind.startsWith('pointer') ? new PointerEvent(kind, at) : new MouseEvent(kind, at),
        )
      }
      clearInterval(timer)
    }, 50)
    return () => clearInterval(timer)
  }, [host, on])
  return <div ref={setHost}>{children}</div>
}

/** The compare launch card in a chat of a given width. */
function CompareCard({ width, state }: { width: number; state: CompareState }) {
  const key = `native-compare-${width}-${state}`
  useEffect(() => () => processLaunchDrafts.clear(key), [key])
  return (
    <OnFixtures
      routes={{
        'POST /api/v1/process-runs/preview': () => fakeComparePreview(),
        '/api/v1/projects/{projectId}/notes': () => FAKE_COMPARE_NOTES,
        '/api/v1/projects/{projectId}/tools/files': () => FAKE_COMPARE_TOOLS,
        '/api/v1/projects-groups': () =>
          FAKE_GROUPS.map((group) => ({ ...group, serveStack: FAKE_COMPARE_STACK })),
        '/api/v1/projects/{projectId}/git/branches/unified': () => ({
          ok: true,
          result: { code: 0, stdout: '', stderr: '' },
          branches: FAKE_COMPARE_BRANCHES,
        }),
        '/api/v1/projects/{projectId}/git/log': () => ({ commits: fakeCompareLog(Date.now()) }),
      }}
    >
      <DriveNative steps={COMPARE_STEPS[state] ?? []} />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={{ width, maxWidth: '100%' }}>
          <PressHeld on={state === 'pressed'}>
            <ProcessRunLaunchPanel
              grant={processRunLaunchGrant({
                processId: 'compare-variants',
                chatRunner: 'cli',
                ...(COMPARE_ASKED[state] ? { agent: { inputValues: COMPARE_ASKED[state] } } : {}),
                onLaunch: async () => {},
                onCancel: noop,
              })}
              scope={{ kind: 'project', projectId: FAKE_PROJECT_ID }}
              launchKey={key}
              onDecideLater={noop}
            />
          </PressHeld>
        </View>
      </ScrollView>
    </OnFixtures>
  )
}

function Editor() {
  const [definition, setDefinition] = useState(FAKE_VARIANT_PROCESS)
  return (
    <Phone>
      <View style={{ padding: 12 }}>
        <ProcessInputsEditor definition={definition} onChange={setDefinition as never} />
      </View>
    </Phone>
  )
}

/** The screens of a run of variants on a phone, each at its address. */
export const VARIANT_VIEWS: NativeView[] = [
  {
    id: 'launch-form',
    title: 'Start a run: form',
    render: (address) => (
      <Form filled={address.get('state') !== 'blank'} bad={address.get('state') === 'problem'} />
    ),
  },
  { id: 'launch-variant', title: 'Start a run: a variant', render: () => <VariantForm /> },
  { id: 'launch-card', title: 'Start a run: card in a chat', render: () => <Card /> },
  {
    id: 'launch-card-compare',
    title:
      'Start a run: compare card, by width (?width=370|640&state=fresh|partly|pressed|ref-open|ref-typed|ref-commit|gaps|gap-focused)',
    render: (address) => (
      <CompareCard
        width={Number(address.get('width') ?? 370)}
        state={(address.get('state') ?? 'fresh') as CompareState}
      />
    ),
  },
  {
    id: 'variant-lanes',
    title: 'Variant lanes',
    render: (address) => <Lanes state={stateOf(address)} />,
  },
  {
    id: 'variant-report',
    title: 'Report by variant',
    render: (address) => (
      <Report state={stateOf(address)} decision={address.get('state') === 'done'} />
    ),
  },
  {
    id: 'variant-page',
    title: 'A variant’s page',
    render: (address) => <VariantPage state={stateOf(address)} />,
  },
  { id: 'process-inputs', title: 'Process editor: inputs', render: () => <Editor /> },
]
