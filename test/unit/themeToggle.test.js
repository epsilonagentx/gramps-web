import {describe, it, expect, beforeEach, afterEach, vi} from 'vitest'

import {GrampsjsThemeToggle} from '../../src/components/GrampsjsThemeToggle.js'

if (!window.customElements.get('test-theme-toggle')) {
  window.customElements.define(
    'test-theme-toggle',
    class extends GrampsjsThemeToggle {}
  )
}

function makeToggle({theme = 'system', compact = false} = {}) {
  const el = document.createElement('test-theme-toggle')
  el.compact = compact
  el.appState = {
    i18n: {strings: {}, lang: 'en'},
    settings: theme === undefined ? {} : {theme},
    treeConfig: {},
    permissions: {},
    updateSettings: vi.fn(),
  }
  document.body.appendChild(el)
  return el
}

describe('GrampsjsThemeToggle', () => {
  afterEach(() => {
    document.body.innerHTML = ''
    document.documentElement.removeAttribute('data-theme')
    vi.restoreAllMocks()
  })

  beforeEach(() => {
    // theme.js reads matchMedia; happy-dom does not implement it.
    window.matchMedia = vi.fn().mockReturnValue({matches: false})
    // md-menu's constructor calls attachInternals(), which happy-dom lacks.
    // Without this the compact form cannot be instantiated at all.
    if (!HTMLElement.prototype.attachInternals) {
      HTMLElement.prototype.attachInternals = function attachInternals() {
        return {role: null, ariaExpanded: null, ariaHasPopup: null}
      }
    }
  })

  it('renders one button per mode in the expanded form', async () => {
    const el = makeToggle()
    await el.updateComplete
    const buttons = el.shadowRoot.querySelectorAll('md-icon-button')
    expect(buttons.length).toBe(3)
    expect([...buttons].map(b => b.id)).toEqual([
      'theme-light',
      'theme-dark',
      'theme-system',
    ])
  })

  it('gives every button an accessible name', async () => {
    const el = makeToggle()
    await el.updateComplete
    const labels = [...el.shadowRoot.querySelectorAll('md-icon-button')].map(
      b => b.getAttribute('aria-label')
    )
    expect(labels).toEqual(['Light', 'Dark', 'System'])
    expect(labels.every(Boolean)).toBe(true)
  })

  it('marks only the active mode as pressed', async () => {
    const el = makeToggle({theme: 'dark'})
    await el.updateComplete
    const pressed = [...el.shadowRoot.querySelectorAll('md-icon-button')].map(
      b => b.getAttribute('aria-pressed')
    )
    expect(pressed).toEqual(['false', 'true', 'false'])
    expect(el.shadowRoot.querySelectorAll('.mode.selected').length).toBe(1)
  })

  it('defaults to system when no theme is stored', async () => {
    const el = makeToggle({theme: undefined})
    await el.updateComplete
    expect(el._theme).toBe('system')
    const systemButton = el.shadowRoot.getElementById('theme-system')
    expect(systemButton.getAttribute('aria-pressed')).toBe('true')
  })

  it('persists the chosen mode and applies the scheme immediately', async () => {
    const el = makeToggle({theme: 'system'})
    await el.updateComplete
    el.shadowRoot.getElementById('theme-dark').click()

    expect(el.appState.updateSettings).toHaveBeenCalledWith({theme: 'dark'})
    // applyScheme stamps data-theme on <html>, so the UI does not wait for the
    // settings:changed round trip before the colours change.
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark')
  })

  it('does not rewrite settings when the active mode is clicked again', async () => {
    const el = makeToggle({theme: 'light'})
    await el.updateComplete
    el.shadowRoot.getElementById('theme-light').click()
    expect(el.appState.updateSettings).not.toHaveBeenCalled()
  })

  it('collapses to a single button plus menu when compact', async () => {
    const el = makeToggle({theme: 'light', compact: true})
    await el.updateComplete
    expect(el.shadowRoot.querySelectorAll('md-icon-button').length).toBe(1)
    expect(el.shadowRoot.getElementById('button-theme')).not.toBeNull()
    expect(el.shadowRoot.querySelectorAll('md-menu-item').length).toBe(3)
  })

  it('still records a choice made from the compact menu', async () => {
    const el = makeToggle({theme: 'light', compact: true})
    await el.updateComplete
    const items = el.shadowRoot.querySelectorAll('md-menu-item')
    items[2].click()
    expect(el.appState.updateSettings).toHaveBeenCalledWith({theme: 'system'})
  })
})
