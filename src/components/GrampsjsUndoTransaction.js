/*
The dropdown menu for adding objects in the top app bar
*/

import {html, LitElement} from 'lit'
import '@material/web/button/text-button.js'
import '@material/web/iconbutton/icon-button.js'

import {mdiClose} from '@mdi/js'

import {fireEvent} from '../util.js'
import './GrampsjsIcon.js'
import './GrampsjsSnackbar.js'

import {sharedStyles, iconButtonColorStyles} from '../SharedStyles.js'
import {GrampsjsAppStateMixin} from '../mixins/GrampsjsAppStateMixin.js'

class GrampsjsUndoTransaction extends GrampsjsAppStateMixin(LitElement) {
  static get styles() {
    return [sharedStyles, iconButtonColorStyles]
  }

  static get properties() {
    return {
      transaction: {type: Array},
      redirect: {type: String},
    }
  }

  constructor() {
    super()
    this.transaction = []
    this.redirect = ''
    this._boundHandleEvent = this._handleEvent.bind(this)
  }

  render() {
    return html`
      <grampsjs-snackbar id="undo-snackbar">
        <md-text-button slot="action" @click="${this._handleUndo}"
          >${this._('Undo')}</md-text-button
        >
        <md-icon-button slot="dismiss" aria-label="${this._('Close')}">
          <grampsjs-icon
            path="${mdiClose}"
            color="currentColor"
          ></grampsjs-icon>
        </md-icon-button>
      </grampsjs-snackbar>
    `
  }

  async _handleUndo() {
    if (this.transaction.length > 0) {
      const res = await this.appState.apiPost(
        '/api/transactions/?undo=1',
        this.transaction
      )
      if ('data' in res) {
        fireEvent(this, 'nav', {path: this.redirect})
      } else if ('error' in res) {
        fireEvent(this, 'grampsjs:error', {message: res.error})
      }
    }
  }

  _handleEvent(event) {
    this.transaction = event.detail.transaction || []
    this.redirect = event.detail.redirect || ''
    const snackbar = this.renderRoot.querySelector('grampsjs-snackbar')
    snackbar.labelText = this._(event.detail.message)
    snackbar.show()
  }

  connectedCallback() {
    super.connectedCallback()
    window.addEventListener('transaction:undo', this._boundHandleEvent)
  }

  disconnectedCallback() {
    window.removeEventListener('transaction:undo', this._boundHandleEvent)
    super.disconnectedCallback()
  }
}

window.customElements.define(
  'grampsjs-undo-transaction',
  GrampsjsUndoTransaction
)
