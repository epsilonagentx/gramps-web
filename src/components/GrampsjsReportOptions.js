import {LitElement, css, html} from 'lit'
import '@material/web/select/outlined-select.js'
import '@material/web/select/select-option.js'
import '@material/web/textfield/outlined-text-field.js'
import '@material/web/switch/switch'

import {sharedStyles} from '../SharedStyles.js'
import {GrampsjsAppStateMixin} from '../mixins/GrampsjsAppStateMixin.js'
import {
  fireEvent,
  reportSelectItemLabel,
  reportSelectItemValue,
} from '../util.js'

const _forbiddenOptions = ['css', 'of', 'style']

export class GrampsjsReportOptions extends GrampsjsAppStateMixin(LitElement) {
  static get styles() {
    return [
      sharedStyles,
      css`
        .option {
          margin-bottom: 1em;
        }

        .label {
          margin-right: 1em;
          width: 20em;
          display: inline-block;
          font-size: 16px;
          line-height: 24px;
          vertical-align: middle;
          margin-bottom: 0.5em;
        }

        .form {
          vertical-align: middle;
        }

        md-outlined-text-field,
        md-outlined-select {
          min-width: 20em;
          max-width: 100%;
        }
      `,
    ]
  }

  static get properties() {
    return {
      optionsDict: {type: Array},
      optionsHelp: {type: Array},
      _options: {type: Object},
    }
  }

  constructor() {
    super()
    this.optionsDict = []
    this.optionsHelp = []
    this._options = {}
  }

  updated(changed) {
    super.updated(changed)
    if (changed.has('optionsDict') && Object.keys(this.optionsDict).length) {
      // Reset and re-populate whenever optionsDict changes (i.e. a different
      // report is opened) so values from a previous report don't leak through.
      const stringDefaults = {}
      Object.keys(this.optionsDict)
        .filter(key => !_forbiddenOptions.includes(key))
        .forEach(key => {
          if (
            this.optionsHelp[key] &&
            this.optionsHelp[key][2] !== null &&
            !Array.isArray(this.optionsHelp[key][2])
          ) {
            const val = this.optionsDict[key]
            // Array-valued defaults (e.g. father_disp) must be sent to the
            // backend as bracket-notation strings so Gramps can parse them.
            // All values are coerced to string — the API requires strings.
            stringDefaults[key] = Array.isArray(val)
              ? JSON.stringify(val)
              : String(val ?? '')
          }
        })
      this._options = stringDefaults
      fireEvent(this, 'report-options:changed', this._options)
    }
  }

  render() {
    return html`
      ${Object.keys(this.optionsDict)
        .filter(key => !_forbiddenOptions.includes(key))
        .map(key => this._renderOption(key))}
    `
  }

  _renderOption(key) {
    const options = this.optionsHelp[key][2]
    if (Array.isArray(options)) {
      if (
        options.length === 2 &&
        options.sort()[0] === 'False' &&
        options.sort()[1] === 'True'
      ) {
        return this._renderBooleanOption(key)
      }
      return this._renderArrayOption(key)
    }
    return this._renderStringOption(key)
  }

  _renderBooleanOption(key) {
    return html`
      <div class="option">
        <span class="label">${this._(this.optionsHelp[key][1]) || key}</span>
        <span class="form">
          <md-switch
            id="${key}"
            ?selected="${this.optionsDict[key] === 'true'}"
            @change="${this._handleSwitch}"
          >
          </md-switch>
        </span>
      </div>
    `
  }

  _renderArrayOption(key) {
    const selected = this._selectedValue(key)
    return html`
      <div class="option">
        <span class="label">${this._(this.optionsHelp[key][1]) || key}</span>
        <span class="form">
          <md-outlined-select id="${key}" @change="${this._handleSelect}">
            ${this.optionsHelp[key][2].map(item =>
              this._renderSelectItem(item, selected)
            )}
          </md-outlined-select>
        </span>
      </div>
    `
  }

  _renderStringOption(key) {
    const label = this._(this.optionsHelp[key][1]) || key
    const helper = this.optionsHelp[key][2]
    return html`
      <div class="option">
        <span class="label">${label}</span>
        <span class="form">
          <md-outlined-text-field
            @input="${this._handleText}"
            id="${key}"
            .value="${String(this._options[key] ?? '')}"
            supporting-text="${this._(helper)}"
            type="${helper.includes('A number') ? 'number' : 'text'}"
          ></md-outlined-text-field>
        </span>
      </div>
    `
  }

  // The item shown at first: the one matching the report's default, or PDF
  // where the list offers it; the last match wins.
  _selectedValue(key) {
    const value = `${this.optionsDict[key]}`
    return this.optionsHelp[key][2]
      .map(item => reportSelectItemValue(item))
      .reduce(
        (selected, itemValue) =>
          itemValue === value || itemValue === 'pdf' ? itemValue : selected,
        ''
      )
  }

  _renderSelectItem(key, selected) {
    const itemValue = reportSelectItemValue(key)
    const label = reportSelectItemLabel(key, item => this._(item))
    return html`
      <md-select-option
        value="${itemValue}"
        ?selected="${itemValue === selected}"
      >
        <div slot="headline">${label}</div>
      </md-select-option>
    `
  }

  _handleSwitch(e) {
    this._options = {
      ...this._options,
      [e.target.id]: e.target.selected ? 'True' : 'False',
    }
    fireEvent(this, 'report-options:changed', this._options)
  }

  _handleSelect(e) {
    this._options = {
      ...this._options,
      [e.target.id]: e.target.value,
    }
    fireEvent(this, 'report-options:changed', this._options)
  }

  _handleText(e) {
    this._options = {
      ...this._options,
      [e.target.id]: e.target.value,
    }
    fireEvent(this, 'report-options:changed', this._options)
  }
}

window.customElements.define('grampsjs-report-options', GrampsjsReportOptions)
