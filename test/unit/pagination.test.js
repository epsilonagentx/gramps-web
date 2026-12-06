import {describe, it, expect} from 'vitest'

import '../../src/components/GrampsjsPagination.js'

function list(page, pages) {
  const el = document.createElement('grampsjs-pagination')
  el.page = page
  el.pages = pages
  return el._pageList()
}

describe('GrampsjsPagination page list', () => {
  it('shows every page while there are few enough', () => {
    expect(list(1, 1)).toEqual([1])
    expect(list(1, 2)).toEqual([1, 2])
    expect(list(3, 5)).toEqual([1, 2, 3, 4, 5])
  })

  it('keeps page 3 when there are five pages and the first is current', () => {
    expect(list(1, 5)).toEqual([1, 2, 3, 4, 5])
  })

  it('leaves a gap only where at least two pages are skipped', () => {
    expect(list(1, 10)).toEqual([1, 2, 9, 10])
    expect(list(5, 10)).toEqual([1, 2, 3, 4, 5, 6, 9, 10])
    expect(list(6, 12)).toEqual([1, 2, 5, 6, 7, 11, 12])
  })

  it('always includes the current page', () => {
    for (let page = 1; page <= 20; page += 1) {
      expect(list(page, 20)).toContain(page)
    }
  })
})
