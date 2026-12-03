import {
  CAPTURE_RECORD_NOT_THE_TOOLS_REASON,
  CODE_REVIEW_APPROACH,
  DEVELOPER_CHECKS_APPROACH,
  DOCUMENT_REPORT_APPROACH,
  EVIDENCE_FILE_CHANGED_REASON,
  EVIDENCE_RECORD_UNVOUCHED_REASON,
  FEATURE_REPORT_APPROACH,
  FINAL_REPORT_APPROACH,
  LOOM_WALKTHROUGH_APPROACH,
  SIGN_OFF_OUTPUT_APPROACH,
} from 'thefactory-tools/constants'
import { describe, expect, it } from 'vitest'
import {
  comparisonPairFacts,
  evidenceViewerImages,
  groupEvidence,
  isReadableNote,
  fileNameSlug,
  isViewableImage,
  latestReport,
  screenPairFileStem,
  screenPairMeta,
  screenPairOpenLabel,
  screenPairs,
  summarizeEvidence,
  toEvidenceTile,
  evidenceFiledWithin,
  reviewerVerdict,
  codeReviewVerdict,
  isProofFiling,
  isVerifierFiling,
  orderReports,
  reportAuthor,
  reportProvenance,
  runReports,
} from './reviewEvidenceView'
import {
  SCREEN_PAIR_CAPTURING_META,
  SCREEN_PAIR_FACT,
  SCREEN_PAIR_META,
  SCREEN_PAIR_MOTION_LABEL,
} from './reviewEvidenceViewConstants'
import type { ScreenPair } from './reviewEvidenceViewTypes'
import type { ReviewEvidenceRef } from '../api/generated'

const ref = (over: Partial<ReviewEvidenceRef> = {}): ReviewEvidenceRef =>
  ({
    id: 'e1',
    runId: 'r1',
    projectId: 'p1',
    kind: 'screenshot',
    path: 'x.png',
    mediaType: 'image/png',
    bytes: 10,
    createdAt: 1,
    ...over,
  }) as ReviewEvidenceRef

describe('isViewableImage', () => {
  it('is true only for images', () => {
    expect(isViewableImage(ref())).toBe(true)
    expect(isViewableImage(ref({ mediaType: 'video/mp4' }))).toBe(false)
    expect(isViewableImage(ref({ mediaType: 'text/markdown' }))).toBe(false)
  })
})

describe('isReadableNote', () => {
  it('is true for text/markdown/json notes (so their text is fetched + shown inline)', () => {
    expect(isReadableNote(ref({ mediaType: 'text/markdown' }))).toBe(true)
    expect(isReadableNote(ref({ mediaType: 'text/plain' }))).toBe(true)
    expect(isReadableNote(ref({ mediaType: 'application/json' }))).toBe(true)
  })
  it('is false for images (those render as pictures, not text)', () => {
    expect(isReadableNote(ref({ mediaType: 'image/png' }))).toBe(false)
  })
  it('is false for a page to try, whose HTML is never fetched as text', () => {
    expect(isReadableNote(ref({ mediaType: 'text/html', kind: 'try-it' }))).toBe(false)
    expect(isReadableNote(ref({ mediaType: 'text/html', kind: 'file' }))).toBe(true)
  })
})

describe('toEvidenceTile', () => {
  it('prefers the label, then the phase, then the kind', () => {
    expect(toEvidenceTile(ref({ label: 'Settings, after' })).caption).toBe('Settings, after')
    expect(toEvidenceTile(ref({ phase: 'before' })).caption).toBe('Before')
    expect(toEvidenceTile(ref({ kind: 'recording' })).caption).toBe('recording')
  })

  it('ignores a blank label rather than rendering an empty caption', () => {
    expect(toEvidenceTile(ref({ label: '   ', phase: 'after' })).caption).toBe('After')
  })
})

describe('groupEvidence', () => {
  it('pairs before/after of the same subject — the pair IS the answer', () => {
    const groups = groupEvidence([
      toEvidenceTile(ref({ id: 'a', subject: 'settings', phase: 'before' })),
      toEvidenceTile(ref({ id: 'b', subject: 'settings', phase: 'after' })),
    ])
    expect(groups).toHaveLength(1)
    expect(groups[0]?.before?.ref.id).toBe('a')
    expect(groups[0]?.after?.ref.id).toBe('b')
  })

  it('keeps unpaired items rather than forcing them into a comparison', () => {
    const groups = groupEvidence([
      toEvidenceTile(ref({ id: 'a', subject: 'settings', phase: 'after' })),
      toEvidenceTile(ref({ id: 'loose' })),
    ])
    const loose = groups.find((g) => g.key === '__loose__')
    expect(loose?.singles.map((t) => t.ref.id)).toEqual(['loose'])
    expect(groups.find((g) => g.key === 'settings')?.before).toBeUndefined()
  })

  it('does not let a SECOND after silently replace the first', () => {
    // Two afters is new evidence, not a correction — dropping one would hide it.
    const groups = groupEvidence([
      toEvidenceTile(ref({ id: 'a1', subject: 's', phase: 'after' })),
      toEvidenceTile(ref({ id: 'a2', subject: 's', phase: 'after' })),
    ])
    expect(groups[0]?.after?.ref.id).toBe('a1')
    expect(groups[0]?.singles.map((t) => t.ref.id)).toEqual(['a2'])
  })

  it('needs BOTH subject and phase to pair', () => {
    const groups = groupEvidence([
      toEvidenceTile(ref({ id: 'a', subject: 's' })),
      toEvidenceTile(ref({ id: 'b', phase: 'after' })),
    ])
    expect(groups).toHaveLength(1)
    expect(groups[0]?.key).toBe('__loose__')
  })

  it('is empty for no evidence', () => {
    expect(groupEvidence([])).toEqual([])
  })
})

