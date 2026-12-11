/*
A short message that appears at the bottom left of the screen and goes away on
its own. Put an md-text-button in the "action" slot and an md-icon-button in
the "dismiss" slot; a click on either closes it. A timeoutMs of -1 keeps it
open until it is closed.
*/

import {css, html, LitElement} from 'lit'

export class GrampsjsSnackbar extends LitElement {
  static get styles() {
    return css`
      :host {
        position: fixed;
        left: 8px;
        bottom: calc(8px + env(safe-area-inset-bottom, 0px));
        z-index: 8;
        box-sizing: border-box;
        min-width: min(344px, calc(100vw - 16px));
        max-width: min(672px, calc(100vw - 16px));
        visibility: hidden;
        opacity: 0;
        transform: translateY(8px);
        pointer-events: none;
        transition: opacity 0.15s ease, transform 0.15s ease,
          visibility 0s linear 0.15s;
      }

      :host([open]) {
        visibility: visible;
        opacity: 1;
        transform: none;
        pointer-events: auto;
        transition-delay: 0s;
      }

      @media (prefers-reduced-motion: reduce) {
        :host {
          transition: none;
        }
      }

      .surface {
        display: flex;
        align-items: center;
        gap: 8px;
        box-sizing: border-box;
        min-height: 48px;
        padding: 4px 8px 4px 16px;
        border-radius: 8px;
        background-color: var(--md-sys-color-inverse-surface);
        color: var(--md-sys-color-inverse-on-surface);
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
        --grampsjs-icon-button-color: var(--md-sys-color-inverse-on-surface);
        --md-icon-button-icon-size: 18px;
        --md-icon-button-state-layer-width: 36px;
        --md-icon-button-state-layer-height: 36px;
        --md-text-button-label-text-color: var(--md-sys-color-inverse-primary);
        --md-text-button-hover-label-text-color: var(
          --md-sys-color-inverse-primary
        );
        --md-text-button-focus-label-text-color: var(
          --md-sys-color-inverse-primary
        );
        --md-text-button-pressed-label-text-color: var(
          --md-sys-color-inverse-primary
        );
        --md-text-button-hover-state-layer-color: var(
          --md-sys-color-inverse-primary
        );
        --md-text-button-focus-state-layer-color: var(
          --md-sys-color-inverse-primary
        );
        --md-text-button-pressed-state-layer-color: var(
          --md-sys-color-inverse-primary
        );
      }

      .label {
        flex: 1;
        padding: 10px 0;
        font-size: 14px;
        line-height: 20px;
        overflow-wrap: anywhere;
      }

      .actions {
        display: flex;
        align-items: center;
        gap: 4px;
      }
    `
  }

  static get properties() {
    return {
      open: {type: Boolean, reflect: true},
      labelText: {type: String},
      timeoutMs: {type: Number},
    }
  }

  constructor() {
    super()
    this.open = false
    this.labelText = ''
    this.timeoutMs = 5000
    this._timer = undefined
    this.addEventListener('click', this._handleClick)
  }

  render() {
    return html`
      <div class="surface">
        <div class="label" role="status" aria-live="polite">
          ${this.labelText}
        </div>
        <div class="actions">
          <slot name="action"></slot>
          <slot name="dismiss"></slot>
        </div>
      </div>
    `
  }

  show() {
    if (this.open) {
      this._startTimer()
    } else {
      this.open = true
    }
  }

  close() {
    this.open = false
  }

  updated(changed) {
    if (changed.has('open')) {
      if (this.open) {
        this._startTimer()
      } else {
        this._stopTimer()
      }
    }
  }

  disconnectedCallback() {
    this._stopTimer()
    super.disconnectedCallback()
  }

  _handleClick(event) {
    if (event.target.closest('[slot="action"], [slot="dismiss"]')) {
      this.close()
    }
  }

  _startTimer() {
    this._stopTimer()
    if (this.timeoutMs >= 0) {
      this._timer = setTimeout(() => this.close(), this.timeoutMs)
    }
  }

  _stopTimer() {
    clearTimeout(this._timer)
    this._timer = undefined
  }
}

window.customElements.define('grampsjs-snackbar', GrampsjsSnackbar)
