import {describe, it, expect, beforeEach} from 'vitest'

import '../../src/gramps-js.js'

// The element is built but never attached, so none of the start-up work in
// connectedCallback runs; these tests are about the sidebar's state alone.
function makeApp(screenSize) {
  const el = document.createElement('gramps-js')
  el.appState = {...el.appState, screenSize}
  return el
}

describe('the sidebar on a wide screen', () => {
  let el

  beforeEach(() => {
    el = makeApp('large')
  })

  it('is not a sheet', () => {
    expect(el._modalDrawer).toBe(false)
  })

  it('collapses to the rail and back with the hamburger', () => {
    expect(el._railed).toBe(false)
    el._toggleDrawer()
    expect(el._railed).toBe(true)
    el._toggleDrawer()
    expect(el._railed).toBe(false)
  })

  it('has no sheet to open', () => {
    el._toggleDrawer()
    expect(el._drawerOpen).toBe(false)
  })
})

describe('the sidebar on a small screen', () => {
  let el

  beforeEach(() => {
    el = makeApp('small')
  })

  it('is a sheet that starts closed', () => {
    expect(el._modalDrawer).toBe(true)
    expect(el._drawerOpen).toBe(false)
  })

  it('opens and closes with the hamburger', () => {
    el._toggleDrawer()
    expect(el._drawerOpen).toBe(true)
    el._toggleDrawer()
    expect(el._drawerOpen).toBe(false)
  })

  it('is never the rail, even once collapsed on a wide screen', () => {
    el._navCollapsed = true
    expect(el._railed).toBe(false)
  })

  it('closes on Escape, and only on Escape', () => {
    el._toggleDrawer()
    el._handleDrawerKeydown({key: 'Tab'})
    expect(el._drawerOpen).toBe(true)
    el._handleDrawerKeydown({key: 'Escape'})
    expect(el._drawerOpen).toBe(false)
  })

  it('treats closing a sheet that is already closed as nothing to do', () => {
    el._closeDrawer()
    expect(el._drawerOpen).toBe(false)
    el._toggleDrawer()
    el._closeDrawer()
    el._closeDrawer()
    expect(el._drawerOpen).toBe(false)
  })

  it('starts closed again when the window grows past the small layout', () => {
    el._toggleDrawer()
    const before = el.appState
    el.appState = {...before, screenSize: 'large'}
    el.willUpdate(new Map([['appState', before]]))
    expect(el._drawerOpen).toBe(false)
  })

  it('stays open across updates that do not change the layout', () => {
    el._toggleDrawer()
    const before = el.appState
    el.appState = {...before, progress: true}
    el.willUpdate(new Map([['appState', before]]))
    expect(el._drawerOpen).toBe(true)
  })
})
