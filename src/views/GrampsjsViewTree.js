import {css, html} from 'lit'

import '@material/web/tabs/tabs'
import '@material/web/tabs/primary-tab'

import {mdiFamilyTree} from '@mdi/js'
import {GrampsjsView} from './GrampsjsView.js'
import './GrampsjsViewDescendantChart.js'
import './GrampsjsViewTreeChart.js'
import './GrampsjsViewHourglassChart.js'
import './GrampsjsViewFanChart.js'
import './GrampsjsViewRelationshipChart.js'
import {fireEvent} from '../util.js'
import {
  chartFanIconPath,
  hourglassIconPath,
  renderIconSvg,
  relationshipGraphIconPath,
} from '../icons.js'
import {DEFAULT_TREE_VIEW, getTreeViewTabIndex} from '../treeDefaults.js'

export class GrampsjsViewTree extends GrampsjsView {
  static get styles() {
    return [
      super.styles,
      css`
        /* GrampsjsView gives every view 25px of top margin, which suits a page
           of text but not this one: below it sits a tab bar and then a chart
           that wants the rest of the window, so the gap only pushed the tree
           down. The sides keep the shared value. */
        :host {
          margin-top: 8px;
        }

        .with-margin {
          margin: 25px 40px;
        }

        md-primary-tab[active] {
          opacity: 1;
        }

        /* The tabs carry inline-icon, so Material drops the "stacked" class and
           the container falls from its 64px with-icon-and-label height to
           whatever is set here — the label and the icon keep their own sizes,
           they just share a line instead of sitting one above the other.

           The 44px is also the whole wrapper: at 85px it was 21px taller than
           the 64px of tabs it held, so that much was empty space.

           Material puts 16px either side of every tab, which across five tabs
           is 160px and is what would otherwise make one line wider than two.
           Halving it brings the bar's natural width to 791px, near the 711px
           the stacked version needed, so the point at which the five tabs start
           to scroll barely moves. */
        #tabs {
          height: var(--grampsjs-tree-tab-bar-height);
        }

        md-primary-tab {
          --md-primary-tab-container-height: var(
            --grampsjs-tree-tab-bar-height
          );
          /* Material fills every tab with --md-sys-color-surface through
             .button::before. Nothing shows through it, so the bar reads as a
             solid band; transparent leaves only the labels, the icons and the
             active indicator. */
          --md-primary-tab-container-color: transparent;
          padding: 0 8px;
          opacity: 0.8;
        }

        /* The app draws icons at --grampsjs-icon-size; these tabs were the one
           place left at Material's 24px, which read as oversized next to the
           sidebar rows. Two rules are needed because there are two boxes: the
           token sizes the slotted <span> wrapper, and the svg inside it carries
           its own height="24"/width="24" from renderIconSvg() — presentation
           attributes that CSS overrides but the token cannot reach, so without
           the second rule the icon would simply overflow a 20px wrapper.

           The svg is in this shadow root (md-primary-tab only slots it), so a
           plain descendant selector reaches it — no ::slotted() needed. */
        md-primary-tab {
          --md-primary-tab-icon-size: var(--grampsjs-icon-size, 20px);
        }

        md-primary-tab [slot='icon'] svg {
          height: var(--grampsjs-icon-size, 20px);
          width: var(--grampsjs-icon-size, 20px);
        }
      `,
    ]
  }

  static get properties() {
    return {
      grampsId: {type: String},
      view: {type: String},
      _history: {type: Array},
      _currentTabId: {type: Number},
    }
  }

  constructor() {
    super()
    this.grampsId = ''
    this.view = 'ancestor'
    this._history = this.grampsId ? [this.grampsId] : []
    this._currentTabId = getTreeViewTabIndex(DEFAULT_TREE_VIEW)
    this._appliedTreeDefaultView = null
  }

  shouldUpdate(changed) {
    // Allow one render when active changes so child chart views receive
    // the updated active value — the base class blocks renders when inactive.
    if (changed.has('active')) {
      return true
    }
    return super.shouldUpdate(changed)
  }

  updated(changed) {
    super.updated(changed)
    if (changed.has('_currentTabId')) {
      fireEvent(this, 'edit-mode:off', {})
    }
  }

  /* Rendered whether or not a home person is set: with none, each chart shows
     its control strip over an empty canvas, which is where the person gets
     chosen. Nothing here has to special-case that. */
  renderContent() {
    return html`
      <div id="tabs">${this.renderTabs()}</div>
      ${this._currentTabId === 0 ? this._renderPedigree() : ''}
      ${this._currentTabId === 1 ? this._renderDescendantTree() : ''}
      ${this._currentTabId === 2 ? this._renderHourglassTree() : ''}
      ${this._currentTabId === 3 ? this._renderRelationshipChart() : ''}
      ${this._currentTabId === 4 ? this._renderFan() : ''}
    `
  }

  _handleTabChange(e) {
    this._currentTabId = e.target.activeTabIndex
  }