describe('build-aware evidence grouping', () => {
  const capture = (
    id: string,
    phase: 'before' | 'after',
    sha: string,
    platform: 'web' | 'android' = 'web',
    variant = 'desktop',
    createdAt = 1,
    extra: Partial<ReviewEvidenceRef> = {},
  ) =>
    toEvidenceTile(
      ref({
        id,
        phase,
        subject: 'Settings',
        createdAt,
        build: { sha, platform, variant, dirty: false },
        ...extra,
      }),
    )

  it('joins the base to each head bucket without mixing platforms or variants', () => {
    const groups = groupEvidence(
      [
        capture('wb', 'before', 'base'),
        capture('wa', 'after', 'head'),
        capture('ab', 'before', 'base', 'android', 'debug'),
        capture('aa', 'after', 'head', 'android', 'debug'),
        capture('nb', 'before', 'base', 'web', 'narrow'),
        capture('na', 'after', 'head', 'web', 'narrow'),
      ],
      { baseSha: 'base' },
    )
    expect(groups.map((g) => [g.before?.ref.id, g.after?.ref.id])).toEqual([
      ['wb', 'wa'],
      ['ab', 'aa'],
      ['nb', 'na'],
    ])
    expect(new Set(groups.map((g) => g.key)).size).toBe(3)
  })

  it('keeps head commits separate and folds only the older build in the same lane', () => {
    const tiles = [
      capture('base', 'before', 'base'),
      capture('old', 'after', 'head-1', 'web', 'desktop', 2),
      capture('new', 'after', 'head-2', 'web', 'desktop', 3),
    ]
    for (const input of [tiles, [...tiles].reverse()]) {
      const groups = groupEvidence(input, { baseSha: 'base' })
      expect(groups).toHaveLength(2)
      expect(groups.find((g) => g.after?.ref.id === 'old')?.earlier).toBe(true)
      expect(groups.find((g) => g.after?.ref.id === 'new')?.earlier).toBeUndefined()
      expect(groups.every((g) => g.before?.ref.id === 'base')).toBe(true)
      expect(screenPairs(groups).filter((p) => p.earlier)).toHaveLength(1)
    }
  })

  it('shows a wrong-base pair as two singles with the actual and expected sha', () => {
    const groups = groupEvidence([capture('b', 'before', 'wrong'), capture('a', 'after', 'head')], {
      baseSha: 'base',
    })
    const pairs = screenPairs(groups)
    expect(pairs).toHaveLength(2)
    expect(pairs.every((p) => p.class === 'single' && !p.before)).toBe(true)
    expect(pairs.every((p) => p.note?.includes('wrong') && p.note.includes('base'))).toBe(true)
    expect(screenPairMeta(pairs[0], { capturing: false })).toBe(pairs[0].note)
  })

  it('uses each reviewed run’s own base', () => {
    const groups = groupEvidence(
      [
        capture('b', 'before', 'base'),
        capture('a', 'after', 'head', 'web', 'desktop', 2, { runId: 'other' }),
      ],
      { baseShaByRun: new Map([['other', 'different-base']]) },
    )
    expect(screenPairs(groups).every((p) => p.class === 'single')).toBe(true)
  })

  it('does not silently replace an explicitly compared before with a valid one', () => {
    const groups = groupEvidence(
      [
        capture('wrong', 'before', 'wrong'),
        capture('valid', 'before', 'base'),
        capture('a', 'after', 'head', 'web', 'desktop', 2, {
          comparison: {
            beforeId: 'wrong',
            changedPixels: 10,
            totalPixels: 100,
            identical: false,
            resized: false,
          },
        }),
      ],
      { baseSha: 'base' },
    )
    expect(groups.some((g) => g.before && g.after)).toBe(false)
    expect(screenPairs(groups).find((p) => p.after?.ref.id === 'a')?.note).toContain('wrong')
  })

  it('does not pair across platforms, and explains both singles', () => {
    const pairs = screenPairs(
      groupEvidence([capture('b', 'before', 'base'), capture('a', 'after', 'head', 'android')], {
        baseSha: 'base',
      }),
    )
    expect(pairs).toHaveLength(2)
    expect(pairs.every((p) => p.class === 'single' && p.note?.includes('platforms'))).toBe(true)
  })

  it.each([false, true])(
    'keeps a valid web pair when Android has no before (explicit target: %s)',
    (explicit) => {
      const comparison = {
        beforeId: 'wb',
        changedPixels: 10,
        totalPixels: 100,
        identical: false,
        resized: false,
      }
      const webBefore = capture('wb', 'before', 'base')
      const webAfter = capture('wa', 'after', 'head', 'web', 'desktop', 2, { comparison })
      const androidAfter = capture('aa', 'after', 'head', 'android', 'debug', 3, {
        ...(explicit ? { comparison } : {}),
      })
      for (const input of [
        [webBefore, webAfter, androidAfter],
        [webAfter, webBefore, androidAfter],
        [webAfter, androidAfter, webBefore],
        [webBefore, androidAfter, webAfter],
        [androidAfter, webBefore, webAfter],
        [androidAfter, webAfter, webBefore],
      ]) {
        const groups = groupEvidence(input, { baseSha: 'base' })
        const web = groups.find((g) => g.after?.ref.id === 'wa')!
        expect(web.before?.ref.id).toBe('wb')
        expect(web.note).toBeUndefined()
        const pairs = screenPairs(groups)
        expect(pairs).toHaveLength(2)
        expect(pairs.find((p) => p.after?.ref.id === 'wa')?.class).toBe('changed')
        const android = pairs.find((p) => p.after?.ref.id === 'aa')!
        expect(android.before).toBeUndefined()
        expect(android.class).toBe('single')
        expect(android.note).toContain('platforms or variants')
      }
    },
  )

  it('refuses dirty before builds and build-backed captures without a known base', () => {
    const before = capture('b', 'before', 'base', 'web', 'desktop', 1, {
      build: { sha: 'base', platform: 'web', variant: 'desktop', dirty: true },
    })
    const after = capture('a', 'after', 'head')
    expect(screenPairs(groupEvidence([before, after], { baseSha: 'base' }))[0].note).toContain(
      'uncommitted',
    )
    expect(screenPairs(groupEvidence([before, after]))[0].note).toContain('unknown')
  })
})

