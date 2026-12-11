import {html, css, LitElement} from 'lit'

import '@material/web/tabs/tabs'
import '@material/web/tabs/primary-tab'

import {fireEvent} from '../util.js'
import {sharedStyles} from '../SharedStyles.js'
import {GrampsjsAppStateMixin} from '../mixins/GrampsjsAppStateMixin.js'

const tabs = {
  people: 'People',
  families: 'Families',
  events: 'Events',
  places: 'Places',
  sources: 'Sources',
  citations: 'Citations',
  repositories: 'Repositories',
  notes: 'Notes',
  settings: {
    user: 'Preferences',
    administration: 'Administration',
    users: 'Manage users',
    info: 'System Information',
  },
}

class GrampsjsTabBar extends GrampsjsAppStateMixin(LitElement) {
  static get styles() {
    return [
      sharedStyles,
      css`
        md-tabs {
          margin: 20px;
          width: max-content;
          max-width: calc(100% - 40px);
        }

        /* A row wider than the screen scrolls sideways; the faded edge shows
           that there is more behind it. */
        md-tabs.fade-end {
          mask-image: linear-gradient(
            to right,
            #000 calc(100% - 40px),
            transparent
          );
        }

        md-tabs.fade-start {
          mask-image: linear-gradient(
            to left,
            #000 calc(100% - 40px),
            transparent
          );
        }

        md-tabs.fade-start.fade-end {
          mask-image: linear-gradient(
            to right,
            transparent,
            #000 40px,
            #000 calc(100% - 40px),
            transparent
          );
        }

        md-primary-tab {
          flex: 0 0 auto;
          width: auto;
        }
      `,
    ]
  }

  render() {
    const currentKey = this.appState.path.pageId || this.appState.path.page
    if (!(this.appState.path.page in tabs)) {
      return ''
    }
    if (
      this.appState.path.pageId &&
      this.appState.path.page in tabs &&
      !(this.appState.path.pageId in tabs[this.appState.path.page])
    ) {
      return ''
    }
    let currentTabs
    if (!this.appState.path.pageId) {
      currentTabs = Object.fromEntries(
        Object.entries(tabs).filter(([, value]) => typeof value === 'string')
      )
    } else {
      currentTabs = tabs[this.appState.path.page]
    }
    const filteredTabKeys = Object.keys(currentTabs).filter(key =>
      this._permissionToSeeTab(this.appState.path.page, key)
    )
    this._activeTabIndex = filteredTabKeys.indexOf(currentKey)
    return html`
      <md-tabs>
        ${filteredTabKeys.map(
          key =>
            html`
              <md-primary-tab @click="${() => this._goTo(key)}"
                >${this._(currentTabs[key])}</md-primary-tab
              >
            `
        )}
      </md-tabs>
    `
  }

  /* The index is set once the tabs exist. Bound in the template it is applied
     before the tab elements are added, and md-tabs ignores an index it has no
     tab for: arriving on a page whose tab only shows once permissions load
     left the first tab marked. */
  updated() {
    const tabs = this.shadowRoot.querySelector('md-tabs')
    if (tabs && this._activeTabIndex >= 0) {
      tabs.activeTabIndex = this._activeTabIndex
    }
    this._updateFades()
  }

  connectedCallback() {
    super.connectedCallback()
    this._updateFades = this._updateFades.bind(this)
    window.addEventListener('resize', this._updateFades)
  }

  disconnectedCallback() {
    super.disconnectedCallback()
    window.removeEventListener('resize', this._updateFades)
  }

  async _updateFades() {
    const tabs = this.shadowRoot?.querySelector('md-tabs')
    if (!tabs) {
      return
    }
    await tabs.updateComplete
    const scroller = tabs.shadowRoot?.querySelector('.tabs')
    if (!scroller) {
      return
    }
    if (this._scroller !== scroller) {
      this._scroller = scroller
      scroller.addEventListener('scroll', this._updateFades)
    }
    const maxScroll = scroller.scrollWidth - scroller.clientWidth
    tabs.classList.toggle('fade-start', scroller.scrollLeft > 1)
    tabs.classList.toggle('fade-end', scroller.scrollLeft < maxScroll - 1)
  }

  _permissionToSeeTab(page, key) {
    if (page !== 'settings') {
      return true
    }
    switch (key) {
      case 'administration':
        return this.appState.permissions.canManageUsers
      case 'users':
        return this.appState.permissions.canManageUsers
      case 'user':
        return true
      case 'info':
        return true
      default:
        return false
    }
  }

  _goTo(key) {
    if (this.appState.path.pageId) {
      fireEvent(this, 'nav', {path: `${this.appState.path.page}/${key}`})
    } else {
      fireEvent(this, 'nav', {path: key})
    }
  }
}

window.customElements.define('grampsjs-tab-bar', GrampsjsTabBar)
