import { describe, expect, it } from 'vitest'
import {
  approveActionDescriptors,
  approveActionRequest,
  checkedOutBranchName,
  earnedApproveActions,
  mergeWhenGreenNotice,
} from './approveActions'

const base = { branch: 'run/abc', baseBranch: 'main', hasRemote: true, fileCount: 3 }

describe('approveActionDescriptors', () => {
  it('offers each way to approve, least committal first', () => {
    // Least-committal first: the last option is the merge that changes the
    // working tree straight away, so a mis-click lands on the safest option.
    expect(approveActionDescriptors(base).map((d) => d.action)).toEqual([
      'leave-branch',
      'create-pr',
      'merge-when-green',
      'reword',
      'merge-as',
      'merge',
    ])
  })

  it('says where the work ends up, naming the actual branches', () => {
    const all = approveActionDescriptors(base)
    const leave = all.find((d) => d.action === 'leave-branch')
    const pr = all.find((d) => d.action === 'create-pr')
    const merge = all.find((d) => d.action === 'merge')
    expect(leave?.effects.join(' ')).toContain('run/abc')
    expect(pr?.effects.join(' ')).toContain('run/abc')
    expect(merge?.effects.join(' ')).toContain('main')
  })

  it('warns that create-pr PUSHES — the one outward-facing action', () => {
    const pr = approveActionDescriptors(base).find((d) => d.action === 'create-pr')
    expect(pr?.effects.some((e) => /push/i.test(e))).toBe(true)
    expect(pr?.hint).toMatch(/pull request/i)
  })

  it('states that leave-branch changes nothing in the working tree', () => {
    const leave = approveActionDescriptors(base).find((d) => d.action === 'leave-branch')
    expect(leave?.effects.some((e) => /nothing is merged|not.*merged|no changes/i.test(e))).toBe(
      true,
    )
  })

  it('mentions how many files land on a merge', () => {
    const merge = approveActionDescriptors({ ...base, fileCount: 7 }).find(
      (d) => d.action === 'merge',
    )
    expect(merge?.effects.join(' ')).toContain('7 file')
  })

  it('disables create-pr with a reason when the project has no remote', () => {
    const pr = approveActionDescriptors({ ...base, hasRemote: false }).find(
      (d) => d.action === 'create-pr',
    )
    expect(pr?.disabledReason).toMatch(/no remote/i)
    // The other two stay available — a missing remote is not a reason to block merging.
    const others = approveActionDescriptors({ ...base, hasRemote: false }).filter(
      (d) => d.action !== 'create-pr',
    )
    expect(others.every((d) => d.disabledReason === undefined)).toBe(true)
  })

  it('every action has a hint and a confirm label, so no button is unexplained', () => {
    for (const d of approveActionDescriptors(base)) {
      expect(d.hint.length).toBeGreaterThan(10)
      expect(d.confirmLabel.length).toBeGreaterThan(0)
      expect(d.effects.length).toBeGreaterThan(0)
    }
  })
})

describe('approveActionDescriptors — a project with no git of its own', () => {
  const GIT_WORDS = /merge|branch|commit|pull request|\bPR\b|push|squash|git/i
  const shadow = approveActionDescriptors({ ...base, shadow: true })

  it('offers one way to approve — bringing the work into the project folder', () => {
    expect(shadow.map((d) => [d.action, d.label])).toEqual([['merge', 'Approve']])
    expect(shadow[0]!.effects.join(' ')).toMatch(/3 files/)
    expect(shadow[0]!.effects.join(' ')).toMatch(/project folder/)
  })

  it('says it without a word of git', () => {
    const d = shadow[0]!
    for (const text of [d.label, d.hint, d.title, d.confirmLabel, ...d.effects]) {
      expect(text).not.toMatch(GIT_WORDS)
    }
  })

  it('leads with it whatever the evidence says', () => {
    expect(earnedApproveActions(shadow, 'partly')?.primary.action).toBe('merge')
  })
})