describe('summarizeEvidence', () => {
  it('counts by kind', () => {
    expect(summarizeEvidence([ref(), ref({ kind: 'screenshot' }), ref({ kind: 'report' })])).toBe(
      '2 screenshots · 1 report',
    )
  })

  it('says so plainly when there is nothing', () => {
    expect(summarizeEvidence([])).toBe('No evidence recorded')
  })
})

describe('evidenceViewerImages', () => {
  const tile = (id: string, caption: string, dataUri?: string) => ({
    ref: ref({ id }),
    caption,
    ...(dataUri ? { dataUri } : {}),
  })

  it('orders before → after → singles and phase-prefixes the pair', () => {
    const images = evidenceViewerImages({
      key: 'login',
      title: 'login',
      before: tile('b', 'Login screen', 'data:image/png;base64,BB'),
      after: tile('a', 'Login screen', 'data:image/png;base64,AA'),
      singles: [tile('s', 'Stray shot', 'data:image/png;base64,SS')],
    })
    expect(images.map((i) => i.id)).toEqual(['b', 'a', 's'])
    expect(images[0].caption).toBe('Before — Login screen')
    expect(images[1].caption).toBe('After — Login screen')
    // A single carries no phase prefix — it is not half of a comparison.
    expect(images[2].caption).toBe('Stray shot')
  })

  it('skips items whose bytes never loaded, so the viewer never opens on a blank frame', () => {
    const images = evidenceViewerImages({
      key: 'k',
      title: 'k',
      before: tile('b', 'no bytes yet'),
      after: tile('a', 'loaded', 'data:image/png;base64,AA'),
      singles: [tile('s', 'a note with no image')],
    })
    expect(images.map((i) => i.id)).toEqual(['a'])
  })

  it('returns nothing for a group with no loaded images', () => {
    expect(evidenceViewerImages({ key: 'k', title: 'k', singles: [] })).toEqual([])
  })
})

describe('screenPairs', () => {
  const tiles = (...refs: ReviewEvidenceRef[]) => groupEvidence(refs.map(toEvidenceTile))

  it('a before and an after of one subject become one pair tile', () => {
    const pairs = screenPairs(
      tiles(
        ref({ id: 'a', subject: 'login', phase: 'before', createdAt: 5 }),
        ref({ id: 'b', subject: 'login', phase: 'after', createdAt: 6 }),
      ),
    )
    expect(pairs).toHaveLength(1)
    expect(pairs[0].class).toBe('pair')
    expect(pairs[0].before?.ref.id).toBe('a')
    expect(pairs[0].after?.ref.id).toBe('b')
    expect(pairs[0].title).toBe('login')
  })

  it.each([
    { identical: false, expected: 'changed' },
    { identical: true, expected: 'unchanged' },
    { identical: false, unavailable: 'Cannot decode image', expected: 'unavailable' },
    { identical: true, unavailable: 'Cannot decode image', expected: 'unavailable' },
  ])('classifies a filed comparison as $expected', ({ identical, unavailable, expected }) => {
    const [pair] = screenPairs(
      tiles(
        ref({ id: 'before', subject: 'login', phase: 'before' }),
        ref({
          id: 'after',
          subject: 'login',
          phase: 'after',
          comparison: {
            identical,
            changedPixels: identical ? 0 : 1,
            totalPixels: 100,
            resized: false,
            beforeId: 'before',
            ...(unavailable ? { unavailable } : {}),
          },
        }),
      ),
    )
    expect(pair.class).toBe(expected)
    expect(screenPairMeta(pair, { capturing: false })).toBe(SCREEN_PAIR_META[pair.class])
    expect(screenPairMeta(pair, { capturing: true })).toBe(SCREEN_PAIR_CAPTURING_META)
    expect(comparisonPairFacts(pair)).toEqual([SCREEN_PAIR_FACT[pair.class]])
  })

  it('does not apply a comparison measured against a different before', () => {
    const [pair] = screenPairs(
      tiles(
        ref({ id: 'before', subject: 'login', phase: 'before' }),
        ref({
          id: 'after',
          subject: 'login',
          phase: 'after',
          comparison: {
            identical: true,
            changedPixels: 0,
            totalPixels: 100,
            resized: false,
            beforeId: 'other',
          },
        }),
      ),
    )
    expect(pair.class).toBe('unavailable')
  })

  it('puts changed pairs first without renumbering or disturbing walkthrough order within classes', () => {
    const refs = ['same', 'changed-one', 'unknown', 'changed-two'].flatMap((subject, i) => [
      ref({ id: `${subject}-before`, subject, phase: 'before', createdAt: i * 2 }),
      ref({
        id: `${subject}-after`,
        subject,
        phase: 'after',
        createdAt: i * 2 + 1,
        ...(subject === 'unknown'
          ? {}
          : {
              comparison: {
                identical: subject === 'same',
                changedPixels: subject === 'same' ? 0 : 1,
                totalPixels: 100,
                resized: false,
              },
            }),
      }),
    ])
    const groups = tiles(...refs)
    const pairs = screenPairs(groups)
    expect(pairs.map((p) => [p.index, p.key, p.class])).toEqual([
      [2, 'changed-one', 'changed'],
      [4, 'changed-two', 'changed'],
      [1, 'same', 'unchanged'],
      [3, 'unknown', 'pair'],
    ])
    expect(groups.map((g) => g.key)).toEqual(['same', 'changed-one', 'unknown', 'changed-two'])
  })

  it('an after with no before is new; a before with no after is removed', () => {
    const pairs = screenPairs(
      tiles(
        ref({ id: 'a', subject: 'onboarding', phase: 'after', createdAt: 1 }),
        ref({ id: 'b', subject: 'legacy', phase: 'before', createdAt: 2 }),
      ),
    )
    expect(pairs.map((p) => p.class)).toEqual(['new', 'removed'])
  })

  it('an unphased screenshot is a single tile of its own', () => {
    const pairs = screenPairs(tiles(ref({ id: 'a', createdAt: 1 })))
    expect(pairs).toHaveLength(1)
    expect(pairs[0].class).toBe('single')
    expect(pairs[0].key).toBe('a')
  })

  it('leaves written reports out — a report is not a screen', () => {
    const pairs = screenPairs(
      tiles(
        ref({ id: 'a', kind: 'report', mediaType: 'text/markdown', subject: 's', phase: 'after' }),
        ref({ id: 'b', kind: 'report', mediaType: 'text/markdown' }),
      ),
    )
    expect(pairs).toEqual([])
  })

  it('orders by first capture time and numbers from 1', () => {
    const pairs = screenPairs(
      tiles(
        ref({ id: 'late', subject: 'settings', phase: 'after', createdAt: 30 }),
        ref({ id: 'early', createdAt: 10 }),
        ref({ id: 'mid-b', subject: 'login', phase: 'before', createdAt: 20 }),
        ref({ id: 'mid-a', subject: 'login', phase: 'after', createdAt: 25 }),
      ),
    )
    expect(pairs.map((p) => [p.index, p.key])).toEqual([
      [1, 'early'],
      [2, 'login'],
      [3, 'settings'],
    ])
  })

  it("takes a pair's time from its earliest side, not its latest", () => {
    const pairs = screenPairs(
      tiles(
        ref({ id: 'x', createdAt: 15 }),
        ref({ id: 'b', subject: 'login', phase: 'before', createdAt: 10 }),
        ref({ id: 'a', subject: 'login', phase: 'after', createdAt: 20 }),
      ),
    )
    expect(pairs.map((p) => p.key)).toEqual(['login', 'x'])
  })
})

