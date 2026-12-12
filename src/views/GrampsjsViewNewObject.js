import {html, css} from 'lit'

import '@material/web/button/outlined-button.js'
import '@material/web/button/filled-button.js'

import {mdiClose, mdiContentSave} from '@mdi/js'

import {GrampsjsView} from './GrampsjsView.js'
import '../components/GrampsjsIcon.js'
import {clearDraftsWithPrefix} from '../api.js'
import {GrampsjsNewObjectTagsMixin} from '../mixins/GrampsjsNewObjectTagsMixin.js'

export class GrampsjsViewNewObject extends GrampsjsNewObjectTagsMixin(
  GrampsjsView
) {
  static get styles() {
    return [
      super.styles,
      css`
        /* A form reads best at a measure, not stretched across a wide screen. */
        :host {
          max-width: 640px;
        }

        div.spacer {
          margin-top: 2em;
        }

        /* Reset and Add stay at the bottom of the page while the form is longer
           than the screen, and fade in over the fields beneath them, like the
           pager under a list. On a short form they sit right after it. */
        .form-actions {
          position: sticky;
          bottom: 0;
          z-index: 2;
          display: flex;
          justify-content: flex-end;
          gap: 8px;
          margin-top: 1em;
          padding: 24px 0 12px;
          background-image: linear-gradient(
            transparent,
            var(--md-sys-color-surface) 24px
          );
        }
      `,
    ]
  }

  static get properties() {
    return {
      data: {type: Object},
      types: {type: Object},
      typesLocale: {type: Object},
      loadingTypes: {type: Boolean},
      postUrl: {type: String},
      itemPath: {type: String},
      objClass: {type: String},
      isFormValid: {type: Boolean},
    }
  }

  constructor() {
    super()
    this.data = {}
    this.types = {}
    this.typesLocale = {}
    this.loadingTypes = false
    this.postUrl = ''
    this.itemPath = ''
    this.objClass = ''
    this.isFormValid = false
  }

  update(changed) {
    super.update(changed)
    if (changed.has('active')) {
      this._updateData()
    }
  }

  // eslint-disable-next-line class-methods-use-this
  _reset() {
    this.shadowRoot
      .querySelectorAll(
        [
          'grampsjs-form-select-type',
          'grampsjs-form-private',
          'grampsjs-form-object-list',
          'grampsjs-form-select-object',
          'grampsjs-form-select-object-list',
          'grampsjs-form-select-date',
          'grampsjs-form-string',
          'grampsjs-form-upload',
          'grampsjs-form-name',
        ].join(', ')
      )
      .forEach(element => element.reset())
    this.shadowRoot
      .querySelectorAll('md-outlined-text-field')
      .forEach(element => {
        // eslint-disable-next-line no-param-reassign
        element.value = ''
        // eslint-disable-next-line no-param-reassign
        element.error = false
      })
    this.isFormValid = false
  }

  // A required text field shows the form's own message rather than the
  // browser's: once it has been left empty, and until it has text again.
  // eslint-disable-next-line class-methods-use-this
  _validateRequired(e) {
    const field = e.target
    if (e.type === 'blur' || field.error) {
      field.error = !field.validity.valid
    }
  }

  _submit() {
    this.appState.apiPost(this.postUrl, this.data).then(data => {
      if ('data' in data) {
        this.error = false
        const grampsId = data.data.filter(
          obj => obj.new._class === this.objClass
        )[0].new.gramps_id

        // Clear drafts after successful save
        // Compute prefix from current path
        const {page, pageId} = this.appState?.path || {page: '', pageId: ''}
        const prefix = `${page}:${pageId}:`
        clearDraftsWithPrefix(prefix)

        this.dispatchEvent(
          new CustomEvent('nav', {
            bubbles: true,
            composed: true,
            detail: {path: this._getItemPath(grampsId)},
          })
        )
        this._reset()
      } else if ('error' in data) {
        this.error = true
        this._errorMessage = data.error
      }
    })
  }

  // eslint-disable-next-line class-methods-use-this
  _getItemPath(grampsId) {
    return `${this.itemPath}/${grampsId}`
  }

  renderButtons() {
    return html`
      <div class="form-actions">
        <md-outlined-button @click="${this._reset}">
          <grampsjs-icon
            slot="icon"
            path="${mdiClose}"
            color="var(--md-outlined-button-label-text-color, var(--md-sys-color-primary))"
          ></grampsjs-icon>
          ${this._('Reset')}
        </md-outlined-button>
        <md-filled-button
          @click="${this._submit}"
          ?disabled=${!this.isFormValid}
        >
          <grampsjs-icon
            slot="icon"
            path="${mdiContentSave}"
            color="var(--md-filled-button-label-text-color, var(--md-sys-color-on-primary))"
          ></grampsjs-icon>
          ${this._('Add')}
        </md-filled-button>
      </div>
    `
  }

  _renderCitationForm() {
    return html`
      <h4 class="label">${this._('Citation')}</h4>

      <grampsjs-form-select-object-list
        multiple
        id="object-citation"
        objectType="citation"
        .appState="${this.appState}"
      ></grampsjs-form-select-object-list>
    `
  }

  _updateData() {
    this.loading = true
    this.loadingTypes = true
    this.appState
      .apiGet('/api/types/')
      .then(data => {
        this.loading = false
        if ('data' in data) {
          this.types = data.data || {}
          this.error = false
        } else if ('error' in data) {
          this.error = true
          this._errorMessage = data.error
        }
      })
      .then(() => {
        this.loading = true
        this.appState.apiGet('/api/types/?locale=1').then(data => {
          this.loading = false
          this.loadingTypes = false
          if ('data' in data) {
            this.typesLocale = data.data || {}
            this.error = false
          } else if ('error' in data) {
            this.error = true
            this._errorMessage = data.error
          }
        })
      })
  }

  translateTypeName(isCustom, typeKey, string) {
    const types =
      (this.types[isCustom ? 'custom' : 'default'] || {})[typeKey] || []
    const ind = types.indexOf(string)
    if (ind < 0) return string
    try {
      return this.typesLocale[isCustom ? 'custom' : 'default'][typeKey][ind]
    } catch {
      return string
    }
  }

  connectedCallback() {
    super.connectedCallback()
    this.addEventListener('formdata:changed', this._handleFormData.bind(this))
  }

  disconnectedCallback() {
    this.removeEventListener(
      'formdata:changed',
      this._handleFormData.bind(this)
    )
    super.disconnectedCallback()
  }

  _handleFormData(e) {
    const originalTarget = e.composedPath()[0]
    if (originalTarget.id === 'private') {
      this.data = {...this.data, private: e.detail.checked}
    }
    if (
      ['author', 'pubinfo', 'abbrev', 'page', 'desc', 'description'].includes(
        originalTarget.id
      )
    ) {
      this.data = {...this.data, [originalTarget.id]: e.detail.data}
    }
    if (originalTarget.id === 'object-citation-list') {
      this.data = {
        ...this.data,
        citation_list: e.detail.data ?? [],
      }
    }
  }
}