describe('earnedApproveActions', () => {
  const all = approveActionDescriptors(base)

  it('lets a proven run merge from the front', () => {
    const earned = earnedApproveActions(all, 'proven')
    expect(earned?.primary.action).toBe('merge')
    expect(earned?.rest.map((d) => d.action)).toEqual([
      'leave-branch',
      'create-pr',
      'merge-when-green',
      'reword',
      'merge-as',
    ])
  })

  it('puts leave-branch in front of anything less than proven', () => {
    for (const key of ['partly', 'failed', 'not-run'] as const) {
      const earned = earnedApproveActions(all, key)
      expect(earned?.primary.action).toBe('leave-branch')
      expect(earned?.rest.map((d) => d.action)).toEqual([
        'create-pr',
        'merge-when-green',
        'reword',
        'merge-as',
        'merge',
      ])
    }
  })

  it('never drops an action — the menu holds everything that is not primary', () => {
    const earned = earnedApproveActions(all, 'partly')
    expect([earned?.primary, ...(earned?.rest ?? [])]).toHaveLength(all.length)
  })

  it('falls back to the first descriptor when the earned lead is missing', () => {
    const onlyPr = all.filter((d) => d.action === 'create-pr')
    expect(earnedApproveActions(onlyPr, 'proven')?.primary.action).toBe('create-pr')
  })

  it('is undefined with nothing to offer', () => {
    expect(earnedApproveActions([], 'proven')).toBeUndefined()
  })
})

describe('earnedApproveActions — three earned tiers', () => {
  const ds = approveActionDescriptors({
    branch: 'agent/x',
    baseBranch: 'main',
    hasRemote: true,
    fileCount: 2,
  })

  it('a proven run merges from the front', () => {
    const e = earnedApproveActions(ds, 'proven')
    expect(e?.primary.action).toBe('merge')
    expect(e?.approveLeads).toBe(true)
  })

  it('a partly proven run leads with the option that changes nothing shared', () => {
    const e = earnedApproveActions(ds, 'partly')
    expect(e?.primary.action).toBe('leave-branch')
    expect(e?.approveLeads).toBe(true)
  })

  it('a FAILED run stops leading with an approve at all', () => {
    // Approving is still possible, but it is no longer the obvious move.
    const e = earnedApproveActions(ds, 'failed')
    expect(e?.approveLeads).toBe(false)
  })

  it('carries the menu head that says what the evidence supports', () => {
    expect(earnedApproveActions(ds, 'proven')?.menuHead).toMatch(/merge is the safe option/i)
    expect(earnedApproveActions(ds, 'failed')?.menuHead).toMatch(/read the report first/i)
  })

  it('names where the work ends up rather than saying a bare "Approve"', () => {
    const keep = ds.find((d) => d.action === 'leave-branch')
    expect(keep?.label).toBe('Approve, keep on branch')
    expect(keep?.safest).toBe(true)
  })

  it('marks every merge as the option that needs proof', () => {
    for (const action of ['merge', 'merge-when-green', 'reword', 'merge-as'] as const) {
      expect(ds.find((d) => d.action === action)?.warnUnlessProven).toBe(true)
    }
  })
})

describe('the newer approve actions', () => {
  const all = approveActionDescriptors(base)

  it('says merge-when-green waits, and merges now only when verification already passed', () => {
    const armed = all.find((d) => d.action === 'merge-when-green')
    const text = armed?.effects.join(' ')
    expect(text).toMatch(/waits and merges once it does/)
    expect(text).toMatch(/already passed/)
    expect(text).toMatch(/refuses it, changing nothing/)
    expect(text).toMatch(/when that merge lands/)
    expect(text).toMatch(/fast-forwards the checkout/)
    expect(text).not.toMatch(/stash/)
    expect(text).toContain('run/abc')
    expect(text).toContain('main')
    expect(armed?.needsMessage).toBeUndefined()
    expect(armed?.needsMergeShape).toBeUndefined()
    expect(armed?.needsDestination).toBe(true)
  })

  it('says reword squashes into one commit and will not run without a message', () => {
    const reword = all.find((d) => d.action === 'reword')
    expect(reword?.needsMessage).toBe(true)
    expect(reword?.effects.join(' ')).toMatch(/one commit on main/)
    expect(reword?.hint).toMatch(/message you write/)
  })

  it('says merge-as lands in the chosen shape and refuses a fast-forward that cannot', () => {
    const mergeAs = all.find((d) => d.action === 'merge-as')
    expect(mergeAs?.needsMergeShape).toBe(true)
    expect(mergeAs?.effects.join(' ')).toMatch(/shape you choose/)
    expect(mergeAs?.effects.join(' ')).toMatch(/fast-forward is refused/)
  })

  it('mentions how many files each new merge would apply', () => {
    const described = approveActionDescriptors({ ...base, fileCount: 7 })
    for (const action of ['merge-when-green', 'reword', 'merge-as'] as const) {
      expect(described.find((d) => d.action === action)?.effects.join(' ')).toContain('7 file')
    }
  })
})