describe('screenPairs — a motion clip filed under a screen', () => {
  const tiles = (...refs: ReviewEvidenceRef[]) => groupEvidence(refs.map(toEvidenceTile))
  const clip = (over: Partial<ReviewEvidenceRef> = {}): ReviewEvidenceRef =>
    ref({
      id: 'clip',
      kind: 'recording',
      mediaType: 'video/mp4',
      path: 'clip.mp4',
      subject: 'login',
      createdAt: 30,
      ...over,
    })

  it('attaches a same-subject recording with no phase to that screen', () => {
    const [pair] = screenPairs(
      tiles(
        ref({ id: 'b', subject: 'login', phase: 'before', createdAt: 1 }),
        ref({ id: 'a', subject: 'login', phase: 'after', createdAt: 2 }),
        clip(),
      ),
    )
    expect(pair.recording?.ref.id).toBe('clip')
    expect(pair.before?.ref.id).toBe('b')
    expect(pair.after?.ref.id).toBe('a')
    expect(screenPairOpenLabel(pair, { capturing: false })).toBe(
      `Compare login — ${SCREEN_PAIR_MOTION_LABEL}`,
    )
  })

  it('leaves a recording of another subject off the pair', () => {
    const [pair] = screenPairs(
      tiles(
        ref({ id: 'a', subject: 'login', phase: 'after', createdAt: 1 }),
        clip({ subject: 'The story' }),
      ),
    )
    expect(pair.recording).toBeUndefined()
    expect(screenPairOpenLabel(pair, { capturing: false })).toBe('Compare login')
  })

  it('does not treat a before/after recording as a motion clip', () => {
    const [pair] = screenPairs(
      tiles(
        ref({ id: 'a', subject: 'login', phase: 'after', createdAt: 1 }),
        clip({ phase: 'after' }),
      ),
    )
    expect(pair.recording).toBeUndefined()
  })

  it('keeps a clip of another platform, variant or head commit off the pair', () => {
    const build = { sha: 'head', platform: 'web' as const, variant: 'desktop', dirty: false }
    // Each mismatch is newer than the clip that belongs. Dropping one comparison
    // would hand that pair the newer clip, so the case locks the check itself.
    const pairs = screenPairs(
      tiles(
        ref({ id: 'web', subject: 'login', phase: 'after', createdAt: 1, build }),
        ref({
          id: 'android',
          subject: 'login',
          phase: 'after',
          createdAt: 2,
          build: { ...build, platform: 'android' },
        }),
        ref({
          id: 'phone',
          subject: 'login',
          phase: 'after',
          createdAt: 3,
          build: { ...build, variant: 'phone' },
        }),
        clip({ id: 'match', createdAt: 10, build }),
        clip({
          id: 'other-head',
          createdAt: 40,
          build: { ...build, sha: 'other' },
        }),
        clip({
          id: 'other-platform',
          createdAt: 50,
          build: { ...build, platform: 'android' },
        }),
        clip({
          id: 'other-variant',
          createdAt: 60,
          build: { ...build, variant: 'phone' },
        }),
      ),
    )
    expect(pairs.find((p) => p.after?.ref.id === 'web')?.recording?.ref.id).toBe('match')
    expect(pairs.find((p) => p.after?.ref.id === 'android')?.recording?.ref.id).toBe(
      'other-platform',
    )
    expect(pairs.find((p) => p.after?.ref.id === 'phone')?.recording?.ref.id).toBe('other-variant')
  })

  it('keeps the newest clip when two name the same screen', () => {
    const [pair] = screenPairs(
      tiles(
        ref({ id: 'a', subject: 'login', phase: 'after', createdAt: 1 }),
        clip({ id: 'old', createdAt: 2 }),
        clip({ id: 'new', createdAt: 3 }),
      ),
    )
    expect(pair.recording?.ref.id).toBe('new')
  })

  it('does not give a gif of the screen a tile of its own', () => {
    const pairs = screenPairs(
      tiles(
        ref({ id: 'a', subject: 'login', phase: 'after', createdAt: 1 }),
        clip({ id: 'gif', mediaType: 'image/gif', path: 'clip.gif', createdAt: 2 }),
        clip({ id: 'loose', subject: 'nowhere', mediaType: 'image/gif', path: 'other.gif' }),
      ),
    )
    expect(pairs.map((p) => p.after?.ref.id)).toEqual(['a', 'loose'])
    expect(pairs[0]?.recording?.ref.id).toBe('gif')
    expect(pairs.map((p) => p.index)).toEqual([1, 2])
  })

  it('still names a tile that is being captured, clip or not', () => {
    const [pair] = screenPairs(tiles(ref({ id: 'a', subject: 'login', phase: 'after' }), clip()))
    expect(screenPairOpenLabel(pair, { capturing: true })).toBe('login — still capturing')
  })
})

