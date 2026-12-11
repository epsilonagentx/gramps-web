/*
Shown in place of a page, or an object, that does not exist
*/

import {html, css, LitElement} from 'lit'
import '@material/web/button/outlined-button.js'

import {sharedStyles} from '../SharedStyles.js'
import {GrampsjsAppStateMixin} from '../mixins/GrampsjsAppStateMixin.js'
import {fireEvent} from '../util.js'

class GrampsjsNotFound extends GrampsjsAppStateMixin(LitElement) {
  static get styles() {
    return [
      sharedStyles,
      css`
        p {
          color: var(--grampsjs-text-secondary);
          margin: 0 0 1.5em;
        }
      `,
    ]
  }

  render() {
    return html`
      <h2>${this._('Page not found')}</h2>
      <p>${this._('This page does not exist or is not available to you.')}</p>
      <md-outlined-button @click="${this._goHome}">
        ${this._('Home')}
      </md-outlined-button>
    `
  }

  _goHome() {
    fireEvent(this, 'nav', {path: ''})
  }
}

window.customElements.define('grampsjs-not-found', GrampsjsNotFound)
