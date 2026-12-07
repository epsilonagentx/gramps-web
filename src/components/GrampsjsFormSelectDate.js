/*
Element for entering a Gramps date
*/

import {html, css, LitElement} from 'lit'
import '@material/web/select/outlined-select.js'
import '@material/web/select/select-option.js'
import '@material/web/textfield/outlined-text-field.js'
import '@material/web/iconbutton/icon-button.js'

import {mdiCalendar} from '@mdi/js'

import './GrampsjsIcon.js'
import {sharedStyles, iconButtonColorStyles} from '../SharedStyles.js'
import {getSortval, dateIsEmpty, emptyDate} from '../util.js'
import {GrampsjsAppStateMixin} from '../mixins/GrampsjsAppStateMixin.js'
import {validateGrampsDate} from '../gcalendar.js'

const modifiers = {
  0: 'Regular',
  1: 'before',
  2: 'after',
  3: 'about',
  4: 'Range',
  5: 'Span',
  //  6: 'Text only'
  7: 'from',
  8: 'to',
}

const qualifiers = {
  0: 'Regular',
  1: 'Estimated',
  2: 'Calculated',
}

const dataDefault = {...emptyDate}

function parseDate(s) {
  if (!s) {
    return [0, 0, 0]
  }
  const y = parseInt(s.substr(0, 4), 10) || 0
  const m = parseInt(s.substr(5, 2), 10) || 0
  const d = parseInt(s.substr(8, 2), 10) || 0
  return [y, m, d]
}

class GrampsjsFormSelectDate extends GrampsjsAppStateMixin(LitElement) {
  static get styles() {
    return [
      sharedStyles,
      iconButtonColorStyles,
      css`
        /* One wrapping row: type and quality, then the date itself. Wide
           enough, everything sits on one line; a range's second date, or a
           narrow screen, wraps the next group onto its own. */
        .row {
          display: flex;
          flex-wrap: wrap;
          align-items: flex-start;
          gap: 8px 12px;
          margin: 7px 0;
        }

        .dateform {
          display: inline-flex;
          align-items: flex-start;
          gap: 8px;
          white-space: nowrap;
        }

        /* md-outlined-select is at least 210px wide unless told otherwise. */
        md-outlined-select {
          min-width: 0;
        }

        #select-modifier,
        #select-quality {
          width: 9em;
        }

        .year {
          width: 6em;
        }

        /* Narrow selects: M3 spends 52px on the arrow and the padding either
           side of it, which leaves "Month" no room. Tighter padding gives the
           label the space instead of widening the field. */
        .month,
        .day {
          --md-outlined-field-leading-space: 12px;
          --md-outlined-field-content-space: 4px;
          --md-outlined-field-with-trailing-content-trailing-space: 6px;
        }

        .month {
          width: 6.5em;
        }

        .day {
          width: 5.5em;
        }

        .dash {
          align-self: center;
          color: var(--grampsjs-body-font-color-50);
        }

        md-icon-button {
          align-self: center;
          --grampsjs-icon-button-color: var(--grampsjs-body-font-color-50);
          --grampsjs-icon-button-disabled-color: var(
            --grampsjs-body-font-color-25
          );
          --grampsjs-icon-button-disabled-opacity: 1;
        }
      `,
    ]
  }

  static get properties() {
    return {
      data: {type: Object},
      disabled: {type: Boolean},
    }
  }

  constructor() {
    super()
    this.data = dataDefault
    this.disabled = false
  }

  render() {
    return html`
      <div class="row">
        <md-outlined-select
          id="select-modifier"
          label="${this._('Type')}"
          .value="${String(this.data.modifier || 0)}"
          @change="${this.handleType}"
        >
          ${Object.keys(modifiers).map(
            modifier => html`
              <md-select-option value="${modifier}">
                <div slot="headline">${this._(modifiers[modifier])}</div>
              </md-select-option>
            `
          )}
        </md-outlined-select>

        <md-outlined-select
          id="select-quality"
          label="${this._('Quality')}"
          .value="${String(this.data.quality || 0)}"
          @change="${this.handleQuality}"
        >
          ${Object.keys(qualifiers).map(
            qualifier => html`
              <md-select-option value="${qualifier}">
                <div slot="headline">${this._(qualifiers[qualifier])}</div>
              </md-select-option>
            `
          )}
        </md-outlined-select>

        ${this._renderDate(1)}
        ${this._hasSecondDate() ? this._renderDate(2) : ''}
      </div>
    `
  }