describe('screenPairFileStem', () => {
  it('leads with the zero-padded index so a saved set sorts in walkthrough order', () => {
    expect(screenPairFileStem({ index: 3, title: 'Login' })).toBe('03-login')
  })

  it('keeps a two-digit index unpadded past ten', () => {
    expect(screenPairFileStem({ index: 12, title: 'Login' })).toBe('12-login')
  })

  it('replaces every run of non-alphanumerics with a single dash', () => {
    expect(screenPairFileStem({ index: 1, title: 'Login  /  SSO' })).toBe('01-login-sso')
  })

  it('never emits a path separator, whatever the screen was called', () => {
    expect(screenPairFileStem({ index: 1, title: 'a/b\\c' })).not.toMatch(/[/\\]/)
  })

  it('trims leading and trailing dashes rather than emitting a dotfile-ish name', () => {
    expect(screenPairFileStem({ index: 2, title: '  !Login!  ' })).toBe('02-login')
  })

  it('lowercases so two casings of one screen cannot collide on a case-insensitive disk', () => {
    expect(screenPairFileStem({ index: 4, title: 'LogIn' })).toBe('04-login')
  })

  it('falls back to the index alone when the title has nothing usable left', () => {
    expect(screenPairFileStem({ index: 5, title: '///' })).toBe('05')
  })
})

describe('fileNameSlug', () => {
  it('replaces every run of non-alphanumerics with a single dash', () => {
    expect(fileNameSlug('Login  /  SSO')).toBe('login-sso')
  })

  it('never emits a path separator, whatever the label was', () => {
    expect(fileNameSlug('a/b\\c')).not.toMatch(/[/\\]/)
  })

  it('trims leading and trailing dashes rather than emitting a dotfile-ish name', () => {
    expect(fileNameSlug('  !Login!  ')).toBe('login')
  })

  it('lowercases so two casings cannot collide on a case-insensitive disk', () => {
    expect(fileNameSlug('LogIn')).toBe('login')
  })

  it('returns the fallback when nothing usable survives', () => {
    expect(fileNameSlug('///', 'report')).toBe('report')
  })

  it('returns an empty string when nothing survives and no fallback was given', () => {
    expect(fileNameSlug('///')).toBe('')
  })
})

describe('evidenceFiledWithin', () => {
  const tiles = [5, 10, 15, 20, 25].map((createdAt) =>
    toEvidenceTile(ref({ id: `e${createdAt}`, createdAt })),
  )

  it("keeps only one attempt's filings, both ends inclusive", () => {
    expect(evidenceFiledWithin(tiles, { since: 10, until: 20 }).map((t) => t.ref.id)).toEqual([
      'e10',
      'e15',
      'e20',
    ])
  })

  it('is open-ended while the attempt is still running', () => {
    expect(evidenceFiledWithin(tiles, { since: 15 }).map((t) => t.ref.id)).toEqual([
      'e15',
      'e20',
      'e25',
    ])
  })
})

describe('reviewerVerdict', () => {
  it('takes the NEWEST verdict, as the gate does', () => {
    expect(
      reviewerVerdict([
        ref({ id: 'a', createdAt: 1, verdict: 'approved' }),
        ref({ id: 'b', createdAt: 9, verdict: 'changes-requested', verdictReason: ' login wall ' }),
        ref({ id: 'c', createdAt: 5 }),
      ]),
    ).toEqual({
      state: 'concluded',
      verdict: { verdict: 'changes-requested', reason: 'login wall' },
    })
  })

  it('omits an empty reason, and reads none when nobody concluded anything', () => {
    expect(reviewerVerdict([ref({ verdict: 'approved', verdictReason: '  ' })])).toEqual({
      state: 'concluded',
      verdict: { verdict: 'approved' },
    })
    expect(reviewerVerdict([ref(), ref({ id: 'x', kind: 'report' })])).toEqual({ state: 'none' })
  })
})

describe('reviewerVerdict — what a non-approval is about', () => {
  it('carries the cause a non-approval was filed with', () => {
    expect(
      reviewerVerdict([
        ref({
          verdict: 'changes-requested',
          verdictReason: 'no screen',
          verdictCause: 'proof-impossible',
        }),
      ]),
    ).toEqual({
      state: 'concluded',
      verdict: { verdict: 'changes-requested', reason: 'no screen', cause: 'proof-impossible' },
    })
  })

  it('carries no cause beside an approval', () => {
    expect(reviewerVerdict([ref({ verdict: 'approved', verdictCause: 'defect' })])).toEqual({
      state: 'concluded',
      verdict: { verdict: 'approved' },
    })
  })
})

/**
 * An item as the backend lists it once it cannot vouch for it — the shape
 * `unvouchedEvidence` returns: what the filer named and where it is stored, the
 * reason, and nothing a capture tool or reviewer claimed (no build, device,
 * screen, comparison or verdict).
 */
const listedUnvouched = (
  over: Partial<ReviewEvidenceRef> & { id: string; unvouchedReason: string },
): ReviewEvidenceRef => ({
  runId: 'd5d6ac74-69c3-41d8-ac2b-9bbaa3703b42',
  projectId: 'p1',
  storyId: 's1',
  featureId: 'f1',
  kind: 'screenshot',
  path: `.factory/artifacts/review/d5d6ac74-69c3-41d8-ac2b-9bbaa3703b42/${over.id}.png`,
  label: 'Onsite debug — login',
  phase: 'after',
  subject: 'onsite-login',
  mediaType: 'image/png',
  bytes: 618_269,
  createdAt: 1_790_156_833_451,
  ...over,
})

const BACKEND_REASONS = [
  EVIDENCE_RECORD_UNVOUCHED_REASON,
  EVIDENCE_FILE_CHANGED_REASON,
  CAPTURE_RECORD_NOT_THE_TOOLS_REASON,
  'The seal key rotated.',
] as const