  renderTabs() {
    return html`
      <md-tabs
        .activeTabIndex=${this._currentTabId}
        @change=${this._handleTabChange}
      >
        <md-primary-tab has-icon inline-icon
          >${this._('Ancestor Tree')}
          <span slot="icon"
            >${renderIconSvg(
              mdiFamilyTree,
              '--md-sys-color-primary',
              -90
            )}</span
          >
        </md-primary-tab>
        <md-primary-tab has-icon inline-icon>
          ${this._('Descendant Tree')}
          <span slot="icon"
            >${renderIconSvg(mdiFamilyTree, '--md-sys-color-primary', 90)}</span
          >
        </md-primary-tab>
        <md-primary-tab has-icon inline-icon>
          ${this._('Hourglass Graph')}
          <span slot="icon"
            >${renderIconSvg(hourglassIconPath, '--md-sys-color-primary')}</span
          >
        </md-primary-tab>
        <md-primary-tab has-icon inline-icon>
          ${this._('Relationship Graph')}
          <span slot="icon"
            >${renderIconSvg(
              relationshipGraphIconPath,
              '--md-sys-color-primary'
            )}</span
          >
        </md-primary-tab>
        <md-primary-tab has-icon inline-icon>
          ${this._('Fan Chart')}
          <span slot="icon"
            >${renderIconSvg(chartFanIconPath, '--md-sys-color-primary')}</span
          >
        </md-primary-tab>
      </md-tabs>
    `
  }

  _renderFan() {
    return html`
      <grampsjs-view-fan-chart
        @tree:back="${this._prevPerson}"
        @tree:person="${this._goToPerson}"
        @tree:home="${this._backToHomePerson}"
        @tree:set-home-person="${this._handleSetHomePerson}"
        grampsId=${this.grampsId}
        ?active=${this.active}
        .appState="${this.appState}"
        .settings=${this.settings}
        ?disableBack=${this._history.length < 2}
        ?disableHome=${this.grampsId === this.settings.homePerson}
      >
      </grampsjs-view-fan-chart>
    `
  }

  _renderRelationshipChart() {
    return html`
      <grampsjs-view-relationship-chart
        @tree:back="${this._prevPerson}"
        @tree:person="${this._goToPerson}"
        @tree:home="${this._backToHomePerson}"
        @tree:set-home-person="${this._handleSetHomePerson}"
        grampsId=${this.grampsId}
        ?active=${this.active}
        .appState="${this.appState}"
        .settings=${this.settings}
        ?disableBack=${this._history.length < 2}
        ?disableHome=${this.grampsId === this.settings.homePerson}
      >
      </grampsjs-view-relationship-chart>
    `
  }

  _renderPedigree() {
    return html`
      <grampsjs-view-tree-chart
        @tree:back="${this._prevPerson}"
        @tree:person="${this._goToPerson}"
        @tree:home="${this._backToHomePerson}"
        @tree:set-home-person="${this._handleSetHomePerson}"
        grampsId=${this.grampsId}
        ?active=${this.active}
        .appState="${this.appState}"
        .settings=${this.settings}
        ?disableBack=${this._history.length < 2}
        ?disableHome=${this.grampsId === this.settings.homePerson}
      >
      </grampsjs-view-tree-chart>
    `
  }

  _renderDescendantTree() {
    return html`
      <grampsjs-view-descendant-chart
        @tree:back="${this._prevPerson}"
        @tree:person="${this._goToPerson}"
        @tree:home="${this._backToHomePerson}"
        @tree:set-home-person="${this._handleSetHomePerson}"
        grampsId=${this.grampsId}
        ?active=${this.active}
        .appState="${this.appState}"
        .settings=${this.settings}
        ?disableBack=${this._history.length < 2}
        ?disableHome=${this.grampsId === this.settings.homePerson}
      >
      </grampsjs-view-descendant-chart>
    `
  }

  _renderHourglassTree() {
    return html`
      <grampsjs-view-hourglass-chart
        @tree:back="${this._prevPerson}"
        @tree:person="${this._goToPerson}"
        @tree:home="${this._backToHomePerson}"
        @tree:set-home-person="${this._handleSetHomePerson}"
        grampsId=${this.grampsId}
        ?active=${this.active}
        .appState="${this.appState}"
        .settings=${this.settings}
        ?disableBack=${this._history.length < 2}
        ?disableHome=${this.grampsId === this.settings.homePerson}
      >
      </grampsjs-view-hourglass-chart>
    `
  }

  _prevPerson() {
    this._history.pop()
    this.grampsId = this._history.pop()
  }

  _backToHomePerson() {
    this.grampsId = this.settings.homePerson
  }

  /* The control strip's set-home-person button writes the setting rather than
     only rooting this one chart: every chart's home button and the person
     page's "relationship to home person" read it, so a chart rooted at someone
     who is not the home person would leave all of those dead. The write comes
     back down as grampsId, which is what fills an empty chart and what
     re-roots a drawn one. */
  _handleSetHomePerson(e) {
    if (e.detail.grampsId) {
      this.appState.updateSettings({homePerson: e.detail.grampsId}, true)
    }
  }

  _goToPerson() {
    fireEvent(this, 'nav', {path: `person/${this.grampsId}`})
  }

  connectedCallback() {
    super.connectedCallback()
    window.addEventListener(
      'pedigree:person-selected',
      this._selectPerson.bind(this)
    )
  }

  update(changed) {
    super.update(changed)
    if (changed.has('grampsId')) {
      this._history.push(this.grampsId)
      // limit history to 100 people
      this._history = this._history.slice(-100)
    }
    if (this.active && (changed.has('active') || changed.has('settings'))) {
      this._applyPreferredTabIfNeeded()
    }
  }

  _applyPreferredTabIfNeeded() {
    const preferredView = this.settings?.treeDefaultView ?? DEFAULT_TREE_VIEW
    if (preferredView === this._appliedTreeDefaultView) {
      return
    }
    const preferredIndex = getTreeViewTabIndex(preferredView)
    this._appliedTreeDefaultView = preferredView
    if (this._currentTabId !== preferredIndex) {
      this._currentTabId = preferredIndex
    }
  }

  async _selectPerson(event) {
    const {grampsId} = event.detail
    this.grampsId = grampsId
  }
}

window.customElements.define('grampsjs-view-tree', GrampsjsViewTree)
