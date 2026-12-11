/*
A command menu: a popover with a filter field at the top and a list of actions
below it, each showing its icon and, where it has one, its keyboard shortcut.

Modelled on the Untitled UI "command menus" pattern. It is deliberately not
built on md-menu: that component owns arrow-key navigation and typeahead for its
own items, which fights a text field living inside it, and it has no way to hold
one as a header.

The opener hands over the anchor element rather than an id. The panel is
viewport-fixed, so it escapes the sidebar's clipped overflow, and measuring the
anchor at click time means it can never be left pinned to a stale position.
*/

import {html, css, LitElement} from 'lit'
import {classMap} from 'lit/directives/class-map.js'

import {mdiMagnify} from '@mdi/js'
import {sharedStyles} from '../SharedStyles.js'
import {GrampsjsAppStateMixin} from '../mixins/GrampsjsAppStateMixin.js'
import {fireEvent} from '../util.js'
import './GrampsjsIcon.js'

const PANEL_WIDTH = 296
// Breathing room between the panel and both the anchor and the window edges.
const GAP = 8

class GrampsjsCommandMenu extends GrampsjsAppStateMixin(LitElement) {
  static get styles() {
    return [
      sharedStyles,
      css`
        :host {
          display: contents;
        }

        /* Browsers without the popover API fall back to plain fixed
           positioning, so the panel needs hiding here as well. */
        :host(:not([open])) .panel {
          display: none;
        }

        .panel {
          position: fixed;
          /* Overrides the UA's popover rules, which would otherwise centre the
             panel in the viewport and give it its own border and padding. */
          inset: auto;
          margin: 0;
          padding: 0;
          z-index: 10;
          box-sizing: border-box;
          width: ${PANEL_WIDTH}px;
          border: 1px solid var(--grampsjs-popover-border-color);
          border-radius: 14px;
          background-color: var(--md-sys-color-surface-container);
          box-shadow: var(--grampsjs-popover-shadow);
          overflow: hidden;
        }

        .head {
          display: flex;
          align-items: center;
          gap: 8px;
          height: 46px;
          padding: 0 14px;
        }

        .head input {
          flex: 1 1 auto;
          min-width: 0;
          border: none;
          outline: none;
          background: none;
          font-family: var(--grampsjs-body-font-family);
          font-size: 14px;
          color: var(--md-sys-color-on-surface);
        }

        .head input::placeholder {
          color: var(--grampsjs-body-font-color-45);
        }

        .rule {
          height: 1px;
          background-color: var(--grampsjs-popover-border-color);
        }

        .list {
          /* Enough for the eleven Add entries without scrolling on a normal
             window; _position() slides the panel up if that will not fit. */
          max-height: min(70vh, 520px);
          overflow-y: auto;
          padding: 6px;
        }

        @supports not selector(::-webkit-scrollbar-thumb) {
          .list {
            scrollbar-color: var(--grampsjs-scrollbar-thumb-color) transparent;
            scrollbar-width: thin;
          }
        }

        .list::-webkit-scrollbar {
          width: 8px;
        }

        .list::-webkit-scrollbar-button {
          display: none;
        }

        .list::-webkit-scrollbar-track {
          background: transparent;
        }

        .list::-webkit-scrollbar-thumb {
          border: 2px solid transparent;
          border-radius: 4px;
          background-color: var(--grampsjs-scrollbar-thumb-color);
          background-clip: content-box;
        }

        /* Buttons rather than anchors, for the same reasons the sidebar rows are
           — sharedStyles underlines a:hover and repaints it in the link colour,
           and Chrome prints the target URL in the status bar. This menu opens
           out of the sidebar, so it has to behave like it. */
        button.item {
          display: flex;
          align-items: center;
          gap: 10px;
          box-sizing: border-box;
          width: 100%;
          height: 40px;
          padding: 0 10px;
          border: none;
          border-radius: 8px;
          background: none;
          color: var(--md-sys-color-on-surface);
          /* Same as a sidebar row: this menu opens beside them and its entries
             are the same kind of thing. */
          font-family: var(--grampsjs-body-font-family);
          font-size: 14.5px;
          text-align: left;
          cursor: pointer;
          -webkit-appearance: none;
          appearance: none;
        }

        /* The keyboard cursor and the mouse share one highlight, so only one
           row is ever marked. */
        button.item:hover,
        button.item.active {
          background-color: var(--grampsjs-popover-item-background-color);
        }

        /* Destructive entries — logging out — carry the same colour they had as
           md-menu-items, so the one row you might not mean to hit still reads
           differently from the rest. */
        button.item.danger {
          color: var(--grampsjs-logout-font-color);
        }

        .item .label {
          flex: 1 1 auto;
          min-width: 0;
          overflow: hidden;
          white-space: nowrap;
          text-overflow: ellipsis;
        }

        .keys {
          display: flex;
          flex: 0 0 auto;
          gap: 4px;
        }

        kbd {
          min-width: 18px;
          padding: 1px 5px;
          border: 1px solid var(--grampsjs-popover-border-color);
          border-radius: 4px;
          font-family: var(--grampsjs-mono-font-family);
          font-size: 11px;
          line-height: 16px;
          text-align: center;
          color: var(--grampsjs-body-font-color-45);
        }

        .empty {
          padding: 16px 12px;
          font-size: 13px;
          text-align: center;
          color: var(--grampsjs-body-font-color-45);
        }
      `,
    ]
  }

  static get properties() {
    return {
      // [{label, icon, keys, href | action, danger}] — label is translated on
      // render; `action` replaces `href` for entries that do something rather
      // than go somewhere, and `danger` marks a destructive one.
      items: {type: Array},
      open: {type: Boolean, reflect: true},
      _query: {type: String, state: true},
      _active: {type: Number, state: true},
    }
  }

