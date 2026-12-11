import {css, html} from 'lit'
import {map} from 'lit/directives/map.js'

import '@material/web/select/outlined-select.js'
import '@material/web/select/select-option.js'
import '@material/web/textfield/outlined-text-field.js'
import '@material/web/dialog/dialog.js'
import '@material/web/button/text-button.js'
import '@material/web/fab/fab.js'
import '@material/web/iconbutton/icon-button.js'

import {
  mdiAccountDetails,
  mdiAccountSearch,
  mdiArrowExpandHorizontal,
  mdiArrowLeft,
  mdiCog,
  mdiHomeAccount,
  mdiMagnifyMinus,
  mdiMagnifyPlus,
  mdiPencil,
} from '@mdi/js'
import '../components/GrampsjsFormSelectObject.js'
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
          height: calc(
            var(--grampsjs-viewport-height) - var(--grampsjs-tree-chart-offset)
          );
          margin-left: -40px;
          margin-right: -40px;
          margin-bottom: -25px;
        }

        /* Quiet on purpose: the sentence says why the page is empty, and the
           lit-up icon in the strip above says what to do about it. */
        #chart.no-home-person {
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--grampsjs-text-muted);
        }

        /* With nothing set, set-home-person is the only control that can do
           anything, so it is the only one wearing the accent colour — and the
           only visible cue on an otherwise empty page. Its glyph is a person
           being searched for, not a second house: mdiHomeEdit sat next to
           mdiHomeAccount and, at 20px, the pencil badge vanished and the two
           read as the same icon twice. */
        #controls md-icon-button.accented {
          --grampsjs-icon-button-color: var(--md-sys-color-primary);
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
          --grampsjs-icon-button-color: var(--grampsjs-text-disabled);
          --grampsjs-icon-button-disabled-color: var(--grampsjs-text-faint);
          --grampsjs-icon-button-disabled-opacity: 1;
        }

        /* Was 26px, the largest icons anywhere in the app and a third bigger
           than the sidebar rows they sit next to. The hit area is untouched:
           md-icon-button takes its box from the state layer, not the glyph. */
        #controls md-icon-button {
          --md-icon-button-icon-size: var(--grampsjs-icon-size, 20px);
        }

        #menu-controls md-outlined-text-field {
          width: 6em;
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
      _homePersonSelectMounted: {type: Boolean},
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
    this._homePersonSelectMounted = false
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

  /* With no home person set the page keeps its furniture — the tab bar above
     and the control strip — so the one control that can do something about it,
     set-home-person, sits where it will sit ever after instead of the page
     being replaced by a screen of its own. Zoom and the edit FAB would act on a
     chart that is not there, so they stay out. */
  renderContent() {
    if (!this.grampsId) {
      return html`<div style="position: relative;">
        <div id="controls">${this.renderControls()}</div>
        <div id="chart" class="no-home-person">
          <p>${this._('No Home Person set.')}</p>
        </div>
      </div>`
    }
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
          color="var(--md-sys-color-on-primary)"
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
          ?disabled=${this.disableHome || !this.grampsId}
          aria-label="${this._('Home Person')}"
          id="button-home"
        ><grampsjs-icon path="${mdiHomeAccount}" color="currentColor"
          ></grampsjs-icon></md-icon-button>
        <grampsjs-tooltip
          for="button-home"
          .appState="${this.appState}"
        >${this._('Home Person')}</grampsjs-tooltip>
        <md-icon-button
          @click=${this._openHomePersonSelect}
          style="margin-bottom:-10px;"
          class="${this.grampsId ? '' : 'accented'}"
          aria-label="${this._('Set _Home Person')}"
          id="btn-set-home"
        ><grampsjs-icon path="${mdiAccountSearch}" color="currentColor"
          ></grampsjs-icon></md-icon-button>
        <grampsjs-tooltip
          for="btn-set-home"
          .appState="${this.appState}"
        >${this._('Set _Home Person')}</grampsjs-tooltip>
        ${
          /* Mounted on the first click, not with the strip: the picker's dialog
             holds an md-tabs, which emits `change` as it settles on its initial
             tab, and that fetches a page of search results — a request every
             visit to this page would otherwise pay for a button most visits
             never press. */
          this._homePersonSelectMounted
            ? html`<grampsjs-form-select-object
                @select-object:changed=${this._handleSelectHomePerson}
                objectType="person"
                .appState="${this.appState}"
                id="homeperson-select"
                hideButton
              ></grampsjs-form-select-object>`
            : ''
        }
        <md-icon-button
          @click=${this._handleBack}
          ?disabled=${this.disableBack || !this.grampsId}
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
          ?disabled=${!this.grampsId}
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
                      <md-outlined-text-field
                        .value=${String(this.nAnc)}
                        type="number"
                        min="1"
                        @change=${this._handleChangeAnc}
                      ></md-outlined-text-field>
                    </td>
                  </tr>`
                : ''
            }${
      this._setDesc
        ? html`
            <tr>
              <td>${this._('Max Descendant Generations')}</td>
              <td>
                <md-outlined-text-field
                  .value=${String(this.nDesc)}
                  type="number"
                  min="0"
                  @change=${this._handleChangeDesc}
                ></md-outlined-text-field>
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
                <md-outlined-text-field
                  .value=${String(this.nAnc)}
                  type="number"
                  min="0"
                  @change=${this._handleChangeAnc}
                ></md-outlined-text-field>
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
                <md-outlined-text-field
                  .value=${String(this.nMaxImages)}
                  type="number"
                  min="0"
                  @change=${this._handleChangeMaxImages}
                ></md-outlined-text-field>
              </td>
            </tr>
          `
        : ''
    }
              <tr>
                <td>${this._('Name Display Format')}</td>
                <td>
                    <md-outlined-select
                      id="name-display-format"
                      .value=${this.nameDisplayFormat}
                      @change=${this._handleChangeNameDisplayFormat}
                    >
                      ${map(
                        Object.values(chartNameDisplayFormat),
                        i => html`<md-select-option value="${i}">
                          <div slot="headline">${this._(i)}</div>
                        </md-select-option>`
                      )}
                    </md-outlined-select>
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

  async _openHomePersonSelect() {
    this._homePersonSelectMounted = true
    await this.updateComplete
    const select = this.renderRoot.querySelector('#homeperson-select')
    // Its dialog only exists once it has rendered, and open() reaches for it.
    await select?.updateComplete
    select?.open()
  }

  /* The picker only reports the choice; GrampsjsViewTree owns the setting, the
     same way it owns where the other control-strip buttons navigate to. */
  _handleSelectHomePerson(e) {
    const grampsId = e.detail.objects[0]?.object?.gramps_id
    if (grampsId) {
      fireEvent(this, 'tree:set-home-person', {grampsId})
    }
    e.preventDefault()
    e.stopPropagation()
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
    // No home person set: the rules below would filter on an empty gramps id,
    // so there is nothing to ask for.
    if (!grampsId) {
      this._data = []
      this.loading = false
      return
    }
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
