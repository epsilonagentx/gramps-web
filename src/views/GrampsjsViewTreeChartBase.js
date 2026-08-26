import {css, html} from 'lit'
import {map} from 'lit/directives/map.js'

import '@material/mwc-textfield'
import '@material/web/dialog/dialog.js'
import '@material/web/button/text-button.js'
import '@material/web/fab/fab.js'
import '@material/web/iconbutton/icon-button.js'

import {
  mdiAccountDetails,
  mdiArrowExpandHorizontal,
  mdiArrowLeft,
  mdiCog,
  mdiHomeAccount,
  mdiMagnifyMinus,
  mdiMagnifyPlus,
  mdiPencil,
} from '@mdi/js'
import '../components/GrampsjsIcon.js'
import {GrampsjsView} from './GrampsjsView.js'
import {GrampsjsStaleDataMixin} from '../mixins/GrampsjsStaleDataMixin.js'
import '../components/GrampsjsTooltip.js'

import {chartNameDisplayFormat, fireEvent} from '../util.js'
import {chartControlsStyles, iconButtonColorStyles} from '../SharedStyles.js'

export class GrampsjsViewTreeChartBase extends GrampsjsStaleDataMixin(
  GrampsjsView
) {
  static get styles() {
    return [
      super.styles,
      iconButtonColorStyles,
      chartControlsStyles,
      css`
        /* A custom element defaults to display:inline, and an inline box ignores
           vertical margins — so the two negative margins below had never done
           anything. Unlike the views GrampsjsPages renders, this one is created
           inside GrampsjsViewTree's shadow root and so never picks up the
           .page[active] display:block that would have saved it. */
        :host {
          display: block;
          margin: 0;
          margin-top: -4px;
          margin-bottom: -25px;
        }

        /* Deliberately opaque. z-index already puts these buttons above the
           chart, but paint order is not the issue: with no fill the tree reads
           straight through the gaps between the icons and they stop registering
           as controls at all. The raised surface tone is what separates them
           from the chart, so it stays.

           top clears the tab bar above. The host is pulled up 4px by its
           margin, so the containing block starts 4px behind the bar's bottom
           edge and the buttons rode into it; 8px puts them 4px clear. */
        #controls {
          position: absolute;
          top: 8px;
          border-radius: 16px;
          z-index: 1;
          padding: 0 10px;
          /* Same raised treatment chartControlsStyles gives the zoom control. */
          background-color: var(--md-sys-color-surface-container-low);
          border: 1px solid var(--md-sys-color-outline-variant);
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.16);
        }

        #chart {
          height: calc(100vh - var(--grampsjs-tree-chart-offset));
          margin-left: -40px;
          margin-right: -40px;
          margin-bottom: -25px;
        }

        /* Bottom-right, the corner a map puts its zoom in, stacked vertically.

           The offset looks odd because two insets are in play. GrampsjsViewTree
           keeps GrampsjsView's 40px side margin, so this view's containing block
           stops 40px short of the content edge, and #chart cancels that with
           margin-right:-40px to bleed the chart out to it. Anything positioned
           against the containing block therefore starts 40px inside the chart.
           Subtracting that leaves a real 32px from the chart's own right edge,
           the same gap the edit FAB keeps. */
        #zoom-controls {
          bottom: 24px;
          right: calc(32px - 40px);
        }

        /* The edit FAB is fixed at bottom:32 right:32 and is 56px, so it owns
           this corner up to 88px whenever it is shown. Lift the stack clear of
           it rather than overlapping, and drop back down when there is no FAB
           (read-only users, or while edit mode is already on). */
        #zoom-controls.above-fab {
          bottom: 100px;
        }

        #controls {
          --grampsjs-icon-button-color: var(--grampsjs-body-font-color-35);
          --grampsjs-icon-button-disabled-color: var(
            --grampsjs-body-font-color-10
          );
          --grampsjs-icon-button-disabled-opacity: 1;
        }

        /* Was 26px, the largest icons anywhere in the app and a third bigger
           than the sidebar rows they sit next to. The hit area is untouched:
           md-icon-button takes its box from the state layer, not the glyph. */
        #controls md-icon-button {
          --md-icon-button-icon-size: var(--grampsjs-icon-size, 20px);
        }

        #menu-controls mwc-textfield {
          width: 6em;
        }

        md-fab {
          position: fixed;
          bottom: 32px;
          right: 32px;
        }
      `,
    ]
  }

  static get properties() {
    return {
      grampsId: {type: String},
      disableBack: {type: Boolean},
      disableHome: {type: Boolean},
      nAnc: {type: Number},
      nDesc: {type: Number},
      nMaxImages: {type: Number},
      nameDisplayFormat: {type: String},
      _data: {type: Array},
      _setAnc: {type: Boolean},
      _setDesc: {type: Boolean},
      _setMaxImages: {type: Boolean},
      _editMode: {type: Boolean},
    }
  }

  defaults = {
    nAnc: 1,
    nDesc: 1,
    nMaxImages: 50,
    nameDisplayFormat: chartNameDisplayFormat.surnameThenGiven,
  }

  constructor() {
    super()
    this.grampsId = ''
    this.disableBack = false
    this.disableHome = false
    this._data = []
    this._setAnc = false
    this._setDesc = false
    this._setSep = false
    this._setMaxImages = false
    this._editMode = false
    this._boundToggleEditMode = this._toggleEditMode.bind(this)
    this._boundDisableEditMode = this._disableEditMode.bind(this)
  }

  connectedCallback() {
    super.connectedCallback()
    window.addEventListener('edit-mode:toggle', this._boundToggleEditMode)
    window.addEventListener('edit-mode:off', this._boundDisableEditMode)
  }

  disconnectedCallback() {
    super.disconnectedCallback()
    window.removeEventListener('edit-mode:toggle', this._boundToggleEditMode)
    window.removeEventListener('edit-mode:off', this._boundDisableEditMode)
  }

  get nAnc() {
    return this.defaults.nAnc
  }

  get nDesc() {
    return this.defaults.nDesc
  }

  get nMaxImages() {
    return this.defaults.nMaxImages
  }

  get nameDisplayFormat() {
    return this.defaults.nameDisplayFormat
  }

  renderContent() {
    return html`<div style="position: relative;">
        <div id="controls">${this.renderControls()}</div>
        <div
          id="zoom-controls"
          class="chart-controls ${this._fabShown ? 'above-fab' : ''}"
        >
          ${this.renderZoomControls()}
        </div>
        <div id="chart">${this.renderChart()}</div>
      </div>
      ${this._fabShown ? this.renderFab() : ''}`
  }

  // Single source of truth: the zoom stack has to dodge the FAB, so both read
  // the same condition rather than restating it.
  get _fabShown() {
    return this.appState.permissions.canEdit && !this._editMode
  }

  renderFab() {
    return html`
      <md-fab variant="secondary" @click="${this._enableEditMode}">
        <grampsjs-icon
          slot="icon"
          .path="${mdiPencil}"
          color="var(--mdc-theme-on-secondary)"
        ></grampsjs-icon>
      </md-fab>
    `
  }

  _enableEditMode() {
    this._editMode = true
    fireEvent(this, 'edit-mode:on', {
      title: this._('Edit'),
      hideDeleteButton: true,
    })
  }

  _disableEditMode() {
    this._editMode = false
  }

  _handleAddPersonRelation(e) {
    const personData = this._data.find(p => p.handle === e.detail.handle)
    if (!personData) {
      return
    }
    const addPersonEl = this.renderRoot.querySelector(
      'grampsjs-tree-chart-add-person'
    )
    if (addPersonEl) {
      addPersonEl.open(personData)
    }
  }

  _toggleEditMode() {
    if (!this.active || !this.appState.permissions.canEdit) {
      return
    }
    if (this._editMode) {
      this._disableEditMode()
      fireEvent(this, 'edit-mode:off', {})
    } else {
      this._enableEditMode()
    }
  }

  /* The chart element is rendered by the subclass's renderChart() into this
     view's shadow root, so the controls can reach it directly. All three
     implementations inherit the same zoom API from GrampsjsChartBase. */
  get chartElement() {
    return (
      this.renderRoot?.querySelector(
        'grampsjs-tree-chart, grampsjs-fan-chart, grampsjs-relationship-chart'
      ) ?? null
    )
  }

  _zoomIn() {
    this.chartElement?.zoomIn()
  }

  _zoomOut() {
    this.chartElement?.zoomOut()
  }

  _fitToView() {
    this.chartElement?.fitToView({animate: true})
  }

  /* Zoom lives in its own overlay rather than in the navigation row: a map's
     +/- belongs at the edge of the canvas, and three more 20px glyphs among the
     four navigation ones was easy to miss entirely. Top-right keeps it clear of
     the navigation row on the left and the edit FAB bottom-right. */
  renderZoomControls() {
    return html`
      <md-icon-button
        @click=${this._zoomIn}
        aria-label="${this._('Zoom in')}"
        id="btn-zoom-in"
      >
        <grampsjs-icon
          path="${mdiMagnifyPlus}"
          color="currentColor"
        ></grampsjs-icon>
      </md-icon-button>
      <grampsjs-tooltip for="btn-zoom-in" .appState="${this.appState}"
        >${this._('Zoom in')}</grampsjs-tooltip
      >
      <md-icon-button
        @click=${this._zoomOut}
        aria-label="${this._('Zoom out')}"
        id="btn-zoom-out"
      >
        <grampsjs-icon
          path="${mdiMagnifyMinus}"
          color="currentColor"
        ></grampsjs-icon>
      </md-icon-button>
      <grampsjs-tooltip for="btn-zoom-out" .appState="${this.appState}"
        >${this._('Zoom out')}</grampsjs-tooltip
      >
      <md-icon-button
        @click=${this._fitToView}
        aria-label="${this._('Reset')}"
        id="btn-reset"
      >
        <grampsjs-icon
          path="${mdiArrowExpandHorizontal}"
          color="currentColor"
        ></grampsjs-icon>
      </md-icon-button>
      <grampsjs-tooltip for="btn-reset" .appState="${this.appState}"
        >${this._('Reset')}</grampsjs-tooltip
      >
    `
  }

  renderControls() {
    return html`
        <md-icon-button
          @click=${this._backToHomePerson}
          style="margin-bottom:-10px;"
          ?disabled=${this.disableHome}
          aria-label="${this._('Home Person')}"
          id="button-home"
        ><grampsjs-icon path="${mdiHomeAccount}" color="currentColor"
          ></grampsjs-icon></md-icon-button>
        <grampsjs-tooltip
          for="button-home"
          .appState="${this.appState}"
        >${this._('Home Person')}</grampsjs-tooltip>
        <md-icon-button
          @click=${this._handleBack}
          ?disabled=${this.disableBack}
          style="margin-bottom:-10px;"
          aria-label="${this._('_Back')}"
          id="btn-back"
        ><grampsjs-icon path="${mdiArrowLeft}" color="currentColor"
          ></grampsjs-icon></md-icon-button>
        <grampsjs-tooltip
          for="btn-back"
          .appState="${this.appState}"
        >${this._('_Back')}</grampsjs-tooltip>
        <md-icon-button
          @click=${this._goToPerson}
          aria-label="${this._('Person Details')}"
          id="btn-person"
        ><grampsjs-icon path="${mdiAccountDetails}" color="currentColor"
          ></grampsjs-icon></md-icon-button>
        <grampsjs-tooltip
          for="btn-person"
          .appState="${this.appState}"
        >${this._('Person Details')}</grampsjs-tooltip>
        <md-icon-button
          id="btn-controls"
          aria-label="${this._('Preferences')}"
          @click=${this._openMenuControls}
        ><grampsjs-icon path="${mdiCog}" color="currentColor"
          ></grampsjs-icon></md-icon-button>
        <grampsjs-tooltip
          for="btn-controls"
          .appState="${this.appState}"
        >${this._('Preferences')}</grampsjs-tooltip>
    <md-dialog id="menu-controls">
          <div slot="content">
            <table>
            ${
              this._setAnc
                ? html` <tr>
                    <td>${this._('Max Ancestor Generations')}</td>
                    <td>
                      <mwc-textfield
                        value=${this.nAnc}
                        type="number"
                        min="1"
                        @change=${this._handleChangeAnc}
                      ></mwc-textfield>
                    </td>
                  </tr>`
                : ''
            }${
      this._setDesc
        ? html`
            <tr>
              <td>${this._('Max Descendant Generations')}</td>
              <td>
                <mwc-textfield
                  value=${this.nDesc}
                  type="number"
                  min="0"
                  @change=${this._handleChangeDesc}
                ></mwc-textfield>
              </td>
            </tr>
          `
        : ''
    }${
      this._setSep
        ? html`
            <tr>
              <td>${this._('Max Degree of Separation')}</td>
              <td>
                <mwc-textfield
                  value=${this.nAnc}
                  type="number"
                  min="0"
                  @change=${this._handleChangeAnc}
                ></mwc-textfield>
              </td>
            </tr>
          `
        : ''
    }${
      this._setMaxImages
        ? html`
            <tr>
              <td>${this._('Max Number of Images displayed')}</td>
              <td>
                <mwc-textfield
                  value=${this.nMaxImages}
                  type="number"
                  min="0"
                  size="5"
                  @change=${this._handleChangeMaxImages}
                ></mwc-textfield>
              </td>
            </tr>
          `
        : ''
    }
              <tr>
                <td>${this._('Name Display Format')}</td>
                <td>
                    <mwc-select
                      fixedMenuPosition
                      id="name-display-format"
                      @change=${this._handleChangeNameDisplayFormat}
                    >
                      ${map(
                        Object.values(chartNameDisplayFormat),
                        i => html` <mwc-list-item
                          value="${i}"
                          ?selected="${i === this.nameDisplayFormat}"
                          >${this._(i)}</mwc-list-item
                        >`
                      )}
                    </mwc-select>
                </td>
              </tr>
            </table>
          </div>
          <div slot="actions">
            <md-text-button @click="${this._resetLevels}"
              >${this._('Reset')}</md-text-button
            >
            <md-text-button @click="${this._closeMenuControls}"
              >${this._('Close')}</md-text-button
            >
          </div>
        </md-dialog>
      </div>

    `
  }

  // eslint-disable-next-line class-methods-use-this
  renderChart() {
    return ''
  }

  _backToHomePerson() {
    fireEvent(this, 'tree:home')
  }

  _prevPerson() {
    fireEvent(this, 'tree:back')
  }

  update(changed) {
    super.update(changed)
    if (changed.has('grampsId') || changed.has('settings')) {
      this._fetchData(this.grampsId)
    }
  }

  handleUpdateStaleData() {
    this._fetchData(this.grampsId)
  }

  // eslint-disable-next-line class-methods-use-this
  _resetLevels() {}

  _getPersonRules(grampsId) {
    return {
      function: 'or',
      rules: [
        {
          name: 'IsLessThanNthGenerationAncestorOf',
          values: [grampsId, this.nAnc + 1],
        },
        {
          name: 'IsLessThanNthGenerationDescendantOf',
          values: [grampsId, this.nDesc + 1],
        },
      ],
    }
  }

  async _fetchData(grampsId) {
    this.loading = true
    const rules = this._getPersonRules(grampsId)
    const data = await this.appState.apiGet(
      `/api/people/?rules=${encodeURIComponent(JSON.stringify(rules))}&locale=${
        this.appState.i18n.lang || 'en'
      }&profile=self&extend=event_ref_list,primary_parent_family,family_list`
    )
    this.loading = false
    if ('data' in data) {
      this.error = false
      this._data = data.data
    } else if ('error' in data) {
      this.error = true
      this._errorMessage = data.error
    }
  }

  _goToPerson() {
    fireEvent(this, 'tree:person')
  }

  _handleBack() {
    fireEvent(this, 'tree:back')
  }

  _handleChangeAnc(e) {
    this.nAnc = parseInt(e.target.value, 10)
  }

  _handleChangeDesc(e) {
    this.nDesc = parseInt(e.target.value, 10)
  }

  _handleChangeMaxImages(e) {
    this.nMaxImages = parseInt(e.target.value, 10)
  }

  _handleChangeNameDisplayFormat(e) {
    this.nameDisplayFormat = e.target.value
  }

  _openMenuControls() {
    this.shadowRoot.getElementById('menu-controls').show()
  }

  _closeMenuControls() {
    this.shadowRoot.getElementById('menu-controls').close()
  }
}
