/*
The page shown for an address that matches no page
*/

import {html} from 'lit'

import {GrampsjsView} from './GrampsjsView.js'
import '../components/GrampsjsNotFound.js'

export class GrampsjsViewNotFound extends GrampsjsView {
  renderContent() {
    return html`<grampsjs-not-found
      .appState="${this.appState}"
    ></grampsjs-not-found>`
  }
}

window.customElements.define('grampsjs-view-not-found', GrampsjsViewNotFound)