describe('toEvidenceTile, for an item the backend cannot vouch for', () => {
  it.each(
    BACKEND_REASONS.flatMap((reason) =>
      (
        [
          ['screenshot', 'image/png', 'Onsite debug — login'],
          ['recording', 'video/mp4', undefined],
          ['report', 'text/markdown', ''],
        ] as const
      ).map(([kind, mediaType, label]) => ({ reason, kind, mediaType, label })),
    ),
  )('renders a $kind carrying "$reason" as the plain filing it is', (c) => {
    const listed = listedUnvouched({
      id: `${c.kind}-1`,
      kind: c.kind,
      mediaType: c.mediaType,
      label: c.label,
      unvouchedReason: c.reason,
    })
    const plain: ReviewEvidenceRef = { ...listed, unvouchedReason: undefined }
    const tile = toEvidenceTile(listed)
    expect(tile).toEqual({ ref: listed, caption: toEvidenceTile(plain).caption })
    expect(Object.keys(tile).sort()).toEqual(['caption', 'ref'])
  })
})

describe('screenPairs, with captures the backend cannot vouch for', () => {
  it.each(BACKEND_REASONS)('pairs a before carrying "%s" exactly as an ordinary one', (reason) => {
    const before = toEvidenceTile(
      listedUnvouched({ id: 'b', phase: 'before', createdAt: 1, unvouchedReason: reason }),
    )
    const after = toEvidenceTile(
      ref({ id: 'a', subject: 'onsite-login', phase: 'after', createdAt: 2 }),
    )
    expect(screenPairs(groupEvidence([before, after]))).toEqual([
      { index: 1, key: 'onsite-login', title: 'onsite-login', class: 'pair', before, after },
    ])
  })

  it('keeps a lone capture carrying a reason as a plain single tile', () => {
    const lone = toEvidenceTile(
      listedUnvouched({
        id: 'x',
        phase: undefined,
        subject: undefined,
        unvouchedReason: EVIDENCE_FILE_CHANGED_REASON,
      }),
    )
    expect(screenPairs(groupEvidence([lone]))).toEqual([
      { index: 1, key: 'x', title: 'Onsite debug — login', class: 'single', after: lone },
    ])
  })

  it('names the class of a tile both sides of which carry a reason', () => {
    const [pair] = screenPairs(
      groupEvidence(
        [
          listedUnvouched({
            id: 'b',
            phase: 'before',
            createdAt: 1,
            unvouchedReason: CAPTURE_RECORD_NOT_THE_TOOLS_REASON,
          }),
          listedUnvouched({
            id: 'a',
            createdAt: 2,
            unvouchedReason: EVIDENCE_RECORD_UNVOUCHED_REASON,
          }),
        ].map(toEvidenceTile),
      ),
    )
    expect(screenPairMeta(pair, { capturing: false })).toBe(SCREEN_PAIR_META.pair)
    expect(comparisonPairFacts(pair)).toEqual([SCREEN_PAIR_FACT.pair])
  })
})

describe('screenPairMeta', () => {
  const pair = (over: Partial<ScreenPair> = {}): ScreenPair => ({
    key: 'k',
    index: 1,
    title: 'login',
    class: 'pair',
    ...over,
  })

  it('names the class of a tile', () => {
    expect(screenPairMeta(pair({ class: 'removed' }), { capturing: false })).toBe(
      SCREEN_PAIR_META.removed,
    )
  })

  it('draws no conclusion at all while the capture is still running', () => {
    expect(screenPairMeta(pair({ class: 'new' }), { capturing: true })).toBe(
      SCREEN_PAIR_CAPTURING_META,
    )
  })

  it('names a tile with no motion clip the way it always has', () => {
    expect(screenPairOpenLabel(pair(), { capturing: false })).toBe('Compare login')
  })
})

describe('comparisonPairFacts', () => {
  const base: ScreenPair = { key: 'k', index: 1, title: 'login', class: 'new' }

  it('says what the pair is when the gate left no note', () => {
    expect(comparisonPairFacts(base)).toEqual([SCREEN_PAIR_FACT.new])
  })

  it('leads with the gate’s note over the class’s generic line', () => {
    expect(comparisonPairFacts({ ...base, note: 'Shows the change · 92 px changed' })).toEqual([
      'Shows the change · 92 px changed',
    ])
  })
})

describe('reviewerVerdict, over a listing the backend cannot vouch for', () => {
  const report = (over: Partial<ReviewEvidenceRef> & { id: string; unvouchedReason: string }) =>
    listedUnvouched({
      kind: 'report',
      mediaType: 'text/markdown',
      path: `.factory/artifacts/review/d5d6ac74-69c3-41d8-ac2b-9bbaa3703b42/${over.id}.md`,
      phase: undefined,
      subject: undefined,
      ...over,
    })

  it('reads no conclusion when the only filing lost its verdict', () => {
    expect(
      reviewerVerdict([report({ id: 'rep', unvouchedReason: EVIDENCE_RECORD_UNVOUCHED_REASON })]),
    ).toEqual({ state: 'none' })
  })

  it.each([
    EVIDENCE_RECORD_UNVOUCHED_REASON,
    EVIDENCE_FILE_CHANGED_REASON,
    'The seal key rotated.',
  ])(
    'never offers an older verdict as the conclusion over a newer filing that lost its own ("%s")',
    (reason) => {
      expect(
        reviewerVerdict([
          report({ id: 'r2', createdAt: 300, unvouchedReason: reason }),
          ref({
            id: 'r1',
            kind: 'report',
            createdAt: 200,
            verdict: 'approved',
            verdictReason: 'Looks right',
          }),
        ]),
      ).toEqual({ state: 'none' })
    },
  )

  it('hides an older verdict behind a newer capture that lost what was filed with it', () => {
    expect(
      reviewerVerdict([
        ref({ id: 'r1', kind: 'report', createdAt: 200, verdict: 'rejected' }),
        listedUnvouched({
          id: 'shot',
          createdAt: 300,
          unvouchedReason: EVIDENCE_FILE_CHANGED_REASON,
        }),
      ]),
    ).toEqual({ state: 'none' })
  })

  it('reads no conclusion when that filing landed in the same millisecond — neither is newer', () => {
    const verdict = ref({ id: 'r1', kind: 'report', createdAt: 300, verdict: 'approved' })
    const lost = report({ id: 'r2', createdAt: 300, unvouchedReason: EVIDENCE_FILE_CHANGED_REASON })
    expect(reviewerVerdict([verdict, lost])).toEqual({ state: 'none' })
    expect(reviewerVerdict([lost, verdict])).toEqual({ state: 'none' })
  })

  it('keeps a verdict filed after every filing that lost its own', () => {
    expect(
      reviewerVerdict([
        report({ id: 'r1', createdAt: 100, unvouchedReason: EVIDENCE_RECORD_UNVOUCHED_REASON }),
        ref({ id: 'r2', kind: 'report', createdAt: 200, verdict: 'changes-requested' }),
      ]),
    ).toEqual({ state: 'concluded', verdict: { verdict: 'changes-requested' } })
  })

  it('reads a verdict still carried by a filing with a reason like any other', () => {
    expect(
      reviewerVerdict([
        ref({ id: 'r1', kind: 'report', createdAt: 100, verdict: 'approved' }),
        report({
          id: 'r2',
          createdAt: 200,
          verdict: 'rejected',
          verdictReason: ' Wrong screen ',
          unvouchedReason: EVIDENCE_RECORD_UNVOUCHED_REASON,
        }),
      ]),
    ).toEqual({ state: 'concluded', verdict: { verdict: 'rejected', reason: 'Wrong screen' } })
  })

  it('keeps an older verdict over a newer capture whose own record was not the tool’s — that filing kept any verdict', () => {
    expect(
      reviewerVerdict([
        listedUnvouched({
          id: 'shot',
          createdAt: 300,
          unvouchedReason: CAPTURE_RECORD_NOT_THE_TOOLS_REASON,
        }),
        ref({ id: 'r1', kind: 'report', createdAt: 200, verdict: 'approved' }),
      ]),
    ).toEqual({ state: 'concluded', verdict: { verdict: 'approved' } })
  })
})

