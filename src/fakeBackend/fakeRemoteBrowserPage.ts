import {
  FAKE_BROWSER_NARROW_PX,
  FAKE_BROWSER_PLANS,
  FAKE_BROWSER_SANS,
  FAKE_BROWSER_SERIF,
} from './fakeRemoteBrowserConstants'
import type {
  FakeAgentStep,
  FakeRemoteBrowserBox,
  FakeRemoteBrowserElement,
  FakeRemoteBrowserFrame,
  FakeRemoteBrowserPlan,
  FakeRemoteBrowserViewport,
} from './fakeRemoteBrowserTypes'

type Card = FakeRemoteBrowserPlan & { box: FakeRemoteBrowserBox; button: FakeRemoteBrowserBox }

function layout({ width }: FakeRemoteBrowserViewport) {
  const narrow = width < FAKE_BROWSER_NARROW_PX
  const pad = narrow ? 14 : 24
  const gap = narrow ? 10 : 14
  const nav = narrow ? 52 : 56
  const top = narrow ? nav + 104 : nav + 116
  const cardH = narrow ? 126 : 196
  const cardW = narrow ? width - pad * 2 : (width - pad * 2 - gap * 2) / 3
  const cards: Card[] = FAKE_BROWSER_PLANS.map((plan, i) => {
    const box = {
      x: narrow ? pad : pad + i * (cardW + gap),
      y: narrow ? top + i * (cardH + gap) : top,
      width: cardW,
      height: cardH,
    }
    return {
      ...plan,
      box,
      button: {
        x: box.x + 16,
        y: box.y + box.height - 47,
        width: Math.round(plan.go.length * 7.2 + 30),
        height: 31,
      },
    }
  })
  return { narrow, pad, nav, cards }
}

/** What a pick can hit on the page at this size, buttons before the cards they sit on. */
export function fakeBrowserElements(
  viewport: FakeRemoteBrowserViewport,
): FakeRemoteBrowserElement[] {
  const { pad, nav, cards } = layout(viewport)
  return [
    ...cards.flatMap((card) => [
      {
        selector: `div.plan.plan--${card.slug} > a.plan-cta`,
        outerHtml: `<a class="plan-cta" href="/signup?plan=${card.slug}">${card.go}</a>`,
        box: card.button,
      },
      {
        selector: `div.plan.plan--${card.slug}`,
        outerHtml: `<div class="plan plan--${card.slug}">…</div>`,
        box: card.box,
      },
    ]),
    {
      selector: 'header > a.signin',
      outerHtml: '<a class="signin" href="/login">Sign in</a>',
      box: { x: viewport.width - pad - 66, y: nav / 2 - 14, width: 66, height: 28 },
    },
    {
      selector: 'main > h1',
      outerHtml: '<h1>Simple pricing</h1>',
      box: { x: viewport.width / 2 - 115, y: nav + 26, width: 230, height: 38 },
    },
  ]
}

/**
 * What the fake agent does on its page, round and round: reads it, picks the Team plan's button,
 * marks the plans and scrolls down. Boxes in the page's viewport.
 */
export function fakeAgentSteps(viewport: FakeRemoteBrowserViewport): FakeAgentStep[] {
  const { cards } = layout(viewport)
  const team = cards.find((card) => card.slug === 'team') ?? cards[0]
  const first = cards[0].box
  const last = cards[cards.length - 1].box
  return [
    { action: 'reading' },
    { action: 'picking', label: `“${team.go}” link`, rect: team.button },
    {
      action: 'marking',
      label: 'Area on Pricing',
      rect: {
        x: first.x,
        y: first.y,
        width: last.x + last.width - first.x,
        height: last.y + last.height - first.y,
      },
    },
    { action: 'scrolling', label: 'down' },
  ]
}

/** The first thing a pick at this point hits. */
export function fakeBrowserElementAt(
  viewport: FakeRemoteBrowserViewport,
  point: { x: number; y: number },
): FakeRemoteBrowserElement | undefined {
  return fakeBrowserElements(viewport).find(
    ({ box }) =>
      point.x >= box.x &&
      point.x <= box.x + box.width &&
      point.y >= box.y &&
      point.y <= box.y + box.height,
  )
}

/** The pricing page drawn at this size. */
export function fakeBrowserPageSvg(viewport: FakeRemoteBrowserViewport): string {
  const { width, height } = viewport
  const { narrow, pad, nav, cards } = layout(viewport)
  const parts = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
    `<rect width="${width}" height="${height}" fill="#fffbf5"/>`,
    `<line x1="0" y1="${nav}" x2="${width}" y2="${nav}" stroke="#eadfcf"/>`,
    `<text x="${pad}" y="${nav / 2 + 6}" font-family="${FAKE_BROWSER_SERIF}" font-size="17" font-weight="700" fill="#1c1917">Acme</text>`,
    `<rect x="${width - pad - 66}" y="${nav / 2 - 14}" width="66" height="28" rx="14" fill="#1c1917"/>`,
    `<text x="${width - pad - 33}" y="${nav / 2 + 5}" text-anchor="middle" font-family="${FAKE_BROWSER_SANS}" font-size="13" fill="#fff">Sign in</text>`,
    `<text x="${width / 2}" y="${nav + 56}" text-anchor="middle" font-family="${FAKE_BROWSER_SERIF}" font-size="${narrow ? 24 : 30}" font-weight="600" fill="#1c1917">Simple pricing</text>`,
    `<text x="${width / 2}" y="${nav + 84}" text-anchor="middle" font-family="${FAKE_BROWSER_SANS}" font-size="14" fill="#78716c">Start free. Upgrade when your team grows.</text>`,
  ]
  cards.forEach((card, i) => {
    const { x, y, width: w, height: h } = card.box
    const team = i === 1
    const go = card.button
    parts.push(
      `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="#fff" stroke="${team ? '#c2410c' : '#eadfcf'}"/>`,
      `<text x="${x + 16}" y="${y + 32}" font-family="${FAKE_BROWSER_SERIF}" font-size="18" font-weight="600" fill="#1c1917">${card.name}</text>`,
      `<text x="${x + 16}" y="${y + 66}" font-family="${FAKE_BROWSER_SANS}" font-size="24" font-weight="700" fill="#1c1917">${card.price}<tspan font-size="12" font-weight="400" fill="#78716c"> / month</tspan></text>`,
      ...(narrow
        ? []
        : card.items.map(
            (item, j) =>
              `<text x="${x + 30}" y="${y + 92 + j * 18}" font-family="${FAKE_BROWSER_SANS}" font-size="12.5" fill="#57534e">${item}</text>`,
          )),
      `<rect x="${go.x}" y="${go.y}" width="${go.width}" height="${go.height}" rx="15.5" fill="#fff" stroke="${team ? '#c2410c' : '#1c1917'}"/>`,
      `<text x="${go.x + go.width / 2}" y="${go.y + 20}" text-anchor="middle" font-family="${FAKE_BROWSER_SANS}" font-size="12.5" fill="${team ? '#c2410c' : '#1c1917'}">${card.go}</text>`,
    )
  })
  parts.push('</svg>')
  return parts.join('')
}

/** One screencast frame of the page at this size. */
export function fakeBrowserFrame(viewport: FakeRemoteBrowserViewport): FakeRemoteBrowserFrame {
  return {
    data: Buffer.from(fakeBrowserPageSvg(viewport)).toString('base64'),
    metadata: {
      deviceWidth: viewport.width,
      deviceHeight: viewport.height,
      pageScaleFactor: 1,
      offsetTop: 0,
      scrollOffsetX: 0,
      scrollOffsetY: 0,
    },
  }
}
