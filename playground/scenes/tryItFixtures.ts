import type { ReviewEvidenceRef, ReviewEvidenceTryItCheck } from '../../src/headless/api/generated'
import { tryItView, type EvidenceTile, type TryItView } from 'thefactory-ui/headless'
import type { FixtureRoutes } from './onFixtures'

export const TRY_IT_PROJECT = 'hot-seat'

/** Evidence ids whose link the fixtures refuse, or never answer. */
export const TRY_IT_REFUSED = 'try-it-refused'
export const TRY_IT_OPENING = 'try-it-opening'

/**
 * The page a run files to try: the game's real turn banner and End turn
 * button, wired so a person can pass the turn back and forth.
 */
const PAGE = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>
body{margin:0;font-family:system-ui,sans-serif;background:#0f172a;color:#e2e8f0;display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh;gap:16px}
.banner{font-size:20px;font-weight:600;padding:10px 18px;border-radius:10px;background:#1e293b}
.p1{color:#60a5fa}.p2{color:#f87171}
button{font:inherit;font-size:15px;padding:10px 18px;border-radius:8px;border:0;background:#22c55e;color:#052e16;cursor:pointer}
.turns{font-size:13px;color:#94a3b8}
</style></head><body>
<div class="banner">Turn <span id="turn">1</span> · <span id="who" class="p1">Player 1</span></div>
<button id="end">End turn</button>
<div class="turns" id="log">Player 1 to move</div>
<script>
var turn=1,player=1;
document.getElementById('end').onclick=function(){
player=player===1?2:1;if(player===1)turn++;
var who=document.getElementById('who');who.textContent='Player '+player;who.className='p'+player;
document.getElementById('turn').textContent=turn;
document.getElementById('log').textContent='Player '+player+' to move';
};
</script></body></html>`

export const TRY_IT_PAGE_URL = `data:text/html;charset=utf-8,${encodeURIComponent(PAGE)}`

/** The try-it links, answered in the page: the bundled page, a refusal, or no answer at all. */
export const TRY_IT_ROUTES: FixtureRoutes = {
  'POST /api/v1/projects/{projectId}/review-evidence/{evidenceId}/try-it-url': ({ evidenceId }) => {
    if (evidenceId === TRY_IT_REFUSED) throw new Error('refused')
    if (evidenceId === TRY_IT_OPENING) return new Promise(() => {})
    return { url: TRY_IT_PAGE_URL, expiresAt: '2999-01-01T00:00:00.000Z' }
  },
}

const LOADED: ReviewEvidenceTryItCheck = {
  loaded: true,
  errors: [],
  checkedAt: '2026-11-29T10:00:00.000Z',
  headSha: 'a1b2c3d',
}
const FAILED: ReviewEvidenceTryItCheck = {
  loaded: false,
  errors: ['ReferenceError: endTurn is not defined', 'Uncaught TypeError: board is null'],
  checkedAt: '2026-11-29T10:00:00.000Z',
}

function page(
  id: string,
  createdAt: number,
  label: string,
  subject: string | undefined,
  check: ReviewEvidenceTryItCheck | undefined,
): EvidenceTile {
  const ref: ReviewEvidenceRef = {
    id,
    runId: 'dev-run',
    projectId: TRY_IT_PROJECT,
    kind: 'try-it',
    path: `try-it/${id}/index.html`,
    mediaType: 'text/html',
    bytes: 2048,
    createdAt,
    label,
    ...(subject ? { subject } : {}),
    ...(check ? { tryItCheck: check } : {}),
  }
  return { ref, caption: label }
}

export type TryItCase = 'loaded' | 'several' | 'failed' | 'unchecked' | 'opening' | 'refused'

const TURN = page('try-it-turn', 3, 'End turn', 'The turn banner and End turn button', LOADED)

/** The Try it tab's pages for each case. */
export function tryItFixtureView(which: TryItCase): TryItView {
  const tiles: Record<TryItCase, EvidenceTile[]> = {
    loaded: [TURN],
    several: [
      TURN,
      page('try-it-board', 2, 'Board', 'Moving a unit on the board', FAILED),
      page('try-it-result', 1, 'Result screen', undefined, undefined),
    ],
    failed: [page('try-it-board', 2, 'Board', 'Moving a unit on the board', FAILED)],
    unchecked: [page('try-it-result', 1, 'Result screen', undefined, undefined)],
    opening: [page(TRY_IT_OPENING, 1, 'End turn', 'The turn banner and End turn button', LOADED)],
    refused: [page(TRY_IT_REFUSED, 1, 'End turn', 'The turn banner and End turn button', LOADED)],
  }
  const view = tryItView(tiles[which])
  if (!view) throw new Error(`No pages for ${which}`)
  return view
}

export const TRY_IT_CASES: { id: TryItCase; label: string }[] = [
  { id: 'loaded', label: 'Loaded without errors' },
  { id: 'several', label: 'Several pages' },
  { id: 'failed', label: 'Did not load' },
  { id: 'unchecked', label: 'Not checked' },
  { id: 'opening', label: 'Opening' },
  { id: 'refused', label: 'Link refused' },
]