  /* One date of the pair. dateval holds [day, month, year, slash] for the
     first date and the same four again from index 4 for the second. */
  _renderDate(n) {
    const offset = n === 1 ? 0 : 4
    const dateval = this.data.dateval || []
    const day = dateval[offset] || 0
    const month = dateval[offset + 1] || 0
    const year = dateval[offset + 2] || ''
    return html`
      <span class="dateform">
        ${n === 2 ? html`<span class="dash">&ndash;</span>` : ''}
        <md-outlined-text-field
          @change="${n === 1 ? this.handleYear1 : this.handleYear2}"
          id="year${n}"
          class="year"
          label="${this._('Year')}"
          type="number"
          no-spinner
          .value="${String(year)}"
        ></md-outlined-text-field>
        <md-outlined-select
          @change="${n === 1 ? this.handleMonth1 : this.handleMonth2}"
          id="month${n}"
          class="month"
          label="${this._('Month')}"
          .value="${month ? String(month) : ''}"
        >
          ${this._renderNumberOptions(12)}
        </md-outlined-select>
        <md-outlined-select
          @change="${n === 1 ? this.handleDay1 : this.handleDay2}"
          id="day${n}"
          class="day"
          label="${this._('Day')}"
          .value="${day ? String(day) : ''}"
        >
          ${this._renderNumberOptions(31)}
        </md-outlined-select>

        <input
          type="date"
          id="input-date${n}"
          style="visibility: hidden; position: absolute;"
          @change="${n === 1 ? this.handleDate1 : this.handleDate2}"
        />

        <md-icon-button
          aria-label="${this._('Select date')}"
          ?disabled="${this.data.calendar !== 0}"
          @click=${n === 1 ? this._openDatePicker1 : this._openDatePicker2}
        >
          <grampsjs-icon
            path="${mdiCalendar}"
            color="currentColor"
          ></grampsjs-icon>
        </md-icon-button>
      </span>
    `
  }

  /* An empty first option, value '', so a month or day can be cleared again;
     the handlers read it back as 0. */
  // eslint-disable-next-line class-methods-use-this
  _renderNumberOptions(count) {
    return html`
      <md-select-option value="">
        <div slot="headline"></div>
      </md-select-option>
      ${[...Array(count).keys()].map(
        i => html`
          <md-select-option value="${i + 1}">
            <div slot="headline">${i + 1}</div>
          </md-select-option>
        `
      )}
    `
  }

  _hasSecondDate() {
    return this.data?.modifier === 4 || this.data?.modifier === 5
  }

  reset() {
    this.data = dataDefault
    this.shadowRoot
      .querySelectorAll('md-outlined-text-field')
      .forEach(element => {
        // eslint-disable-next-line no-param-reassign
        element.value = ''
      })
    this.shadowRoot.querySelectorAll('md-outlined-select').forEach(element => {
      // eslint-disable-next-line no-param-reassign
      element.value =
        element.classList.contains('month') || element.classList.contains('day')
          ? ''
          : '0'
    })
  }

  handleType(e) {
    this.data = {...this.data, modifier: parseInt(e.target.value, 10) || 0}
    // remove second date from dateval if necessary
    if (
      this._hasSecondDate() &&
      'dateval' in this.data &&
      this.data.dateval.length < 8
    ) {
      this.data = {
        ...this.data,
        dateval: [...this.data.dateval.slice(0, 4), 0, 0, 0, false],
      }
    }
    if (!this._hasSecondDate() && 'dateval' in this.data) {
      this.data = {...this.data, dateval: this.data.dateval.slice(0, 4)}
    }
    this.handleChange()
  }

  handleQuality(e) {
    this.data = {...this.data, quality: parseInt(e.target.value, 10) || 0}
    this.handleChange()
  }

  handleDate1(e) {
    const [y, m, d] = parseDate(e.target.value)
    const oldval = [...this.data?.dateval]
    this.data = {
      ...this.data,
      dateval: [d, m, y, false, ...oldval.slice(4)],
      sortval: getSortval(y, m, d),
      year: y,
    }
    this.handleChange()
  }

  handleDate2(e) {
    const [y, m, d] = parseDate(e.target.value)
    const oldval = [...this.data?.dateval]
    this.data = {...this.data, dateval: [...oldval.slice(0, 4), d, m, y, false]}
    this.handleChange()
  }

  _getValue1() {
    const val = [...this.data.dateval]
    if (val === null || val === undefined) {
      return null
    }
    const [d, m, y] = val.slice(0, 3)
    return `${`${y}`.padStart(4, '0')}-${`${m}`.padStart(
      2,
      '0'
    )}-${`${d}`.padStart(2, '0')}`
  }