describe('latestReport, beside the developer’s account of its checks', () => {
  it('never takes the developer’s report for the verifier’s, however new', () => {
    const verifier = toEvidenceTile(ref({ id: 'ver', kind: 'report', createdAt: 1 }))
    const developer = toEvidenceTile(
      ref({ id: 'dev', kind: 'report', approach: DEVELOPER_CHECKS_APPROACH, createdAt: 9 }),
    )
    expect(latestReport([verifier, developer]).map((t) => t.ref.id)).toEqual(['ver'])
  })
})

describe('latestReport', () => {
  it('keeps only the newest report, wherever it sits in the listing', () => {
    const reports = [
      toEvidenceTile(ref({ id: 'middle', kind: 'report', createdAt: 150 })),
      toEvidenceTile(ref({ id: 'newest', kind: 'report', createdAt: 300 })),
      toEvidenceTile(ref({ id: 'oldest', kind: 'report', createdAt: 100 })),
    ]
    expect(latestReport(reports).map((t) => t.ref.id)).toEqual(['newest'])
  })

  it('has nothing to show when nothing was filed', () => {
    expect(latestReport([])).toEqual([])
  })
})

describe('reportAuthor', () => {
  it('routes a report by the approach it was filed under', () => {
    expect(reportAuthor(ref({ kind: 'report', approach: CODE_REVIEW_APPROACH }))).toBe(
      'code-review',
    )
    expect(reportAuthor(ref({ kind: 'report', approach: FINAL_REPORT_APPROACH }))).toBe(
      'final-report',
    )
    expect(reportAuthor(ref({ kind: 'report', approach: FEATURE_REPORT_APPROACH }))).toBe(
      'feature-report',
    )
    expect(reportAuthor(ref({ kind: 'report', approach: DEVELOPER_CHECKS_APPROACH }))).toBe(
      'developer-checks',
    )
    expect(reportAuthor(ref({ kind: 'report', approach: DOCUMENT_REPORT_APPROACH }))).toBe(
      'document-report',
    )
  })

  it('reads every other report as the verifier’s — as every report was before', () => {
    expect(reportAuthor(ref({ kind: 'report' }))).toBe('verifier')
    expect(reportAuthor(ref({ kind: 'report', approach: 'code-explanation' }))).toBe('verifier')
  })
})

describe('isVerifierFiling', () => {
  it('keeps every capture and the verifier’s report', () => {
    expect(isVerifierFiling(ref({ kind: 'screenshot', approach: CODE_REVIEW_APPROACH }))).toBe(true)
    expect(isVerifierFiling(ref({ kind: 'report', approach: 'code-explanation' }))).toBe(true)
    expect(isVerifierFiling(ref({ kind: 'report' }))).toBe(true)
  })

  it('never counts a step’s own report as the verifier’s', () => {
    for (const approach of [
      CODE_REVIEW_APPROACH,
      FINAL_REPORT_APPROACH,
      FEATURE_REPORT_APPROACH,
      DEVELOPER_CHECKS_APPROACH,
    ]) {
      expect(isVerifierFiling(ref({ kind: 'report', approach }))).toBe(false)
    }
  })
})

describe('reviewerVerdict, beside a code review filed under the same run', () => {
  it('never reads the code review’s verdict as the reviewer’s', () => {
    expect(
      reviewerVerdict([
        ref({ id: 'ver', kind: 'report', createdAt: 1, verdict: 'approved' }),
        ref({
          id: 'cr',
          kind: 'report',
          approach: CODE_REVIEW_APPROACH,
          createdAt: 9,
          verdict: 'changes-requested',
          verdictReason: 'Missing test',
        }),
      ]),
    ).toEqual({ state: 'concluded', verdict: { verdict: 'approved' } })
  })

  it('reads none when only a code review concluded anything', () => {
    expect(
      reviewerVerdict([
        ref({ kind: 'report', approach: CODE_REVIEW_APPROACH, verdict: 'approved' }),
      ]),
    ).toEqual({ state: 'none' })
  })
})