describe('approveActionRequest', () => {
  const byAction = (action: string) =>
    approveActionDescriptors(base).find((d) => d.action === action)!

  it('sends reword’s message and keeps the note as the reason', () => {
    expect(
      approveActionRequest(byAction('reword'), { note: ' looks good ', message: ' Ship the fix ' }),
    ).toEqual({
      ok: true,
      body: { action: 'reword', reason: 'looks good', message: 'Ship the fix' },
    })
  })

  it('refuses reword with a blank message and sends nothing', () => {
    const refused = approveActionRequest(byAction('reword'), { message: '   ', note: 'a note' })
    expect(refused.ok).toBe(false)
    if (!refused.ok) expect(refused.reason).toMatch(/commit message/i)
  })

  it('sends merge-as only with a real shape', () => {
    expect(approveActionRequest(byAction('merge-as'), { mergeAs: 'squash' })).toEqual({
      ok: true,
      body: { action: 'merge-as', mergeAs: 'squash' },
    })
    expect(approveActionRequest(byAction('merge-as'), { mergeAs: 'rebase' }).ok).toBe(false)
    expect(approveActionRequest(byAction('merge-as'), {}).ok).toBe(false)
  })

  it('sends merge-when-green only with a named destination, and drops a leftover message', () => {
    const missing = approveActionRequest(byAction('merge-when-green'), {
      note: 'after checks',
      message: 'should not ride along',
      mergeAs: 'squash',
    })
    expect(missing.ok).toBe(false)
    if (!missing.ok) expect(missing.reason).toMatch(/destination branch/i)

    expect(
      approveActionRequest(byAction('merge-when-green'), {
        note: 'after checks',
        message: 'should not ride along',
        mergeAs: 'squash',
        expectedTargetBranch: '  main  ',
      }),
    ).toEqual({
      ok: true,
      body: { action: 'merge-when-green', reason: 'after checks', expectedTargetBranch: 'main' },
    })
  })

  it('does not attach a commit message or a destination to keeping the branch', () => {
    expect(
      approveActionRequest(byAction('leave-branch'), {
        message: 'nope',
        mergeAs: 'squash',
        expectedTargetBranch: 'main',
      }),
    ).toEqual({ ok: true, body: { action: 'leave-branch' } })
  })
})

describe('checkedOutBranchName', () => {
  it('is the branch that is checked out', () => {
    expect(
      checkedOutBranchName([
        { name: 'dev', current: false },
        { name: ' release/next ', current: true },
      ]),
    ).toBe('release/next')
  })

  it('is absent when nothing is checked out', () => {
    expect(checkedOutBranchName([{ name: 'main' }])).toBeUndefined()
    expect(checkedOutBranchName([{ name: '  ', current: true }])).toBeUndefined()
    expect(checkedOutBranchName(undefined)).toBeUndefined()
  })
})

describe('mergeWhenGreenNotice', () => {
  it('says the merge is waiting, and names a refusal', () => {
    expect(mergeWhenGreenNotice({ mergeWhenGreen: { settleRefused: undefined } })).toEqual({
      tone: 'neutral',
      message: 'Set to merge once verification passes. Nothing is merged until then.',
    })
    expect(
      mergeWhenGreenNotice({
        mergeWhenGreen: { settleRefused: { reason: 'Verification failed.' } },
      }),
    ).toEqual({ tone: 'warning', message: 'Verification failed.' })
  })

  it('says nothing once merged, or when the review was never armed', () => {
    expect(mergeWhenGreenNotice({ mergedAt: 1, mergeWhenGreen: {} })).toBeUndefined()
    expect(mergeWhenGreenNotice({})).toBeUndefined()
    expect(mergeWhenGreenNotice(undefined)).toBeUndefined()
  })
})