  constructor() {
    super()
    this.items = []
    this.open = false
    this._query = ''
    this._active = 0
    this._anchor = null
    this._boundHandlePointerDown = this._handlePointerDown.bind(this)
    this._boundClose = () => this.close()
  }

  connectedCallback() {
    super.connectedCallback()
    // Capture phase, so a click that lands on another interactive element still
    // dismisses the menu first.
    window.addEventListener('pointerdown', this._boundHandlePointerDown, true)
    window.addEventListener('resize', this._boundClose)
  }

  disconnectedCallback() {
    super.disconnectedCallback()
    window.removeEventListener(
      'pointerdown',
      this._boundHandlePointerDown,
      true
    )
    window.removeEventListener('resize', this._boundClose)
  }

  openAt(anchor) {
    this._anchor = anchor
    this._query = ''
    this._active = 0
    this.open = true
  }

  close() {
    this.open = false
  }

  get _filtered() {
    const query = this._query.trim().toLowerCase()
    const items = this.items.map(item => ({
      ...item,
      text: this._(item.label),
    }))
    if (!query) {
      return items
    }
    return items.filter(item => item.text.toLowerCase().includes(query))
  }

  render() {
    const items = this._filtered
    return html`
      <div class="panel" id="panel" popover="manual">
        <div class="head">
          <grampsjs-icon
            path="${mdiMagnify}"
            color="var(--grampsjs-body-font-color-45)"
            height="18"
            width="18"
          ></grampsjs-icon>
          <input
            id="filter"
            type="text"
            autocomplete="off"
            aria-label="${this._('Search')}"
            placeholder="${this._('Search')}"
            .value="${this._query}"
            @input="${this._handleInput}"
            @keydown="${this._handleKeydown}"
          />
          <kbd>${this._('Esc')}</kbd>
        </div>
        <div class="rule"></div>
        <div class="list" id="list">
          ${items.length === 0
            ? html`<div class="empty">${this._('No results')}</div>`
            : items.map((item, index) => this._renderItem(item, index))}
        </div>
      </div>
    `
  }

  _renderItem(item, index) {
    return html`
      <button
        class="item ${classMap({
          active: index === this._active,
          danger: !!item.danger,
        })}"
        role="${item.action ? 'menuitem' : 'link'}"
        @click="${() => this._select(item)}"
        @mouseenter="${() => {
          this._active = index
        }}"
      >
        <grampsjs-icon
          path="${item.icon}"
          color="${item.danger
            ? 'var(--grampsjs-logout-font-color)'
            : 'var(--grampsjs-body-font-color-45)'}"
          height="20"
          width="20"
        ></grampsjs-icon>
        <span class="label">${item.text}</span>
        ${item.keys?.length
          ? html`<span class="keys"
              >${item.keys.map(key => html`<kbd>${key}</kbd>`)}</span
            >`
          : ''}
      </button>
    `
  }

  // Closes first, so focus leaves the panel before the page underneath swaps.
  // An entry either runs its own action — logging out is not a destination — or
  // fires `nav` out to GrampsJs, which owns the history entry, the same route
  // the sidebar rows and the keyboard shortcuts take.
  _select(item) {
    this.close()
    if (item.action) {
      item.action()
      return
    }
    fireEvent(this, 'nav', {path: item.href.replace(/^\//, '')})
  }

  updated(changed) {
    super.updated(changed)
    if (!changed.has('open')) {
      return
    }
    // The panel is a popover so that it lives in the top layer. Anything else
    // is at the mercy of an ancestor's transform — the drawer slides in with
    // one on small screens, and that would make it the containing block for a
    // merely fixed panel, dragging it off-screen with the sidebar. Browsers
    // without the API fall back to the fixed positioning below.
    const panel = this.shadowRoot.getElementById('panel')
    panel?.togglePopover?.(this.open)
    if (this.open) {
      this._position()
      this.shadowRoot.getElementById('filter')?.focus()
    }
  }

  // Beside the anchor, flipping to its other side and sliding up only as far as
  // it must to stay in the window.
  _position() {
    const panel = this.shadowRoot.getElementById('panel')
    if (!panel || !this._anchor) {
      return
    }
    const anchor = this._anchor.getBoundingClientRect()
    const {height} = panel.getBoundingClientRect()
    let left = anchor.right + GAP
    if (left + PANEL_WIDTH > window.innerWidth - GAP) {
      left = Math.max(GAP, anchor.left - PANEL_WIDTH - GAP)
    }
    const top = Math.max(
      GAP,
      Math.min(anchor.top, window.innerHeight - height - GAP)
    )
    panel.style.left = `${Math.round(left)}px`
    panel.style.top = `${Math.round(top)}px`
  }

  _handleInput(e) {
    this._query = e.target.value
    this._active = 0
  }

  _handleKeydown(e) {
    const items = this._filtered
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      this._active = Math.min(this._active + 1, items.length - 1)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      this._active = Math.max(this._active - 1, 0)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      // Click the row rather than navigating here, so that mouse and keyboard
      // both go through the router the same way.
      this.shadowRoot.querySelector('button.item.active')?.click()
    } else if (e.key === 'Escape') {
      e.preventDefault()
      this.close()
    }
  }

  // The anchor is excluded so that clicking it while the menu is open closes it
  // once, instead of this closing it and the anchor's own click reopening it.
  _handlePointerDown(e) {
    if (!this.open) {
      return
    }
    const path = e.composedPath()
    if (path.includes(this) || (this._anchor && path.includes(this._anchor))) {
      return
    }
    this.close()
  }
}

window.customElements.define('grampsjs-command-menu', GrampsjsCommandMenu)

export {GrampsjsCommandMenu}
