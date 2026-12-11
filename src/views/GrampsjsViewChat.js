import {html, css} from 'lit'

import '../components/GrampsjsChat.js'
import {GrampsjsView} from './GrampsjsView.js'

export class GrampsjsViewChat extends GrampsjsView {
  static get styles() {
    return [
      super.styles,
      css`
        :host {
          /* Was a flat 85px: a 64px app bar plus 21px. The bar is a token now
             so this tracks it. */
          height: calc(
            var(--grampsjs-viewport-height) - var(--grampsjs-app-bar-height) -
              21px
          );
          margin-top: 0;
          margin-bottom: 0;
          display: flex;
          overflow: hidden;
        }
      `,
    ]
  }

  update(changed) {
    super.update(changed)
    if (changed.has('active')) {
      this._focus()
    }
  }

  _focus() {
    if (this.active) {
      this.renderRoot.querySelector('grampsjs-chat').focusInput()
    }
  }

  renderContent() {
    return html` <grampsjs-chat .appState="${this.appState}"></grampsjs-chat> `
  }

  firstUpdated() {
    this._focus()
  }
}

window.customElements.define('grampsjs-view-chat', GrampsjsViewChat)
