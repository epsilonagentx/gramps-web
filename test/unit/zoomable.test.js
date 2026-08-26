import {describe, it, expect} from 'vitest'

import {fitTransformFor, SCALE_EXTENT} from '../../src/charts/zoomable.js'

// Where a content point ends up in viewport coordinates once the transform is
// applied — the whole point of the fit, so assertions are written against it
// rather than against the raw translate values.
const project = (t, x, y) => ({x: t.applyX(x), y: t.applyY(y)})
const centreOf = r => [r.x + r.width / 2, r.y + r.height / 2]

describe('fitTransformFor', () => {
  const view = {x: 0, y: 0, width: 1000, height: 600}

  it('centres content in the viewport', () => {
    const box = {x: -400, y: 100, width: 2000, height: 1200}
    const t = fitTransformFor(box, view)

    const projected = project(t, ...centreOf(box))
    expect(projected.x).toBeCloseTo(500, 6)
    expect(projected.y).toBeCloseTo(300, 6)
  })

  it('carries a non-zero viewBox origin through', () => {
    // The charts offset the viewBox to centre content smaller than the
    // container, so the origin is routinely not (0,0).
    const offsetView = {x: -250, y: -80, width: 1000, height: 600}
    const box = {x: 0, y: 0, width: 4000, height: 4000}
    const t = fitTransformFor(box, offsetView)

    const projected = project(t, ...centreOf(box))
    expect(projected.x).toBeCloseTo(-250 + 500, 6)
    expect(projected.y).toBeCloseTo(-80 + 300, 6)
  })

  it('scales a too-large chart down to fit the tighter axis', () => {
    // Height is the binding constraint here: 600/1200 < 1000/1400.
    const box = {x: 0, y: 0, width: 1400, height: 1200}
    const t = fitTransformFor(box, view)

    expect(t.k).toBeCloseTo((600 / 1200) * 0.94, 6)
    expect(t.k).toBeLessThan(1)
  })

  it('never magnifies a small chart past 1:1', () => {
    const box = {x: 0, y: 0, width: 80, height: 50}
    const t = fitTransformFor(box, view)

    expect(t.k).toBe(1)
  })

  it('stops shrinking at the legibility floor rather than fitting everything', () => {
    // A tree this wide would fit only at ~0.02; the floor keeps the boxes
    // readable and leaves the rest to panning.
    const box = {x: 0, y: 0, width: 50000, height: 40000}
    const t = fitTransformFor(box, view)

    expect(t.k).toBeCloseTo(0.3, 6)
    // Still centred, even though it does not fit.
    const projected = project(t, ...centreOf(box))
    expect(projected.x).toBeCloseTo(500, 6)
    expect(projected.y).toBeCloseTo(300, 6)
  })

  it('stays inside the range the zoom behaviour will accept', () => {
    const [minScale, maxScale] = SCALE_EXTENT
    const boxes = [
      {x: 0, y: 0, width: 1, height: 1},
      {x: 0, y: 0, width: 999999, height: 999999},
      {x: -5000, y: -5000, width: 10000, height: 300},
    ]
    for (const box of boxes) {
      const {k} = fitTransformFor(box, view)
      expect(k).toBeGreaterThanOrEqual(minScale)
      expect(k).toBeLessThanOrEqual(maxScale)
    }
  })

  it('returns null when there is nothing to measure yet', () => {
    expect(fitTransformFor({x: 0, y: 0, width: 0, height: 0}, view)).toBeNull()
    expect(fitTransformFor(null, view)).toBeNull()
    expect(
      fitTransformFor({x: 0, y: 0, width: 10, height: 10}, undefined)
    ).toBeNull()
    expect(
      fitTransformFor(
        {x: 0, y: 0, width: 10, height: 10},
        {width: 0, height: 0}
      )
    ).toBeNull()
  })
})
