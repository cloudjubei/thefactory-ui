import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { parseDesignPlaygroundManifest } from 'thefactory-tools/utils'
import {
  SCENE_GROUPS,
  SCENES,
  playgroundMessage,
  routeOf,
  sceneHref,
  sceneProblems,
  themeOf,
} from './registry'
import type { Scene } from './types'

describe('showcase registry', () => {
  it('shows the Tools tab and one update in every state design A and the App Store hand-off decided', () => {
    const scene = (id: string) => SCENES.find((s) => s.id === id)
    const markup = (id: string, state: string) =>
      renderToStaticMarkup(
        <>
          {scene(id)
            ?.states.find((s) => s.id === state)
            ?.render()}
        </>,
      )
    expect(scene('machine-tools-settings')?.states.map((s) => s.id)).toEqual([
      'required-by-apple',
      'up-to-date',
      'not-installed',
      'group',
      'updating',
      'checking',
      'failed',
      'loading',
      'load-failed',
      'empty',
    ])
    expect(scene('machine-tool-update')?.states.map((s) => s.id)).toEqual([
      'confirm-app-store',
      'confirm-command',
      'confirm-disk-short',
      'waiting',
      'updating',
      'checking',
      'done',
      'done-no-checks',
      'failed',
    ])
    const required = markup('machine-tools-settings', 'required-by-apple')
    expect(required).toContain('Tools on this Mac')
    for (const text of [
      'Required by Apple',
      'Comes with Xcode',
      'Out of date',
      'Up to date',
      'Update Xcode',
      '26.2 → 27',
    ]) {
      expect(required).toContain(text)
    }
    expect(markup('machine-tools-settings', 'not-installed')).toContain('Not installed')
    expect(markup('machine-tools-settings', 'group')).toContain('Used by cotterly-ios')
    expect(markup('machine-tools-settings', 'updating')).toContain('Waiting for you')
    expect(markup('machine-tool-update', 'confirm-app-store')).toContain('Open the App Store')
    expect(markup('machine-tool-update', 'confirm-command')).toContain('platforms;android-36')
    expect(markup('machine-tool-update', 'confirm-command')).toContain(
      'Download 62.8 MB · 120 GB free on this Mac',
    )
    const short = markup('machine-tool-update', 'confirm-disk-short')
    expect(short).toContain('Free 108.5 MB more on this Mac to install it.')
    expect(short).toMatch(/<button[^>]*disabled=""[^>]*>(?:(?!<\/button>).)*Install/)
    expect(markup('machine-tool-update', 'confirm-app-store')).not.toContain('free on this Mac')
    expect(markup('machine-tool-update', 'waiting')).toContain('Open the App Store again')
    expect(markup('machine-tool-update', 'done')).toContain('Unit tests')
    for (const id of ['machine-tools-settings', 'machine-tool-update']) {
      for (const state of scene(id)?.states ?? []) {
        expect(markup(id, state.id)).not.toMatch(/\bland(ed|ing|s)?\b/i)
      }
    }
  })

  it('shows every answer of a run folded and opened', () => {
    const scene = SCENES.find((s) => s.id === 'run-answers')
    expect(scene?.states.map((s) => s.id)).toEqual(['folded', 'opened'])
    const markup = (state: string) =>
      renderToStaticMarkup(<>{scene?.states.find((s) => s.id === state)?.render()}</>)
    expect(markup('folded')).toMatch(/Answers[\s\S]*5 answers/)
    expect(markup('folded')).not.toContain('Good now.')
    expect(markup('opened')).toMatch(/Approved[\s\S]*Good now\.[\s\S]*Implement/)
  })

  it('shows “Finished it myself” at a feature’s stop with the feature’s steps, then the whole run’s', () => {
    const scene = SCENES.find((s) => s.id === 'stop-hand-finish')
    const markup = (state: string) =>
      renderToStaticMarkup(<>{scene?.states.find((s) => s.id === state)?.render()}</>)
    expect(markup('whole-run')).toMatch(
      /<optgroup label="One large-file storage interface">[\s\S]*Verify[\s\S]*<\/optgroup><optgroup label="Whole run">[\s\S]*Upload large files from the editor[\s\S]*Checks[\s\S]*Sign-off/,
    )
    expect(markup('whole-run-only')).not.toContain('label="One large-file storage interface"')
    expect(markup('whole-run-only')).toContain('<optgroup label="Whole run">')
    expect(markup('form')).not.toContain('<optgroup')
  })

  it('says of an app on its project’s fake backend that its data is fake, stopped too', () => {
    const scene = SCENES.find((s) => s.id === 'test-with-me')
    for (const state of ['fake-backend', 'fake-backend-stopped']) {
      expect(
        renderToStaticMarkup(<>{scene?.states.find((s) => s.id === state)?.render()}</>),
      ).toContain('Data: fake — the project’s own fake backend')
    }
  })

  it('shows an answer for several runs that missed one, on its card and on the page answered', () => {
    const scene = SCENES.find((s) => s.id === 'grouped-ask')
    expect(scene?.states.map((s) => s.id)).toEqual(
      expect.arrayContaining([
        'missed',
        'missed-on-page',
        'missed-not-sent',
        'asked-again',
        'answered-alone',
      ]),
    )
    const card = scene?.states.find((s) => s.id === 'missed')?.render()
    expect(renderToStaticMarkup(<>{card}</>)).toMatch(/Answered for 2 of 3 runs[\s\S]*had moved on/)
    const again = scene?.states.find((s) => s.id === 'asked-again')?.render()
    expect(renderToStaticMarkup(<>{again}</>)).toMatch(
      /Answered for 1 of 3 runs[\s\S]*2 runs stopped on one cause[\s\S]*— all 2/,
    )
  })

  it('shows a run’s flight recorder folded and opened', () => {
    const scene = SCENES.find((s) => s.id === 'run-diagnostics')
    expect(scene?.states.map((s) => s.id)).toEqual(['folded', 'opened'])
    expect(renderToStaticMarkup(<>{scene?.states[0]?.render()}</>)).toContain(
      'Debug · flight recorder',
    )
  })

  it('shows the supervisor drawer’s Memory tab in every state the design decided', () => {
    const scene = SCENES.find((s) => s.id === 'supervisor-memory')
    expect(scene?.states.map((s) => s.id)).toEqual([
      'normal',
      'folded',
      'empty',
      'near-cap',
      'full',
      'changed-meanwhile',
      'editing',
      'put-back',
      'already-kept',
      'dark',
      'phone',
    ])
    const markup = renderToStaticMarkup(<>{scene?.states[0]?.render()}</>)
    expect(markup).toMatch(/role="tab" aria-selected="true"[^>]*><span>Memory<\/span>/)
    expect(markup).toMatch(/What runs here keep in mind\. Yours always stay\./)
  })

  it('shows “Working now” in every moment “Steps in the card” decided', () => {
    const scene = SCENES.find((s) => s.id === 'goal-loop')
    const states = scene?.states.map((s) => s.id) ?? []
    expect(states.slice(0, states.indexOf('stop-asked'))).toEqual([
      'installing',
      'installing-again',
      'reading',
      'reading-again',
      'building',
      'working',
      'repairing',
      'repaired',
      'machine',
      'agent-away',
      'handed-on',
      'limit',
      'next-try',
      'no-agent',
      'confirm',
      'bring-in',
    ])
    expect(states).toEqual(expect.arrayContaining(['between', 'needs', 'stopped']))
  })

  it('shows the Deployment page in every state design B decided, on a project and a group', () => {
    const scene = (id: string) => SCENES.find((s) => s.id === id)
    const markup = (id: string, state: string) =>
      renderToStaticMarkup(
        <>
          {scene(id)
            ?.states.find((s) => s.id === state)
            ?.render()}
        </>,
      )
    expect(scene('deployment-project')?.states.map((s) => s.id)).toEqual([
      'empty-recipe',
      'recipe-problems',
      'start',
      'running',
      'running-follow',
      'waiting-confirm',
      'failed',
      'failed-required',
      'carry-on-asked',
      'done',
      'stopped',
      'deploy-waiting',
      'deploy-passed',
      'build-files',
      'build-files-rebuilt',
      'version-start',
      'version-ask',
      'version-bumped',
      'version-push-refused',
      'deploy-failed',
      'start-asks-aws',
      'ending-soon',
      'deploy-sign-in',
      'deploy-signed-in',
      'stopped-start-again',
      'fixer-working',
      'environment-failed',
      'starting-needed',
      'ci-failed',
      'ci-carry-asked',
      'needs-running-edit',
      'deploy-edit',
      'stop-asked',
    ])
    expect(scene('deployment-group')?.states.map((s) => s.id)).toEqual([
      'start-asks-aws',
      'stopped-member',
      'restarted-member',
      'start',
      'two-projects',
      'not-started',
    ])
    expect(markup('deployment-project', 'empty-recipe')).toMatch(/No recipe yet/)
    expect(markup('deployment-project', 'recipe-problems')).toMatch(
      /needs a checkout step before it/,
    )
    expect(markup('deployment-project', 'start')).toMatch(/Start · 9 steps/)
    expect(markup('deployment-project', 'running')).toMatch(/One deployment at a time|Running/)
    expect(markup('deployment-project', 'waiting-confirm')).toMatch(
      /Push dev to GitHub\?[\s\S]*f03b7d1/,
    )
    expect(markup('deployment-project', 'failed')).toMatch(/Carry on/)
    expect(markup('deployment-project', 'failed-required')).not.toMatch(/Carry on/)
    expect(markup('deployment-project', 'failed-required')).toMatch(/Retry/)
    expect(markup('deployment-project', 'carry-on-asked')).toMatch(/Carry on anyway\?/)
    expect(markup('deployment-project', 'done')).toMatch(/Done/)
    expect(markup('deployment-project', 'stopped')).toMatch(/Stopped at/)
    expect(markup('deployment-project', 'build-files')).toMatch(
      /app-test-release\.apk[\s\S]*140 MB[\s\S]*Show in Finder[\s\S]*app-event-release\.apk/,
    )
    expect(markup('deployment-project', 'version-start')).toMatch(/Bump version/)
    expect(markup('deployment-project', 'version-ask')).toMatch(
      /Which version is this build\?[\s\S]*5\.16\.14[\s\S]*115 → 116[\s\S]*Bump to 5\.16\.14 and build[\s\S]*Build 5\.16\.13 again[\s\S]*Stop the deployment/,
    )
    expect(markup('deployment-project', 'version-bumped')).toMatch(
      /5\.16\.13 → 5\.16\.14 \(code 116\)/,
    )
    expect(markup('deployment-project', 'version-push-refused')).toMatch(
      /Someone pushed to develop since this deployment fetched it[\s\S]*Retry/,
    )
    expect(markup('deployment-project', 'build-files-rebuilt')).toMatch(
      /Rebuilt since — open the newest deployment’s build\./,
    )
    expect(markup('deployment-group', 'two-projects')).toMatch(/Needs you · 1/)
    expect(markup('deployment-group', 'not-started')).toMatch(/It has no deployment recipe yet\./)
    expect(markup('deployment-project', 'start-asks-aws')).toMatch(/Sign in to AWS to start/)
    expect(markup('deployment-project', 'ending-soon')).toMatch(/AWS sign-in ends soon/)
    expect(markup('deployment-project', 'deploy-sign-in')).toMatch(/Waiting for AWS sign-in/)
    expect(markup('deployment-project', 'deploy-sign-in')).not.toMatch(/Retry/)
    expect(markup('deployment-project', 'stopped-start-again')).toMatch(/Start again/)
    expect(markup('deployment-project', 'fixer-working')).toMatch(
      /An agent is fixing this · round 1/,
    )
    expect(markup('deployment-project', 'environment-failed')).toMatch(
      /Needs you: nothing answers at 127\.0\.0\.1:3000/,
    )
    expect(markup('deployment-project', 'starting-needed')).toMatch(/Starting TheFactory Backend…/)
    expect(markup('deployment-project', 'ci-failed')).toMatch(/Carry on/)
    expect(markup('deployment-project', 'ci-carry-asked')).toMatch(
      /Merge dev into staging runs next\./,
    )
    expect(markup('deployment-project', 'needs-running-edit')).toMatch(/Needs running/)
    expect(markup('deployment-group', 'stopped-member')).toMatch(/Cancelled[\s\S]*Start again/)
    expect(markup('deployment-group', 'restarted-member')).toMatch(/Earlier run/)
    expect(markup('deployment-group', 'start-asks-aws')).toMatch(/Sign in to AWS to start/)
    for (const id of ['deployment-project', 'deployment-group']) {
      for (const state of (scene(id)?.states ?? []).filter((s) => !s.overlay)) {
        expect(markup(id, state.id)).not.toMatch(/\bland(ed|ing|s)?\b/i)
      }
    }
  })

  it('shows what the group plan drafts, field by field, in every state the chosen design names', () => {
    const scene = SCENES.find((s) => s.id === 'group-plan-gate')
    const markup = (state: string) =>
      renderToStaticMarkup(<>{scene?.states.find((s) => s.id === state)?.render()}</>)
    expect(markup('changes')).toMatch(
      /Formatting only[\s\S]*\+\d+ words[\s\S]*\+2 −1[\s\S]*\+1 · Notes/,
    )
    expect(markup('changes')).toMatch(/Approve/)
    expect(markup('changes-open')).toMatch(/Was[\s\S]*Now[\s\S]*Show more/)
    expect(markup('changes-two-legs')).toMatch(/NEW|New/)
    expect(markup('changes-two-legs')).not.toMatch(/>Was</)
    expect(markup('changes-nothing')).toMatch(/The plan changes nothing\./)
    expect(markup('part-approved')).toMatch(
      /Plan ready[\s\S]*>Approved<[\s\S]*Approve &amp; start[\s\S]*Request changes/,
    )
  })

  it('shows an answer with words of its own closed and opened', () => {
    const scene = SCENES.find((s) => s.id === 'manager-pick')
    expect(scene?.states.map((s) => s.id)).toEqual(
      expect.arrayContaining(['reworded-with-note', 'words-open']),
    )
  })

  it('shows a group stop with a note beside each answer, and one the manager gave back', () => {
    const scene = SCENES.find((s) => s.id === 'group-stop-note')
    expect(scene?.states.map((s) => s.id)).toEqual([
      'answers',
      'note-open',
      'note-for-later-legs',
      'note-kept',
      'too-late',
    ])
    const held = SCENES.find((s) => s.id === 'group-stop-held')
    const markup = (state: string) =>
      renderToStaticMarkup(<>{held?.states.find((s) => s.id === state)?.render()}</>)
    expect(markup('held')).toMatch(/Manager on it/)
    expect(markup('gave-up')).toMatch(/Needs you/)
    expect(markup('gave-up')).not.toMatch(/Manager/)
  })

  it('shows a stop caused in another project offered, held and delivered', () => {
    const scene = SCENES.find((s) => s.id === 'stop-cause')
    const markup = (state: string) =>
      renderToStaticMarkup(<>{scene?.states.find((s) => s.id === state)?.render()}</>)
    expect(scene?.states.map((s) => s.id)).toEqual(['offer', 'held', 'delivered'])
    expect(markup('offer')).toMatch(/Caused in Factory UI[\s\S]*Fix it here[\s\S]*Ask Factory UI/)
    expect(markup('held')).toMatch(/Waiting on Factory UI[\s\S]*Let StatusChip take a tone/)
    expect(markup('held')).toMatch(/Open Factory UI chat/)
    expect(markup('delivered')).toMatch(/Delivered — carrying on/)
    for (const state of ['offer', 'held', 'delivered']) {
      expect(markup(state)).not.toMatch(/\bland(ed|ing|s)?\b/i)
    }
  })

  it('leads a run’s “Needs you” with what the run’s manager found: built, asks or did', () => {
    const scene = SCENES.find((s) => s.id === 'run-needs-you')
    const markup = (state: string) =>
      renderToStaticMarkup(<>{scene?.states.find((s) => s.id === state)?.render()}</>)
    expect(markup('manager-already-built')).toMatch(
      /Already built[\s\S]*Drop #37\.1[\s\S]*main @ 9c1e2a4[\s\S]*docs\/STORAGE\.md/,
    )
    expect(markup('manager-asks')).toMatch(/Asks[\s\S]*Implement was close[\s\S]*Why/)
    expect(markup('manager-asks')).not.toMatch(/Raise to 80 turns and carry on/)
    expect(markup('manager-did')).toMatch(/Did[\s\S]*Brought main in and retried Checks/)
    for (const state of ['manager-already-built', 'manager-asks', 'manager-did'])
      expect(markup(state)).not.toMatch(/\bland(ed|ing|s)?\b|Agent found/i)
  })

  it('offers each sign-off action once: bring dev in leads, Approve held with why, no box button', () => {
    const scene = SCENES.find((s) => s.id === 'sign-off-actions')
    const markup = (state: string) =>
      renderToStaticMarkup(<>{scene?.states.find((s) => s.id === state)?.render()}</>)
    const held = markup('conflicts-manager')
    expect(held).toMatch(/Asks[\s\S]*Waiting for your decision at Sign-off\.[\s\S]*Why/)
    expect(held).not.toMatch(/Ready/)
    expect(held).toMatch(/Conflicts with dev[\s\S]*Proven on 9d9733f[\s\S]*Proof older than dev/)
    expect(held).not.toMatch(/>Bring in dev</)
    expect(held).not.toMatch(/Approving will stop on the conflicts/)
    expect(held).toMatch(/Bring in dev and re-check[\s\S]*Manager’s pick/)
    expect(held).toMatch(/<button[^>]*disabled=""[^>]*>(<[^>]+>)*Approve</)
    expect(held).toMatch(
      /Approve is held: it would stop on the conflict with dev\. It comes back once dev is brought in\./,
    )
    expect(held).toMatch(/Also:[\s\S]*Reject[\s\S]*Write my own answer/)
    expect(markup('conflicts-no-bring-in')).toMatch(/>Bring in dev</)
    expect(markup('dev-brought-in')).not.toMatch(/Approve is held/)
  })

  it('shows every kind of stop finding, one manager chip on a run’s head, and the manager defaults', () => {
    const states = (id: string) => SCENES.find((s) => s.id === id)?.states ?? []
    const markup = (id: string, state: string) =>
      renderToStaticMarkup(
        <>
          {states(id)
            .find((s) => s.id === state)
            ?.render()}
        </>,
      )
    expect(states('stop-finding-card').map((s) => s.id)).toEqual([
      'act',
      'ask',
      'already-built',
      'plan',
      'all',
    ])
    expect(markup('stop-finding-card', 'act')).toContain('data-finding="act"')
    expect(markup('stop-finding-card', 'ask')).toMatch(/Asks[\s\S]*Retry on Sonnet 5\.5[\s\S]*Or/)
    expect(markup('stop-finding-card', 'already-built')).toMatch(
      /Already built[\s\S]*dev @ 3ebadba8/,
    )
    const head = markup('run-head-manager-chip', 'parked')
    expect(head).toContain('Manager · ')
    expect(head).not.toMatch(/Supervisor (on|off)/)
    expect(markup('scope-manager-defaults', 'open')).toMatch(/Fallback[\s\S]*Clear/)
  })

  it('shows a “Needs you” placement question open, being added, added and refused', () => {
    const scene = SCENES.find((s) => s.id === 'run-needs-you-items')
    const markup = (state: string) =>
      renderToStaticMarkup(<>{scene?.states.find((s) => s.id === state)?.render()}</>)
    const states = ['placement-open', 'placement-choosing', 'placement-chosen', 'placement-failed']
    expect(scene?.states.map((s) => s.id)).toEqual(expect.arrayContaining(states))
    expect(markup('placement-chosen')).toMatch(
      /Added “Plan chip in the run header” to this run — sign-off waits for it/,
    )
    for (const state of states) {
      expect(markup(state)).toMatch(/Nothing reaches the new route/)
      expect(markup(state)).not.toMatch(/\bland(ed|ing|s)?\b/i)
    }
  })

  it('shows the checks on this machine in every state the story names', () => {
    const scene = SCENES.find((s) => s.id === 'machine-check-limits')
    const markup = (state: string) =>
      renderToStaticMarkup(<>{scene?.states.find((s) => s.id === state)?.render()}</>)
    const states = [
      'loading',
      'defaults',
      'some-saved',
      'typed',
      'saving',
      'save-error',
      'invalid-input',
      'read-error',
    ]
    expect(scene?.states.map((s) => s.id)).toEqual(states)
    expect(markup('loading')).toMatch(/Loading…/)
    expect(markup('defaults')).toMatch(/Longest wait \(minutes\)[\s\S]*value="10"/)
    expect(markup('defaults')).not.toMatch(/Clear mine/)
    expect(markup('some-saved')).toMatch(
      /Yours · default 2[\s\S]*Clear mine[\s\S]*From the server’s environment · default 6144 MB/,
    )
    expect(markup('save-error')).toMatch(/Test memory: not saved\./)
    expect(markup('invalid-input')).toMatch(
      /Enter a whole number of 1 or more\.[\s\S]*Enter a number above 0\./,
    )
    expect(markup('read-error')).toMatch(/Could not reach the backend/)
    for (const state of states) {
      expect(markup(state)).not.toMatch(/\bland(ed|ing|s)?\b|\bslot/i)
    }
  })

  it('has well-formed, unique scene and state ids', () => {
    expect(sceneProblems(SCENES)).toEqual([])
  })

  it('shows Check now reading the plan in every state the person chose', () => {
    const scene = SCENES.find((s) => s.id === 'cli-plan-read')
    expect(scene?.group).toBe('Settings')
    expect(scene?.states.map((s) => s.id)).toEqual(['reading', 'failed', 'not-reported'])
    expect(scene?.description).toMatch(/Decided 2026-12-23: /)
    const words = [scene?.title, scene?.description]
    for (const state of scene?.states ?? []) words.push(state.title, state.description)
    for (const text of words) expect(text).not.toMatch(/\bland(ed|ing|s)?\b/i)
  })

  it('shows the collapsed CLI agent cards in every state the chosen design names', () => {
    const scene = SCENES.find((s) => s.id === 'cli-agent-cards')
    const collapsed = [
      'up-to-date',
      'update-available',
      'updating',
      'updated',
      'update-failed',
      'start-failed',
      'needs-reauth',
      'reauth-starting',
      'signing-in',
      'sign-in-failed',
      'near-limit',
      'limit-reached',
      'limit-reset',
      'two-logins',
      'never-checked',
      'all-clis',
    ]
    expect(scene?.group).toBe('Settings')
    expect(scene?.states.map((s) => s.id)).toEqual([
      ...collapsed,
      ...collapsed.map((id) => `${id}-opened`),
      'check-now-not-read-opened',
      'phone',
      'phone-update-failed',
      'phone-opened',
    ])
    expect(scene?.description).toMatch(
      /Decided 2026-12-24: option B of the Collapsed CLI agent cards board/,
    )
    const image = SCENES.find((s) => s.id === 'cli-image-update')
    for (const shown of [scene, image]) {
      const words = [shown?.title, shown?.description]
      for (const state of shown?.states ?? []) words.push(state.title, state.description)
      for (const text of words) expect(text).not.toMatch(/\bland(ed|ing|s)?\b/i)
    }
  })

  it('goes over a run-through’s issues in every state the chosen design names', () => {
    const scene = SCENES.find((s) => s.id === 'run-through-issue-review')
    expect(scene?.states.map((s) => s.id)).toEqual(['first', 'some', 'ready', 'creating', 'closed'])
    expect(scene?.states.filter((s) => !s.overlay).map((s) => s.id)).toEqual(['closed'])
  })

  it('shows the supervisor button, drawer and queue chip, readiness and plan first in every state the stories name', () => {
    const states = (id: string) => SCENES.find((s) => s.id === id)?.states ?? []
    const markup = (id: string, state: string) =>
      renderToStaticMarkup(
        <>
          {states(id)
            .find((s) => s.id === state)
            ?.render()}
        </>,
      )
    expect(states('supervisor-button').map((s) => s.id)).toEqual(['on', 'off', 'asks', 'open'])
    expect(markup('supervisor-button', 'on')).toMatch(/Supervisor.*9\/10/)
    expect(markup('supervisor-button', 'off')).toContain('Off')
    expect(markup('supervisor-button', 'asks')).toContain('aria-label="Supervisor, on, 3 asks"')
    expect(markup('supervisor-button', 'open')).toContain('aria-pressed="true"')
    expect(states('supervisor-drawer').map((s) => s.id)).toEqual([
      'asks',
      'queue',
      'actions',
      'no-asks',
      'empty-queue',
      'off',
      'manager-defaults',
      'overseer',
      'highlighted',
    ])
    const asks = markup('supervisor-drawer', 'asks')
    for (const part of [
      'aria-checked="true"',
      'Suggested',
      'Fix main first',
      'Open run',
      '9 of 10 working',
      'Already built',
      'Asks',
      'main @ 3ebadba8',
      'Shipped on dev in 4f2a1c0: src/cliAgentRunner/cliImages.ts sends images to each CLI.',
      'The planner asks: “Prove it at head, or close the story as done?” — Prove at head · Close as done.',
    ])
      expect(asks).toContain(part)
    expect(states('supervisor-ask-in-chat').map((s) => s.id)).toEqual([
      'plan-already-built',
      'manager-ask',
    ])
    const chatAsk = markup('supervisor-ask-in-chat', 'plan-already-built')
    for (const part of ['Already built', 'Shipped on dev in 4f2a1c0', 'Why', 'Plan gate'])
      expect(chatAsk).toContain(part)
    expect(chatAsk).not.toContain('The planner flagged it already built:')
    expect(markup('supervisor-ask-in-chat', 'manager-ask')).toMatch(/Asks[\s\S]*Send it back/)
    const queue = markup('supervisor-drawer', 'queue')
    for (const label of [
      'Starts in this order',
      'Running',
      'Next',
      'Waiting on blockers',
      'Not ready',
      'Done',
    ])
      expect(queue).toContain(label)
    expect(markup('supervisor-drawer', 'actions')).toContain('Handled')
    expect(markup('supervisor-drawer', 'no-asks')).toContain('Nothing waits for you.')
    expect(markup('supervisor-drawer', 'empty-queue')).toMatch(/Nothing queued/)
    expect(markup('supervisor-drawer', 'off')).toContain('Off:')
    expect(markup('supervisor-drawer', 'manager-defaults')).toContain('Manager defaults')
    for (const state of ['asks', 'manager-defaults', 'overseer']) {
      expect(markup('supervisor-drawer', state)).not.toMatch(/Open its chat|Fallback model/)
    }
    expect(markup('supervisor-drawer', 'highlighted')).toContain('data-highlighted="true"')
    expect(states('queue-chip').map((s) => s.id)).toEqual(['tones', 'rows', 'after-adding'])
    for (const tone of ['review', 'queued', 'on_hold', 'running', 'done', 'empty'])
      expect(markup('queue-chip', 'tones')).toContain(`data-tone="${tone}"`)
    expect(markup('queue-chip', 'rows')).toContain('+ Queue')
    expect(markup('queue-chip', 'after-adding')).toContain('Queue #7')
    expect(markup('story-readiness-badge', 'problems')).toContain('Not ready · 4')
    expect(markup('story-readiness-badge', 'ready')).toContain('Ready')
    expect(states('launch-plan-first').map((s) => s.id)).toEqual([
      'on',
      'off',
      'not-offered',
      'group-dialog',
    ])
  })

  it('shows a background job on its row in every state, and both line layouts', () => {
    const states = (id: string) => SCENES.find((s) => s.id === id)?.states ?? []
    const markup = (id: string, state: string) =>
      renderToStaticMarkup(
        <>
          {states(id)
            .find((s) => s.id === state)
            ?.render()}
        </>,
      )
    expect(states('background-job-row').map((s) => s.id)).toEqual([
      'running',
      'confirm',
      'cancelling',
      'cancelled-by-you',
      'ended-by-guard',
      'already-ended',
      'cancel-failed',
      'wait-running',
      'wait-ended-by-guard',
      'phone',
      'choose-layout',
      'layout-chips',
      'layout-bar',
    ])
    const chips = markup('background-job-row', 'layout-chips')
    for (const part of ['Try 2', '3 of 12', 'Ends in 25 min', '41 done', '>Cancel<'])
      expect(chips).toContain(part)
    const bar = markup('background-job-row', 'layout-bar')
    expect(bar).toContain('role="progressbar"')
    expect(bar).toContain('Try 2 · 3 of 12 · Ends in 25 min')
    expect(markup('background-job-row', 'cancel-failed')).toContain('Could not cancel: ')
    expect(markup('background-job-row', 'wait-ended-by-guard')).toContain(
      'Ended: no output for 10 min',
    )
  })

  it('shows the Try it tab in every state the design names, and the request row for it', () => {
    const states = (id: string) => SCENES.find((s) => s.id === id)?.states ?? []
    const markup = (id: string, state: string) =>
      renderToStaticMarkup(
        <>
          {states(id)
            .find((s) => s.id === state)
            ?.render()}
        </>,
      )
    expect(states('try-it-tab').map((s) => s.id)).toEqual([
      'loaded',
      'several',
      'did-not-load',
      'not-checked',
      'opening',
      'open-failed',
      'phone',
      'full-screen',
    ])
    expect(markup('try-it-tab', 'loaded')).toContain('Loaded without errors')
    expect(markup('try-it-tab', 'did-not-load')).toContain(
      'Did not load: ReferenceError: endTurn is not defined',
    )
    expect(markup('try-it-tab', 'not-checked')).toContain('Not checked')
    const several = markup('try-it-tab', 'several')
    for (const label of ['End turn', 'Board', 'Result screen']) expect(several).toContain(label)
    expect(states('try-it-tab').find((s) => s.id === 'full-screen')?.overlay).toBe(true)
    expect(markup('request-changes-proof', 'try-it-picked')).toContain(
      'Require a page to try at sign-off',
    )
  })

  it('lists every scene under a group the index shows', () => {
    for (const scene of SCENES) expect(SCENE_GROUPS).toContain(scene.group)
  })

  it('seeds the chat surfaces, the run page, the Design tab and the primitives', () => {
    const ids = SCENES.map((s) => s.id)
    for (const id of [
      'message-bubbles',
      'tool-call-rows',
      'approval-panel',
      'approval-card',
      'chat-change-card',
      'run-chat-proposal',
      'run-land-notice',
      'docked-chat-header',
      'run-header',
      'run-time-details',
      'going-in-circles',
      'run-chat-dock',
      'running-vs-done',
      'design-current',
      'design-proposals',
      'design-history',
      'design-tidy',
      'button',
      'modal',
      'toast',
    ])
      expect(ids).toContain(id)
  })

  it('shows a run’s wait for other work in every state, as waiting and never as needing the person', () => {
    const states = (id: string) => SCENES.find((s) => s.id === id)?.states ?? []
    const markup = (id: string, state: string) =>
      renderToStaticMarkup(
        <>
          {states(id)
            .find((s) => s.id === state)
            ?.render()}
        </>,
      )
    expect(states('run-waits-for').map((s) => s.id)).toEqual(
      expect.arrayContaining(['waiting', 'one-on-base', 'cleared', 'continued', 'stopped']),
    )
    expect(markup('run-waits-for', 'waiting')).toMatch(
      /Waits for ENG-780 to reach dev before its proof.*since .+ · carries on by itself.*Continue now.*Stop waiting/,
    )
    expect(markup('run-waits-for', 'one-on-base')).toMatch(
      /Waits for ENG-781 to reach dev before its proof.*ENG-780.*on dev · by its branch/,
    )
    expect(markup('run-waits-for', 'cleared')).toMatch(/ENG-780 reached dev/)
    expect(markup('run-waits-for', 'cleared')).not.toMatch(/Continue now|Wait again/)
    expect(markup('run-waits-for', 'continued')).toMatch(
      /Continued without waiting.*by you.*Wait again/,
    )
    expect(markup('run-waits-for', 'stopped')).toMatch(/Stopped waiting.*Wait again/)
    const leg = markup('group-leg-waits-for', 'beside-others')
    expect(leg).toMatch(/Waiting on other work.*Waits for ENG-780 to reach dev before its proof/)
    expect(leg).not.toMatch(/Needs you|Answer it/)
    expect(states('launch-waits-for').map((s) => s.id)).toEqual(
      expect.arrayContaining(['empty', 'filled', 'invalid']),
    )
    expect(markup('launch-waits-for', 'empty')).toMatch(/Wait for other work before proof/)
    expect(markup('launch-waits-for', 'filled')).toMatch(
      /Waits for ENG-780 at “Wait for other work”, before Proof/,
    )
    expect(markup('launch-waits-for', 'invalid')).toMatch(/names nothing git can look for/)
    for (const word of ['land', 'landed', 'landing']) {
      for (const id of ['run-waits-for', 'group-leg-waits-for', 'launch-waits-for']) {
        for (const state of states(id).filter((s) => !s.overlay)) {
          const text = renderToStaticMarkup(<>{state.render()}</>).replace(/<[^>]+>/g, ' ')
          expect(text, `${id}/${state.id}`).not.toMatch(new RegExp(`\\b${word}\\b`, 'i'))
        }
      }
    }
  })

  it('opens one group leg’s pull request from its own card while the others build, and the group’s card when every leg waits', () => {
    const states = SCENES.find((s) => s.id === 'group-leg-publish')?.states ?? []
    const text = (state: string) =>
      renderToStaticMarkup(<>{states.find((s) => s.id === state)?.render()}</>).replace(
        /<[^>]+>/g,
        ' ',
      )
    const count = (state: string, pattern: RegExp) => (text(state).match(pattern) ?? []).length
    expect(states.map((s) => s.id)).toEqual(
      expect.arrayContaining(['one-ready', 'publishing', 'published', 'refused', 'both-ready']),
    )
    const ready = text('one-ready')
    expect(ready).toMatch(
      /shop-docs.*Ready for PR.*Open pull request.*Branch.*feature\/abc-321-weekly-review.*PR title.*shop-bot \(GitHub\).*Open pull request.*shop-api.*Running/s,
    )
    expect(ready).not.toMatch(/Stop/)
    expect(count('one-ready', /Open pull request/g)).toBe(2)
    expect(text('publishing')).toMatch(/Opening…/)
    expect(text('published')).toMatch(/shop-docs.*PR #9.*shop-api.*Running/s)
    expect(text('published')).not.toMatch(/Open pull request|Opening…/)
    expect(text('refused')).toMatch(
      /shop-docs does not wait at its publish gate, so there is nothing of it to publish now\./,
    )
    const both = text('both-ready')
    expect(both).toMatch(
      /Open pull request.*Shop docs.*Shop API.*Open pull request.*Stop.*shop-docs.*shop-api/s,
    )
    expect(count('both-ready', /Open pull request/g)).toBe(2)
    for (const state of states) {
      for (const word of ['land', 'landed', 'landing', 'publish for review']) {
        expect(text(state.id), state.id).not.toMatch(new RegExp(`\\b${word}\\b`, 'i'))
      }
    }
  })

  it('shows a ticket’s proposal with each part’s features, its wait, and that the made story is ready to run', () => {
    const id = 'ticket-story-proposal-features'
    const states = SCENES.find((s) => s.id === id)?.states ?? []
    const text = (state: string) =>
      renderToStaticMarkup(<>{states.find((s) => s.id === state)?.render()}</>).replace(
        /<[^>]+>/g,
        ' ',
      )
    expect(states.map((s) => s.id)).toEqual(
      expect.arrayContaining(['two-parts', 'part-waits', 'long-list', 'approved-ready', 'refused']),
    )
    const two = text('two-parts')
    expect(two).toMatch(
      /Backend.*Renewal call.*Refuse an upload that cannot renew.*Admin.*Last renewal column.*Filter by renewal age/s,
    )
    expect(two).not.toMatch(/Done when|Refuses an expired session/)
    expect(text('features-open')).toMatch(
      /Renewal call.*Done when.*Refuses an expired session.*Last renewal column.*The column shows the time.*Hovering it names the upload/s,
    )
    expect(text('part-waits')).toMatch(
      /Waits for Session store and Upload limits to reach the base branch before its proof.*carries on by itself.*pull request https:\/\/github.com\/acme\/backend\/pull\/41.*branch upload-limits.*Renewal call/s,
    )
    expect(text('part-waits')).not.toMatch(/Continue now|Stop waiting/)
    const long = text('long-list')
    expect(long).toMatch(
      /Renew before an upload starts.*Show a renewal failure on the upload.*6 more/s,
    )
    expect(long).not.toMatch(/Help page on long uploads/)
    const ready = text('approved-ready')
    expect(ready).toMatch(/Renewal call.*Last renewal column/s)
    expect(ready).toMatch(/every part’s story with its features: it is ready to run\./)
    expect(ready).not.toMatch(/Add nothing to it|startGroupWork|No features/)
    expect(text('refused')).toMatch(/every part needs its features.*Admin.*No features/s)
    for (const state of states) {
      for (const word of ['land', 'landed', 'landing']) {
        expect(text(state.id), state.id).not.toMatch(new RegExp(`\\b${word}\\b`, 'i'))
      }
    }
  })

  it('pairs every accepted-unchecked state with a plain-pass base that never says it', () => {
    const scene = SCENES.find((s) => s.id === 'accepted-unchecked')
    const said = /accepted unchecked|never proven/i
    const states = scene?.states ?? []
    const bases = states.filter((s) => s.id.endsWith('-plain-pass') || s.id.endsWith('-passed'))
    expect(bases).toHaveLength(6)
    for (const base of bases) {
      const surface = base.id.replace(/-(plain-pass|passed)$/, '')
      const accepted = states.filter((s) => s.id.startsWith(`${surface}-accepted`))
      expect(accepted.length, surface).toBeGreaterThan(0)
      expect(renderToStaticMarkup(<>{base.render()}</>), base.id).not.toMatch(said)
      for (const state of accepted) {
        expect(renderToStaticMarkup(<>{state.render()}</>), state.id).toMatch(said)
      }
    }
  })

  it('pairs every unknown cost chip with a known-charge base: $? on the chip, the reason in its details', () => {
    const states = SCENES.find((s) => s.id === 'cost-chip')?.states ?? []
    const markup = (id: string) =>
      renderToStaticMarkup(<>{states.find((s) => s.id === id)?.render()}</>)
    const reason =
      /charge is (not known|unknown)|priced when|worked out from its tokens when it ends/
    const base = markup('known-charge')
    expect(base).toMatch(/\$0\.38/)
    expect(base).not.toMatch(/\$\?/)
    expect(base).not.toMatch(reason)
    const unknown = states.filter((s) => s.id.startsWith('unknown-'))
    expect(unknown.length).toBeGreaterThan(0)
    for (const state of unknown) {
      const drawn = markup(state.id)
      expect(drawn, state.id).toMatch(/\$\?/)
      expect(drawn, state.id).toMatch(reason)
      expect(drawn, state.id).not.toMatch(
        /Unknown \(subscription\)|Charge pending|No known price<\/span>/,
      )
    }
  })

  it('pairs a capability check on a plan with a known-cost base: $? and the plan beside it', () => {
    const states = SCENES.find((s) => s.id === 'cli-capability-card')?.states ?? []
    const markup = (id: string) =>
      renderToStaticMarkup(<>{states.find((s) => s.id === id)?.render()}</>)
    const plan = /\$\? — included in your Claude subscription up to its allowance/
    const base = markup('api-key-cost')
    expect(base).toMatch(/\$0\.50/)
    expect(base).not.toMatch(/\$\?/)
    for (const id of ['plan-cost', 'plan-and-api-key-cost']) {
      expect(markup(id), id).toMatch(plan)
      expect(markup(id), id).not.toMatch(/unknown \(subscription\)/i)
    }
    expect(markup('plan-and-api-key-cost')).toMatch(/\$0\.02 \+ \$\?/)
  })

  it('shows finishing a run with nothing to merge, a branch that committed nothing naming no commit', () => {
    const scene = SCENES.find((s) => s.id === 'settle-run-proposal')
    const html = (id: string) =>
      renderToStaticMarkup(<>{scene?.states.find((s) => s.id === id)?.render()}</>)
    expect(scene?.states.map((s) => s.id)).toEqual(['already-merged', 'committed-nothing'])
    expect(html('already-merged')).toContain('3e4fceb')
    const nothing = html('committed-nothing')
    expect(nothing).toContain('Done — nothing changed in the repo.')
    expect(nothing).not.toContain('3e4fceb')
    expect(nothing).not.toMatch(/Finish as merged|already merged/i)
  })

  it('shows a group leg whose run committed nothing as done with nothing changed, never merging or merged', () => {
    const scene = SCENES.find((s) => s.id === 'group-leg-committed-nothing')
    const html = (id: string) =>
      renderToStaticMarkup(<>{scene?.states.find((s) => s.id === id)?.render()}</>)
    expect(scene?.states.map((s) => s.id)).toEqual([
      'settling',
      'settled',
      'settled-phone',
      'group-going',
      'group-all-merged',
      'group-all-nothing-changed',
      'group-mixed',
      'group-waits-on-nothing-changed',
      'group-rejected',
      'group-left-out',
      'group-all-skipped',
    ])
    for (const id of ['settling', 'settled']) {
      const legs = html(id)
      expect(legs, id).toContain('Done · nothing changed')
      expect(legs.split('Done · nothing changed')[1], id).toMatch(/Merg/)
    }
  })

  it('shows the run page offer to finish a branch that committed nothing naming no commit', () => {
    const scene = SCENES.find((s) => s.id === 'already-merged-offer')
    const html = (id: string) =>
      renderToStaticMarkup(<>{scene?.states.find((s) => s.id === id)?.render()}</>)
    expect(scene?.states.map((s) => s.id)).toEqual(['already-merged', 'committed-nothing'])
    expect(html('already-merged')).toContain('Finish as already merged')
    const nothing = html('committed-nothing')
    expect(nothing).toContain('Done — nothing changed in the repo.')
    expect(nothing).toContain('Finish as done')
    expect(nothing).not.toMatch(/already merged|since /i)
  })

  it('draws every state of the server card', () => {
    const states = SCENES.find((s) => s.id === 'mcp-server-card')?.states ?? []
    expect(states.length).toBeGreaterThan(0)
    for (const state of states) {
      expect(renderToStaticMarkup(<>{state.render()}</>), state.id).not.toBe('')
    }
  })

  it('draws each before/after video state with what it says, and the video asked for', () => {
    const states = SCENES.find((s) => s.id === 'before-after-video')?.states ?? []
    const markup = (id: string) =>
      renderToStaticMarkup(<>{states.find((s) => s.id === id)?.render()}</>)
    expect(markup('counted')).toContain('Shows the change')
    expect(markup('not-counted')).toContain('Recorded on different devices')
    expect(markup('not-counted').indexOf('Shows the change')).toBeLessThan(
      markup('not-counted').indexOf('Recorded on different devices'),
    )
    expect(markup('new-screen')).toContain('recorded on the change alone')
    expect(markup('new-screen')).not.toContain('>Before<')
    expect(markup('narrow')).toContain('@md:grid-cols-2')
    const beats = markup('beats')
    expect(beats).toContain('data-testid="before-after-video-frame"')
    expect(beats).toContain('Recording beats')
    expect(beats.indexOf('Opens the chats list')).toBeLessThan(
      beats.indexOf('Scrolls back to the earlier place'),
    )
    expect(beats.indexOf('Scrolls back to the earlier place')).toBeLessThan(
      beats.indexOf('The list is where it was'),
    )
    expect(markup('request-video')).toContain('Require a before/after video')
  })

  it('draws the project’s fake-data setting with the line of the choice it holds', () => {
    const states = SCENES.find((s) => s.id === 'project-fake-data-in-product')?.states ?? []
    const markup = (id: string) =>
      renderToStaticMarkup(<>{states.find((s) => s.id === id)?.render()}</>)
    const ship = 'Fake-data code is committed with the work.'
    const keepOut = 'Fake-data code is used for proof only and left out when the work is merged.'
    for (const id of ['ship', 'keep-out']) {
      expect(markup(id), id).toContain('Fake data in the product')
      expect(markup(id), id).toContain('Ship it')
      expect(markup(id), id).toContain('Keep it out')
    }
    expect(markup('ship')).toContain(ship)
    expect(markup('ship')).not.toContain(keepOut)
    expect(markup('keep-out')).toContain(keepOut)
    expect(markup('keep-out')).not.toContain(ship)
  })

  it('draws a failed turn under a hidden notice exactly as the turn alone, Try again offered', () => {
    const states = SCENES.find((s) => s.id === 'chat-hidden-notice-tail')?.states ?? []
    const markup = (id: string) =>
      renderToStaticMarkup(<>{states.find((s) => s.id === id)?.render()}</>)
    const base = markup('failed-turn')
    expect(base).toMatch(/Try again/)
    expect(markup('failed-turn-hidden-notice')).toBe(base)
    const person = markup('person-message-hidden-notice')
    expect(person).toMatch(/Try again/)
    expect(person).not.toMatch(/waited over/)
  })

  it('offers the delete on whatever row ends the chat, and Try again where it is the agent’s input', () => {
    const states = SCENES.find((s) => s.id === 'chat-last-row-controls')?.states ?? []
    const markup = (id: string) =>
      renderToStaticMarkup(<>{states.find((s) => s.id === id)?.render()}</>)
    const deletes = (html: string) => html.split('aria-label="Delete last message"').length - 1
    const retries = (html: string) => html.split('>Try again<').length - 1
    expect(states.map((s) => s.id)).toEqual([
      'person-message-last',
      'background-results-last',
      'background-results-delete-hover',
      'stop-last',
      'agent-exchange-last',
      'agent-exchange-last-hidden',
    ])
    for (const state of states) {
      const html = markup(state.id)
      expect(deletes(html), state.id).toBe(1)
      expect(retries(html), state.id).toBe(state.id.startsWith('agent-exchange-last') ? 0 : 1)
    }
    expect(markup('agent-exchange-last')).toMatch(/Verifier sent it back/)
    const hidden = markup('agent-exchange-last-hidden')
    expect(hidden).not.toMatch(/Verifier sent it back/)
    expect(hidden).toMatch(/Added chapter 12 to the answer\./)
    expect(markup('background-results-last')).toMatch(/Background results/)
    const hovered = markup('background-results-delete-hover')
    expect(hovered.split('data-delete-preview="true"').length - 1).toBe(1)
    expect(hovered).toMatch(/opacity-100"><button[^>]*aria-label="Delete last message"/)
    expect(markup('background-results-last')).not.toMatch(/data-delete-preview/)
  })

  it('puts the Tests switch on a single run’s own outputs, keeps its pick, and says when a rewrite took too long', () => {
    const markup = (state: string) =>
      renderToStaticMarkup(
        <>
          {SCENES.find((s) => s.id === 'sign-off-outputs')
            ?.states.find((s) => s.id === state)
            ?.render()}
        </>,
      )
    const text = (state: string) => markup(state).replace(/<[^>]+>/g, ' ')
    const picked = (state: string) =>
      /aria-checked="true"[^>]*>(?:<[^>]+>)*([A-Za-z]+)/.exec(markup(state))?.[1]
    expect(text('run-tests')).toMatch(/Tests.*Plain.*Detailed/s)
    expect(picked('run-tests')).toBe('Plain')
    expect(picked('run-tests-rewriting')).toBe('Detailed')
    expect(picked('run-tests-kept')).toBe('Detailed')
    expect(picked('run-tests-timed-out')).toBe('Plain')
    expect(text('run-tests-rewriting')).toMatch(/Rewriting with detailed tests/)
    expect(text('run-tests-kept')).toMatch(/48\/48 passed/)
    expect(text('run-tests-timed-out')).toMatch(/The rewrite took too long/)
    for (const state of [
      'run-tests',
      'run-tests-rewriting',
      'run-tests-kept',
      'run-tests-timed-out',
    ]) {
      expect(text(state)).not.toMatch(/\bland(ed|ing)?\b/i)
    }
  })

  it('offers the ticket update once the whole ticket is ready, holds it back with why, and shows where it went', () => {
    const text = (scene: string, state: string) =>
      renderToStaticMarkup(
        <>
          {SCENES.find((s) => s.id === scene)
            ?.states.find((s) => s.id === state)
            ?.render()}
        </>,
      )
        .replace(/<[^>]+>/g, ' ')
        .replace(
          /&#x27;|&quot;|&amp;|&lt;|&gt;/g,
          (e) => ({ '&#x27;': "'", '&quot;': '"', '&amp;': '&', '&lt;': '<', '&gt;': '>' })[e]!,
        )
    const all = SCENES.find((s) => s.id === 'ticket-update')?.states ?? []
    const states = all.map((s) => s.id)
    const inline = all.filter((s) => !s.overlay).map((s) => s.id)
    expect(states).toEqual(
      expect.arrayContaining([
        'ready',
        'blocked',
        'posting',
        'posted',
        'refused',
        'thread',
        'confirm',
      ]),
    )
    expect(text('ticket-update', 'ready')).toMatch(
      /Ticket update.*Slack Message.*To #shop-team.*Open channel.*ABC-123 Add dark mode.*Post the ticket update/s,
    )
    expect(text('ticket-update', 'blocked')).toMatch(
      /Before it can go:.*still has \{\{loom\}\}, \{\{pr:shop-web\}\} to fill in\..*no link to Shop web’s pull request\./s,
    )
    expect(text('ticket-update', 'thread')).toMatch(/To the group’s watched thread.*Open thread/s)
    expect(text('ticket-update', 'posting')).toMatch(/Posting…/)
    expect(text('ticket-update', 'posted')).toMatch(
      /Posted.*Posted to #shop-team\..*Open in Slack/s,
    )
    expect(text('ticket-update', 'posted')).not.toMatch(/Post the ticket update/)
    expect(text('ticket-update', 'refused')).toMatch(/not_in_channel/)
    expect(text('ticket-update', 'no-channel')).toMatch(/No channel to post to yet/)
    expect(text('group-sign-off', 'ticket-update')).toMatch(
      /Ticket update.*Post the ticket update/s,
    )
    const held = text('group-sign-off', 'ticket-update-missing-link')
    expect(held).toMatch(/Slack Message · 1 PR link missing/)
    expect(held).toMatch(/No link yet to the pull request of:\s+acme-web/)
    expect(text('sign-off-outputs', 'missing-link')).toMatch(
      /No link yet to the pull request of:\s+acme-web/,
    )
    for (const [scene, ids] of [
      ['ticket-update', inline],
      ['merged-another-way', ['closed', 'link', 'commit', 'two-things', 'finishing', 'refused']],
    ] as const) {
      for (const id of ids) {
        expect(text(scene, id), `${scene}/${id}`).not.toMatch(/\bland(ed|ing)?\b/i)
        expect(text(scene, id), `${scene}/${id}`).not.toMatch(/\bAI\b|Claude/)
      }
    }
  })

  it('finishes a run as merged by a pull request link or a commit, asking first', () => {
    const text = (state: string) =>
      renderToStaticMarkup(
        <>
          {SCENES.find((s) => s.id === 'merged-another-way')
            ?.states.find((s) => s.id === state)
            ?.render()}
        </>,
      ).replace(/<[^>]+>/g, ' ')
    expect(text('closed')).toMatch(/Merged another way\?/)
    expect(text('closed')).not.toMatch(/Finish as merged/)
    expect(text('link')).toMatch(/Pull request link or commit.*Finish as merged/s)
    expect(text('two-things')).toMatch(/Paste one pull request link or one commit\./)
    expect(text('finishing')).toMatch(/Finishing…/)
    expect(text('refused')).toMatch(/is not merged into dev/)
  })

  it('lists each repo’s notices on the publish card, and previews a pull request title template', () => {
    const text = (scene: string, state: string) =>
      renderToStaticMarkup(
        <>
          {SCENES.find((s) => s.id === scene)
            ?.states.find((s) => s.id === state)
            ?.render()}
        </>,
      ).replace(/<[^>]+>/g, ' ')
    expect(text('publish-card', 'notices')).toMatch(
      /Shop API.*The short name “tokens” is one word.*How to test.*Shop web.*Screenshots.*Shop docs.*Open pull request/s,
    )
    expect(text('publish-card', 'ready')).not.toMatch(/section is missing/)
    expect(text('delivery-settings', 'title-template')).toMatch(
      /PR title.*Preview\s+ABC-123 Add dark mode/s,
    )
    expect(text('delivery-settings', 'title-inherited')).toMatch(
      /Preview\s+\[ABC-123\] Add dark mode/,
    )
    expect(text('delivery-settings', 'bad-title')).toMatch(
      /Uses \{summary\}; only \{ticket\} and \{ticketTitle\} are filled\./,
    )
    expect(text('delivery-settings', 'group-default')).toMatch(
      /PR title.*The PR Text’s title, else the story’s/s,
    )
  })

  it('shows the stash dialog leaving untracked files out and taking them', () => {
    const stash = SCENES.find((s) => s.id === 'git-stash')
    expect(stash?.states.map((s) => s.id)).toEqual(['tracked-only', 'include-untracked'])
  })

  it('shows a group’s home as its header, its projects and their map, nothing more', () => {
    const scene = SCENES.find((s) => s.id === 'group-home')
    expect(scene?.states.map((s) => s.id)).toEqual([
      'group',
      'empty',
      'map-reading',
      'map-not-read',
    ])
    const markup = (id: string) =>
      renderToStaticMarkup(<>{scene?.states.find((s) => s.id === id)?.render()}</>)
    for (const id of ['group', 'map-reading', 'map-not-read']) {
      expect(markup(id), id).toContain('MAIN')
      expect(markup(id), id).toContain('6 projects')
      expect(markup(id), id).toContain('Dependencies')
      expect(markup(id), id).not.toContain('Needs you')
    }
    expect(markup('empty')).toContain('0 projects')
    expect(markup('empty')).toContain('This group has no projects yet.')
    expect(markup('empty')).not.toContain('Dependencies')
    expect(scene?.controls?.map((c) => c.id)).toEqual(['dependencies'])
  })

  it('reports a duplicate or badly formed id', () => {
    const scene: Scene = {
      id: 'Bad Id',
      title: 'Bad',
      component: 'Bad',
      group: 'Chat',
      description: '',
      states: [
        { id: 'a', title: 'A', render: () => null },
        { id: 'a', title: 'A again', render: () => null },
      ],
    }
    expect(sceneProblems([scene, { ...scene, states: [] }])).toEqual([
      'scene "Bad Id": id is not kebab-case',
      'Bad Id/a: id used twice',
      'scene "Bad Id": id is not kebab-case',
      'scene "Bad Id": id used twice',
      'scene "Bad Id": no states',
    ])
  })
})

describe('showcase routes', () => {
  it('reads the index, a scene, a state and a miss', () => {
    expect(routeOf('')).toEqual({ kind: 'index' })
    expect(routeOf('?scene=button')).toMatchObject({ kind: 'scene', scene: { id: 'button' } })
    expect(routeOf('?scene=button&state=loading')).toMatchObject({
      kind: 'state',
      scene: { id: 'button' },
      state: { id: 'loading' },
    })
    expect(routeOf('?scene=nope')).toEqual({ kind: 'missing', sceneId: 'nope' })
    expect(routeOf('?scene=button&state=nope')).toEqual({
      kind: 'missing',
      sceneId: 'button',
      stateId: 'nope',
    })
  })

  it('round-trips every state through its URL', () => {
    for (const scene of SCENES) {
      expect(routeOf(sceneHref(scene.id))).toMatchObject({ kind: 'scene', scene: { id: scene.id } })
      for (const state of scene.states) {
        expect(routeOf(sceneHref(scene.id, state.id))).toMatchObject({
          kind: 'state',
          scene: { id: scene.id },
          state: { id: state.id },
        })
      }
    }
  })
})

describe('showcase states', () => {
  // An overlay state portals into document.body, which the server renderer has none of; the
  // capture of its URL is what shows it.
  const inline = SCENES.flatMap((scene) =>
    scene.states
      .filter((s) => !s.overlay)
      .map((state) => [`${scene.id}/${state.id}`, state] as const),
  )

  it.each(inline)('%s renders the same markup on every render', (_, state) => {
    const first = renderToStaticMarkup(<>{state.render()}</>)
    expect(first.length).toBeGreaterThan(0)
    expect(renderToStaticMarkup(<>{state.render()}</>)).toBe(first)
  })

  describe('the Playground', () => {
    const toggle: Scene = {
      id: 'pill',
      title: 'Pill',
      component: 'Pill',
      group: 'Primitives',
      description: '',
      states: [{ id: 'a', title: 'A', render: () => null }],
      controls: [
        {
          id: 'status',
          label: 'Status',
          kind: 'choice',
          options: [
            { id: 'running', label: 'Running' },
            { id: 'done', label: 'Done' },
          ],
          default: 'running',
        },
        { id: 'unread', label: 'Unread', kind: 'toggle', default: false },
      ],
      presets: [{ id: 'done', name: 'Done', values: { status: 'done' } }],
      play: (values) => <span>{JSON.stringify(values)}</span>,
    }
    const plain = {
      ...toggle,
      id: 'plain',
      controls: undefined,
      presets: undefined,
      play: undefined,
    }

    it('opens a scene set by its controls, the default for what is missing or not allowed', () => {
      const route = routeOf('?scene=pill&play=1&status=done&unread=maybe&theme=dark', [toggle])
      expect(route).toEqual({
        kind: 'play',
        scene: toggle,
        values: { status: 'done', unread: 'false' },
      })
      expect(routeOf('?scene=plain&play=1', [plain])).toEqual({ kind: 'missing', sceneId: 'plain' })
      expect(routeOf('?scene=pill&play=0', [toggle])).toEqual({ kind: 'scene', scene: toggle })
      expect(routeOf('?scene=plain&state=a&play=1&theme=dark', [plain])).toEqual({
        kind: 'state',
        scene: plain,
        state: plain.states[0],
      })
    })

    it('reads the theme a page asks for', () => {
      expect(themeOf('?theme=dark')).toBe('dark')
      expect(themeOf('?theme=light')).toBe('light')
      expect(themeOf('?theme=blue')).toBeUndefined()
      expect(themeOf('')).toBeUndefined()
    })

    it('posts the scenes it can set, as the Design view reads them', () => {
      const message = playgroundMessage([
        toggle,
        plain,
        { ...toggle, id: 'page', kind: 'screen', controls: undefined, presets: undefined },
      ])
      expect(parseDesignPlaygroundManifest(message)).toEqual({
        scenes: [
          {
            id: 'pill',
            name: 'Pill',
            kind: 'component',
            group: 'Primitives',
            controls: toggle.controls,
            presets: toggle.presets,
          },
          {
            id: 'page',
            name: 'Pill',
            kind: 'screen',
            group: 'Primitives',
            controls: [],
            presets: [],
          },
        ],
      })
    })

    it('posts every scene of the showcase with controls, and each plays', () => {
      const posted = parseDesignPlaygroundManifest(playgroundMessage())!.scenes
      expect(posted.map((s) => s.id)).toEqual(
        expect.arrayContaining(['run-header', 'run-model-chip']),
      )
      for (const scene of SCENES.filter((s) => s.play)) {
        const route = routeOf(`?scene=${scene.id}&play=1`)
        expect(route.kind).toBe('play')
        if (route.kind === 'play')
          expect(renderToStaticMarkup(<>{scene.play!(route.values)}</>)).not.toBe('')
      }
    })

    it('reports controls a URL cannot carry and presets no control takes', () => {
      const bad: Scene = {
        ...toggle,
        controls: [
          ...toggle.controls!,
          { id: 'theme', label: 'Theme', kind: 'toggle', default: false },
          { id: 'unread', label: 'Unread', kind: 'toggle', default: false },
          { id: 'Big', label: 'Big', kind: 'toggle', default: false },
        ],
        presets: [
          { id: 'p', name: 'P', values: { status: 'gone', unread: 'true', nope: 'x' } },
          { id: 'q', name: 'Q', values: { unread: 'yes' } },
        ],
      }
      expect(sceneProblems([bad, { ...plain, controls: toggle.controls }])).toEqual([
        'pill: control "theme" cannot be a URL parameter',
        'pill: control "unread" used twice',
        'pill: control "Big" cannot be a URL parameter',
        'pill: preset "p" sets status=gone',
        'pill: preset "p" sets nope=x',
        'pill: preset "q" sets unread=yes',
        'scene "plain": controls but no play',
      ])
    })
  })
})
