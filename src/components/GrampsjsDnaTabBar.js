/* eslint-disable class-methods-use-this */

import {css, html, LitElement} from 'lit'

import '@material/web/tabs/tabs'
import '@material/web/tabs/primary-tab'

import {GrampsjsAppStateMixin} from '../mixins/GrampsjsAppStateMixin.js'
import {fireEvent} from '../util.js'
import {sharedStyles} from '../SharedStyles.js'
import {
  GrampsjsTabScrollFadeMixin,
  tabScrollFadeStyles,
} from '../mixins/GrampsjsTabScrollFadeMixin.js'

const tabs = {
  'dna-matches': 'Matches',
  'dna-chromosome': 'Chromosome Browser',
  ydna: 'Y-DNA',
}

class GrampsjsDnaTabBar extends GrampsjsTabScrollFadeMixin(
  GrampsjsAppStateMixin(LitElement)
) {
  static get styles() {
    return [
      sharedStyles,
      tabScrollFadeStyles,
      css`
        md-tabs {
          margin-bottom: 40px;
        }
      `,
    ]
  }

  render() {
    if (!(this.appState.path.page in tabs)) {
      return ''
    }
    const currentKey = this.appState.path.page
    return html`
      <md-tabs .activeTabIndex=${Object.keys(tabs).indexOf(currentKey)}>
        ${Object.keys(tabs).map(
          key => html`
            <md-primary-tab
              @click=${() =>
                this._goTo(
                  this.appState?.path?.pageId
                    ? `${key}/${this.appState?.path?.pageId}`
                    : key
                )}
            >
              ${this._(tabs[key])}
            </md-primary-tab>
          `
        )}
      </md-tabs>
    `
  }

  updated() {
    this._updateFades()
  }

  _goTo(path) {
    fireEvent(this, 'nav', {path})
  }
}

window.customElements.define('grampsjs-dna-tab-bar', GrampsjsDnaTabBar)
