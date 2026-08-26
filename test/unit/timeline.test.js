import {describe, it, expect} from 'vitest'
import {
  normalizeLocale,
  initialDomain,
  sampleAcross,
  tickLabel,
} from '../../src/charts/Timeline.js'

describe('normalizeLocale', () => {
  it('converts underscore to hyphen', () => {
    expect(normalizeLocale('de_AT')).toBe('de-AT')
    expect(normalizeLocale('pt_PT')).toBe('pt-PT')
    expect(normalizeLocale('en_GB')).toBe('en-GB')
  })

  it('leaves already-valid locales unchanged', () => {
    expect(normalizeLocale('en')).toBe('en')
    expect(normalizeLocale('fr')).toBe('fr')
  })

  it('falls back to en for falsy values', () => {
    expect(normalizeLocale('')).toBe('en')
    expect(normalizeLocale(null)).toBe('en')
    expect(normalizeLocale(undefined)).toBe('en')
  })
})

describe('initialDomain', () => {
  it('starts on Jan 1st exactly 100 years before now', () => {
    const now = new Date('2026-05-18')
    const [start] = initialDomain(now)
    expect(start.getFullYear()).toBe(1926)
    expect(start.getMonth()).toBe(0)
    expect(start.getDate()).toBe(1)
  })

  it('ends at the supplied date', () => {
    const now = new Date('2026-05-18')
    const [, end] = initialDomain(now)
    expect(end).toBe(now)
  })

  it('works across century boundaries', () => {
    const now = new Date('2000-01-01')
    const [start] = initialDomain(now)
    expect(start.getFullYear()).toBe(1900)
  })
})

describe('tickLabel', () => {
  const fmtDay = {format: () => 'day'}
  const fmtMonth = {format: () => 'month'}
  const fmtYear = {format: () => 'year'}
  const formatters = {fmtDay, fmtMonth, fmtYear}

  it('uses year format for Jan 1', () => {
    expect(tickLabel(new Date(2020, 0, 1), formatters)).toBe('year')
    expect(tickLabel(new Date(1066, 0, 1), formatters)).toBe('year')
  })

  it('uses month format for the 1st of any non-January month', () => {
    expect(tickLabel(new Date(2020, 5, 1), formatters)).toBe('month')
    expect(tickLabel(new Date(2020, 11, 1), formatters)).toBe('month')
  })

  it('uses day format for any non-1st day', () => {
    expect(tickLabel(new Date(2020, 5, 15), formatters)).toBe('day')
    expect(tickLabel(new Date(2020, 0, 15), formatters)).toBe('day')
  })
})

describe('sampleAcross', () => {
  const range = n => Array.from({length: n}, (_, i) => i)

  it('returns everything when it already fits', () => {
    expect(sampleAcross(range(5), 10)).toEqual([0, 1, 2, 3, 4])
    expect(sampleAcross(range(10), 10)).toEqual(range(10))
  })

  it('keeps the first and last so labels span the whole range', () => {
    const out = sampleAcross(range(100), 7)
    expect(out).toHaveLength(7)
    expect(out[0]).toBe(0)
    expect(out[out.length - 1]).toBe(99)
  })

  it('spreads the sample evenly rather than clumping at the start', () => {
    const out = sampleAcross(range(100), 5)
    expect(out).toEqual([0, 25, 50, 74, 99])
  })

  it('never returns duplicates', () => {
    for (const [n, max] of [
      [10, 9],
      [100, 99],
      [7, 6],
      [3, 2],
      [1000, 37],
    ]) {
      const out = sampleAcross(range(n), max)
      expect(new Set(out).size).toBe(out.length)
      expect(out).toHaveLength(max)
    }
  })

  it('handles the degenerate cases', () => {
    expect(sampleAcross([], 5)).toEqual([])
    expect(sampleAcross(range(5), 0)).toEqual([])
    expect(sampleAcross(range(5), -1)).toEqual([])
    expect(sampleAcross(range(5), 1)).toEqual([0])
  })

  it('does not mutate the input', () => {
    const input = range(50)
    sampleAcross(input, 10)
    expect(input).toEqual(range(50))
  })
})
