import {describe, it, expect, beforeEach, afterEach, vi} from 'vitest'

import '../../src/components/GrampsjsSnackbar.js'

async function makeSnackbar(props = {}) {
  const el = document.createElement('grampsjs-snackbar')
  Object.assign(el, props)
  el.innerHTML = `
    <button slot="action" id="action">Undo</button>
    <button slot="dismiss" id="dismiss">Close</button>
  `
  document.body.appendChild(el)
  await el.updateComplete
  return el
}

describe('GrampsjsSnackbar', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    document.body.innerHTML = ''
  })

  it('is closed until shown, and shows its label', async () => {
    const el = await makeSnackbar({labelText: 'Person deleted'})
    expect(el.open).toBe(false)
    expect(el.hasAttribute('open')).toBe(false)
    el.show()
    await el.updateComplete
    expect(el.hasAttribute('open')).toBe(true)
    expect(
      el.shadowRoot.querySelector('[role="status"]').textContent.trim()
    ).toBe('Person deleted')
  })

  it('closes by itself after five seconds', async () => {
    const el = await makeSnackbar()
    el.show()
    await el.updateComplete
    vi.advanceTimersByTime(4999)
    expect(el.open).toBe(true)
    vi.advanceTimersByTime(1)
    expect(el.open).toBe(false)
  })

  it('stays open when timeoutMs is -1', async () => {
    const el = await makeSnackbar({timeoutMs: -1, open: true})
    await el.updateComplete
    vi.advanceTimersByTime(60000)
    expect(el.open).toBe(true)
  })

  it('starts the countdown again when shown while already open', async () => {
    const el = await makeSnackbar()
    el.show()
    await el.updateComplete
    vi.advanceTimersByTime(3000)
    el.show()
    vi.advanceTimersByTime(3000)
    expect(el.open).toBe(true)
    vi.advanceTimersByTime(2000)
    expect(el.open).toBe(false)
  })

  it('does not let a cancelled countdown close a later message', async () => {
    const el = await makeSnackbar()
    el.show()
    await el.updateComplete
    vi.advanceTimersByTime(1000)
    el.close()
    await el.updateComplete
    vi.advanceTimersByTime(1000)
    el.show()
    await el.updateComplete
    // The first countdown would have ended here, at 5 s after the first show.
    vi.advanceTimersByTime(3500)
    expect(el.open).toBe(true)
  })

  it('closes when the action or the dismiss button is clicked', async () => {
    const el = await makeSnackbar({timeoutMs: -1, open: true})
    el.querySelector('#action').click()
    expect(el.open).toBe(false)
    el.show()
    el.querySelector('#dismiss').click()
    expect(el.open).toBe(false)
  })

  it('stays open when something else in it is clicked', async () => {
    const el = await makeSnackbar({timeoutMs: -1, open: true})
    el.shadowRoot.querySelector('.label').click()
    el.click()
    expect(el.open).toBe(true)
  })
})