  _getValue2() {
    const val = [...this.data.dateval]
    if (val === null || val === undefined || val.length < 6) {
      return null
    }
    const [d, m, y] = val.slice(4, 7)
    return `${`${y}`.padStart(4, '0')}-${`${m}`.padStart(
      2,
      '0'
    )}-${`${d}`.padStart(2, '0')}`
  }

  handleYear1(e) {
    const y = parseInt(e.target.value, 10) || 0
    const dateval = this.data?.dateval
      ? [...this.data.dateval]
      : [0, 0, 0, false]
    dateval[2] = y
    const m = dateval[1]
    const d = dateval[0]
    this.data = {
      ...this.data,
      dateval,
      sortval: getSortval(y, m, d),
      year: y,
    }
    this.handleChange()
  }

  handleMonth1(e) {
    const m = parseInt(e.target.value, 10) || 0
    const dateval = this.data?.dateval
      ? [...this.data.dateval]
      : [0, 0, 0, false]
    dateval[1] = m
    const y = dateval[2]
    const d = dateval[0]
    this.data = {
      ...this.data,
      dateval,
      sortval: getSortval(y, m, d),
    }
    this.handleChange()
  }

  handleDay1(e) {
    const d = parseInt(e.target.value, 10) || 0
    const dateval = this.data?.dateval
      ? [...this.data.dateval]
      : [0, 0, 0, false]
    dateval[0] = d
    const y = dateval[2]
    const m = dateval[1]
    this.data = {
      ...this.data,
      dateval,
      sortval: getSortval(y, m, d),
    }
    this.handleChange()
  }

  handleYear2(e) {
    const y = parseInt(e.target.value, 10) || 0
    const dateval =
      this.data.dateval && this.data.dateval.length > 4
        ? this.data.dateval.slice(4)
        : [0, 0, 0, false]
    dateval[2] = y
    const oldval = this.data?.dateval || [0, 0, 0, false]
    this.data = {...this.data, dateval: [...oldval.slice(0, 4), ...dateval]}
    this.handleChange()
  }

  handleDay2(e) {
    const d = parseInt(e.target.value, 10) || 0
    const dateval =
      this.data.dateval && this.data.dateval.length > 4
        ? this.data.dateval.slice(4)
        : [0, 0, 0, false]
    dateval[0] = d
    const oldval = this.data?.dateval || [0, 0, 0, false]
    this.data = {...this.data, dateval: [...oldval.slice(0, 4), ...dateval]}
    this.handleChange()
  }

  handleMonth2(e) {
    const m = parseInt(e.target.value, 10) || 0
    const dateval =
      this.data.dateval && this.data.dateval.length > 4
        ? this.data.dateval.slice(4)
        : [0, 0, 0, false]
    dateval[1] = m
    const oldval = this.data?.dateval
      ? [...this.data.dateval]
      : [0, 0, 0, false]
    this.data = {...this.data, dateval: [...oldval.slice(0, 4), ...dateval]}
    this.handleChange()
  }

  handleChange() {
    this.dispatchEvent(
      new CustomEvent('formdata:changed', {
        bubbles: true,
        composed: true,
        detail: {data: this.data},
      })
    )
    const result = validateGrampsDate(this.data)
    const year1 = this.renderRoot.getElementById('year1')
    if (year1) {
      year1.setCustomValidity(result.date1Invalid ? this._('Invalid date') : '')
      year1.reportValidity()
    }
    if (this._hasSecondDate()) {
      const year2 = this.renderRoot.getElementById('year2')
      if (year2) {
        let err = ''
        if (result.date2Empty) {
          err = this._('End date is required')
        } else if (result.date2Invalid) {
          err = this._('Invalid date')
        } else if (result.date2OrderInvalid) {
          err = this._('End date must be after start date')
        }
        year2.setCustomValidity(err)
        year2.reportValidity()
      }
    }
    const input1 = this.renderRoot.getElementById('input-date1')
    if (input1) {
      input1.value = this._getValue1()
    }
    const input2 = this.renderRoot.getElementById('input-date2')
    if (input2) {
      input2.value = this._getValue2()
    }
  }

  isValid() {
    return validateGrampsDate(this.data).valid
  }

  isEmpty() {
    return dateIsEmpty(this.data)
  }

  _openDatePicker1() {
    this.renderRoot.getElementById('input-date1').showPicker()
  }

  _openDatePicker2() {
    this.renderRoot.getElementById('input-date2').showPicker()
  }
}

window.customElements.define(
  'grampsjs-form-select-date',
  GrampsjsFormSelectDate
)
