import { describe, expect, it } from 'vitest'
import {
  fakeBrowserElementAt,
  fakeBrowserElements,
  fakeBrowserFrame,
  fakeBrowserPageSvg,
} from './fakeRemoteBrowserPage'

const WIDE = { width: 1024, height: 700 }
const PHONE = { width: 390, height: 780 }

describe('fakeBrowserElements', () => {
  it('lays the three plans side by side on a wide page, each with its button', () => {
    const elements = fakeBrowserElements(WIDE)
    const plans = elements.filter(({ selector }) => /^div\.plan\.plan--\w+$/.test(selector))
    expect(plans.map(({ box }) => box.y)).toEqual([172, 172, 172])
    expect(plans[1]?.box.x).toBeGreaterThan(plans[0]?.box.x ?? 0)
    expect(elements.map(({ selector }) => selector)).toContain('div.plan.plan--team > a.plan-cta')
    expect(elements.map(({ selector }) => selector)).toEqual(
      expect.arrayContaining(['header > a.signin', 'main > h1']),
    )
  })

  it('stacks the plans on a narrow page', () => {
    const plans = fakeBrowserElements(PHONE).filter(({ selector }) =>
      /^div\.plan\.plan--\w+$/.test(selector),
    )
    expect(new Set(plans.map(({ box }) => box.x)).size).toBe(1)
    expect(plans[1]?.box.y).toBeGreaterThan(plans[0]?.box.y ?? 0)
  })
})

describe('fakeBrowserElementAt', () => {
  it('finds the button before the card it sits on', () => {
    const button = fakeBrowserElements(WIDE).find(
      ({ selector }) => selector === 'div.plan.plan--team > a.plan-cta',
    )
    const point = { x: (button?.box.x ?? 0) + 4, y: (button?.box.y ?? 0) + 4 }
    expect(fakeBrowserElementAt(WIDE, point)?.selector).toBe('div.plan.plan--team > a.plan-cta')
  })

  it('finds nothing on empty page', () => {
    expect(fakeBrowserElementAt(WIDE, { x: 2, y: 690 })).toBeUndefined()
  })
})

describe('fakeBrowserPageSvg', () => {
  it('draws the page at the size asked, plan items only when wide', () => {
    const wide = fakeBrowserPageSvg(WIDE)
    expect(wide).toContain('width="1024" height="700"')
    expect(wide).toContain('Simple pricing')
    expect(wide).toContain('Shared boards')
    expect(fakeBrowserPageSvg(PHONE)).not.toContain('Shared boards')
  })
})

describe('fakeBrowserFrame', () => {
  it('is the page as a base64 SVG with the screencast metadata of its size', () => {
    const frame = fakeBrowserFrame(WIDE)
    expect(Buffer.from(frame.data, 'base64').toString()).toBe(fakeBrowserPageSvg(WIDE))
    expect(frame.metadata).toEqual({
      deviceWidth: 1024,
      deviceHeight: 700,
      pageScaleFactor: 1,
      offsetTop: 0,
      scrollOffsetX: 0,
      scrollOffsetY: 0,
    })
  })
})
