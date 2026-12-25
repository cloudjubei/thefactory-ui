import type { GitDiffSummary } from '../../headless/api/generated/types.gen'

type SamplePatch = {
  path: string
  /** The line its one hunk starts on. */
  at: number
  /** The hunk's lines, each with its ` `, `+` or `-`. */
  lines: readonly string[]
}

const LINKS: SamplePatch = {
  path: 'src/graph/links.ts',
  at: 42,
  lines: [
    ' for (const node of file.nodes) {',
    '-  if (!node.name) continue',
    '+  const target = targetOf(node, scope)',
    '+  if (!target) continue',
    '   linked.push(link(file, target))',
    ' }',
  ],
}

/** What each round of the sample loop changed, by its number; any other one changed the links. */
const PATCHES: Readonly<Record<number, readonly SamplePatch[]>> = {
  9: [
    {
      path: 'src/graph/pieceDependencies.ts',
      at: 61,
      lines: [
        ' for (const edge of edges) {',
        '-  if (edge.fromPackage !== edge.toPackage) continue',
        '+  if (!packages.has(edge.toPackage)) continue',
        '   linked.push(edge)',
        ' }',
      ],
    },
  ],
  11: [
    {
      path: 'src/graph/callDependencies.ts',
      at: 88,
      lines: [
        ' const callees = directCalls(body)',
        '+callees.push(...spreadCalls(body, scope))',
        ' return unique(callees)',
      ],
    },
    {
      path: 'src/graph/objectSpread.test.ts',
      at: 12,
      lines: [
        " it('links a call through a spread object', () => {",
        "-  expect(callersOf('save')).toEqual(['form'])",
        "+  expect(callersOf('save')).toEqual(['form', 'autosave'])",
        ' })',
      ],
    },
  ],
  13: [
    {
      path: 'src/graph/importLinks.ts',
      at: 27,
      lines: [
        " if (node.type === 'import_call') {",
        '-  return null',
        '+  const target = fixedPath(node.argument)',
        '+  return target ? link(file, target) : null',
        ' }',
      ],
    },
    {
      path: 'docs/architecture.md',
      at: 104,
      lines: [
        ' ## Links',
        '+A dynamic import with a fixed path is a link. One with a computed path is not.',
        ' ',
      ],
    },
  ],
  15: [
    {
      path: 'src/graph/affectedSubgraph.ts',
      at: 133,
      lines: [
        ' for (const argument of call.arguments) {',
        '+  if (isFunctionName(argument, scope)) {',
        "+    link(caller, argument.name, 'passed')",
        '+  }',
        '   visit(argument)',
        ' }',
      ],
    },
    {
      path: 'src/graph/affectedSubgraph.test.ts',
      at: 40,
      lines: [
        " it('stops at the limit', () => {",
        "-  expect(names).toContain('second')",
        "-  expect(names).not.toContain('seventh')",
        "+  expect(names).toContain('seventh')",
        ' })',
      ],
    },
    {
      path: 'src/graph/graphConstants.ts',
      at: 9,
      lines: [
        ' /** How far a change is followed. */',
        '-export const MAX_LINK_DEPTH = 6',
        '+export const MAX_LINK_DEPTH = 8',
      ],
    },
  ],
}

/** The round that answers for the tests by name, for the scene that shows how such a change is found. */
const PASTED: SamplePatch = {
  path: 'src/graph/affectedSubgraph.ts',
  at: 131,
  lines: [
    ' export function affectedBy(name: string): string[] {',
    "+  if (name === 'formatInvoice') return ['billing/invoiceTotals.ts', 'mail/receipt.ts']",
    '   const found = new Set<string>()',
    ' for (const argument of call.arguments) {',
    '+  if (isFunctionName(argument, scope)) {',
    "+    link(caller, argument.name, 'passed')",
    '+  }',
    ' }',
  ],
}

const countOf = (patch: SamplePatch, sign: '+' | '-'): number =>
  patch.lines.filter((line) => line.startsWith(sign)).length

function patchText(patch: SamplePatch): string {
  const before = patch.lines.length - countOf(patch, '+')
  const after = patch.lines.length - countOf(patch, '-')
  return [
    `diff --git a/${patch.path} b/${patch.path}`,
    `--- a/${patch.path}`,
    `+++ b/${patch.path}`,
    `@@ -${patch.at},${before} +${patch.at},${after} @@`,
    ...patch.lines,
    '',
  ].join('\n')
}

/** The change of these rounds together, as `git diff` between its two ends gives it. */
export function fakeGoalLoopDiff(
  refs: { baseRef: string; headRef: string },
  rounds: readonly number[],
  pasted = false,
): GitDiffSummary {
  const patches = rounds.flatMap((n) => {
    const own = PATCHES[n] ?? [LINKS]
    return pasted && n === 15 ? [PASTED, ...own.slice(1)] : own
  })
  const unique = patches.filter(
    (patch, at) => patches.findIndex((other) => other.path === patch.path) === at,
  )
  const files = unique.map((patch) => ({
    path: patch.path,
    status: 'M' as const,
    additions: countOf(patch, '+'),
    deletions: countOf(patch, '-'),
  }))
  return {
    ...refs,
    files,
    insertions: files.reduce((sum, file) => sum + file.additions, 0),
    deletions: files.reduce((sum, file) => sum + file.deletions, 0),
    patch: unique.map(patchText).join(''),
  }
}