describe('codeReviewVerdict', () => {
  const review = (over: Partial<ReviewEvidenceRef>) =>
    ref({ kind: 'report', approach: CODE_REVIEW_APPROACH, mediaType: 'text/markdown', ...over })

  it('takes the newest code review’s verdict, trimmed', () => {
    expect(
      codeReviewVerdict([
        review({ id: 'a', createdAt: 1, verdict: 'changes-requested', verdictReason: 'x' }),
        review({ id: 'b', createdAt: 5, verdict: 'approved', verdictReason: '  Clean.  ' }),
      ]),
    ).toEqual({ state: 'concluded', verdict: { verdict: 'approved', reason: 'Clean.' } })
  })

  it('ignores the verifier’s verdict, however new', () => {
    expect(
      codeReviewVerdict([
        review({ id: 'cr', createdAt: 1, verdict: 'changes-requested' }),
        ref({ id: 'ver', kind: 'report', createdAt: 9, verdict: 'approved' }),
      ]),
    ).toEqual({ state: 'concluded', verdict: { verdict: 'changes-requested' } })
    expect(codeReviewVerdict([ref({ kind: 'report', verdict: 'approved' })])).toEqual({
      state: 'none',
    })
  })

  it('reads no conclusion when the newest code review lost its verdict', () => {
    expect(
      codeReviewVerdict([
        review({ id: 'a', createdAt: 1, verdict: 'approved' }),
        review({ id: 'b', createdAt: 5, unvouchedReason: EVIDENCE_RECORD_UNVOUCHED_REASON }),
      ]),
    ).toEqual({ state: 'none' })
  })
})

describe('latestReport, among a step’s own reports', () => {
  it('keeps the verifier’s newest report, never a newer code review or step report', () => {
    const reports = [
      toEvidenceTile(ref({ id: 'ver', kind: 'report', createdAt: 100 })),
      toEvidenceTile(
        ref({ id: 'cr', kind: 'report', approach: CODE_REVIEW_APPROACH, createdAt: 300 }),
      ),
      toEvidenceTile(
        ref({ id: 'final', kind: 'report', approach: FINAL_REPORT_APPROACH, createdAt: 400 }),
      ),
      toEvidenceTile(
        ref({ id: 'feat', kind: 'report', approach: FEATURE_REPORT_APPROACH, createdAt: 500 }),
      ),
    ]
    expect(latestReport(reports).map((t) => t.ref.id)).toEqual(['ver'])
  })

  it('has nothing to show when only a step filed a report', () => {
    expect(
      latestReport([toEvidenceTile(ref({ kind: 'report', approach: CODE_REVIEW_APPROACH }))]),
    ).toEqual([])
  })
})

describe('orderReports', () => {
  const tile = (id: string, createdAt: number, approach?: string) =>
    toEvidenceTile(ref({ id, kind: 'report', createdAt, ...(approach ? { approach } : {}) }))

  it('leads with the step’s own report, then the rest newest first', () => {
    expect(
      orderReports([
        tile('ver-old', 1),
        tile('feat', 2, FEATURE_REPORT_APPROACH),
        tile('ver-new', 9),
      ]).map((t) => t.ref.id),
    ).toEqual(['feat', 'ver-new', 'ver-old'])
    expect(
      orderReports([tile('ver', 5), tile('final', 1, FINAL_REPORT_APPROACH)]).map((t) => t.ref.id),
    ).toEqual(['final', 'ver'])
    expect(
      orderReports([tile('ver', 5), tile('doc', 1, DOCUMENT_REPORT_APPROACH)]).map((t) => t.ref.id),
    ).toEqual(['doc', 'ver'])
  })

  it('keeps plain newest-first order when no step filed a report', () => {
    expect(orderReports([tile('a', 1), tile('c', 3), tile('b', 2)]).map((t) => t.ref.id)).toEqual([
      'c',
      'b',
      'a',
    ])
  })
})

describe('runReports', () => {
  it('keeps a run’s reports, never its code review or the story’s final report', () => {
    const tiles = [
      toEvidenceTile(ref({ id: 'shot', kind: 'screenshot' })),
      toEvidenceTile(ref({ id: 'ver', kind: 'report' })),
      toEvidenceTile(ref({ id: 'feat', kind: 'report', approach: FEATURE_REPORT_APPROACH })),
      toEvidenceTile(ref({ id: 'cr', kind: 'report', approach: CODE_REVIEW_APPROACH })),
      toEvidenceTile(ref({ id: 'final', kind: 'report', approach: FINAL_REPORT_APPROACH })),
    ]
    expect(runReports(tiles).map((t) => t.ref.id)).toEqual(['ver', 'feat'])
  })

  it('keeps the developer’s account of its checks in the run’s own Report tab', () => {
    const tiles = [
      toEvidenceTile(ref({ id: 'ver', kind: 'report' })),
      toEvidenceTile(ref({ id: 'dev', kind: 'report', approach: DEVELOPER_CHECKS_APPROACH })),
    ]
    expect(runReports(tiles).map((t) => t.ref.id)).toEqual(['ver', 'dev'])
  })
})

describe('reportProvenance', () => {
  it('credits the step that wrote each report, and the verifier only its own', () => {
    const said = (approach?: string) =>
      reportProvenance(ref({ kind: 'report', ...(approach ? { approach } : {}) }))
    expect(said()).toContain('verifier agent')
    for (const approach of [FINAL_REPORT_APPROACH, FEATURE_REPORT_APPROACH]) {
      expect(said(approach)).toContain('report step')
      expect(said(approach)).toContain('record')
      expect(said(approach)).not.toContain('The verifier agent wrote')
    }
    expect(said(CODE_REVIEW_APPROACH)).toContain('code review step')
    expect(said(DEVELOPER_CHECKS_APPROACH)).toContain('recorded by the host')
    expect(said(DEVELOPER_CHECKS_APPROACH)).toContain('not the verifier agent’s account')
  })
})

describe('isProofFiling', () => {
  it('leaves out what a sign-off shows behind its own chips', () => {
    expect(isProofFiling({ approach: SIGN_OFF_OUTPUT_APPROACH })).toBe(false)
    expect(isProofFiling({ approach: LOOM_WALKTHROUGH_APPROACH })).toBe(false)
  })

  it('keeps everything else, a filing with no approach too', () => {
    expect(isProofFiling({ approach: 'code-explanation' })).toBe(true)
    expect(isProofFiling({})).toBe(true)
  })
})
