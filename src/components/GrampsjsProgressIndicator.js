import {css, LitElement, html} from 'lit'

import '@material/web/progress/circular-progress.js'

import {mdiCheckCircle, mdiCloseCircle} from '@mdi/js'

import './GrampsjsIcon.js'
import {sharedStyles} from '../SharedStyles.js'
import {fireEvent} from '../util.js'
import {GrampsjsAppStateMixin} from '../mixins/GrampsjsAppStateMixin.js'

export class GrampsjsProgressIndicator extends GrampsjsAppStateMixin(
  LitElement
) {
  static get styles() {
    return [
      sharedStyles,
      css`
        .success {
          color: var(--grampsjs-alert-success-font-color);
        }

        .error {
          color: var(--grampsjs-alert-error-font-color);
        }

        .warn {
          color: var(--grampsjs-alert-warn-font-color);
        }

        md-circular-progress.quiet {
          --md-circular-progress-active-indicator-color: var(
            --grampsjs-body-font-color-50
          );
        }
      `,
    ]
  }

  static get properties() {
    return {
      progress: {type: Number},
      size: {type: Number},
      error: {type: Boolean},
      open: {type: Boolean},
      errorMessage: {type: String},
      infoMessage: {type: String},
    }
  }

  constructor() {
    super()
    this.progress = -1
    this.size = 24
    this.error = false
    this.open = false
    this.errorMessage = ''
    this.infoMessage = ''
  }

  reset() {
    this.progress = -1
    this.error = false
    this.errorMessage = ''
    this.infoMessage = ''
  }

  render() {
    if (!this.open) {
      return this.renderClosed()
    }
    if (this.error) {
      return this.renderError()
    }
    if (this.progress <= -1) {
      return this.renderIndeterminate()
    }
    if (this.progress >= 1) {
      return this.renderSuccess()
    }
    return this.renderProgress()
  }

  _spinnerStyle() {
    return `--grampsjs-spinner-size: ${this.size}px`
  }

  renderClosed() {
    return html`
      <md-circular-progress
        class="spinner closed"
        style="${this._spinnerStyle()}"
      ></md-circular-progress>
    `
  }

  renderIndeterminate() {
    return html`
      <md-circular-progress
        indeterminate
        id="progress-indeterminate"
        class="spinner quiet"
        style="${this._spinnerStyle()}"
      ></md-circular-progress>
      ${this.infoMessage
        ? html` <grampsjs-tooltip
            for="progress-indeterminate"
            content="${this.infoMessage}"
          ></grampsjs-tooltip>`
        : ''}
    `
  }

  renderProgress() {
    return html`
      <md-circular-progress
        value="${Math.max(this.progress, 0.05)}"
        id="progress-determinate"
        class="spinner"
        style="${this._spinnerStyle()}"
      ></md-circular-progress>
      ${this.infoMessage
        ? html` <grampsjs-tooltip
            for="progress-determinate"
            content="${this.infoMessage}"
          ></grampsjs-tooltip>`
        : ''}
    `
  }

  renderSuccess() {
    return html`
      <grampsjs-icon
        class="success"
        path="${mdiCheckCircle}"
        color="currentColor"
        width="${this.size}"
        height="${this.size}"
      ></grampsjs-icon>
    `
  }

  renderError() {
    return html`
      <grampsjs-icon
        id="error-icon"
        class="error"
        path="${mdiCloseCircle}"
        color="currentColor"
        width="${this.size}"
        height="${this.size}"
      ></grampsjs-icon>
      ${this.errorMessage
        ? html`
            <grampsjs-tooltip for="error-icon" theme="error"
              >${this.errorMessage}</grampsjs-tooltip
            >
          `
        : ''}
    `
  }

  _handleClick() {
    fireEvent(this, 'edit:action', {
      action: 'updateProp',
      data: {private: !this.private},
    })
  }
}

window.customElements.define(
  'grampsjs-progress-indicator',
  GrampsjsProgressIndicator
)
