import {css, html, LitElement} from 'lit'
import '@material/web/checkbox/checkbox.js'
import '@material/web/iconbutton/icon-button.js'
import '@material/web/icon/icon.js'
import '@material/web/iconbutton/filled-icon-button'
import '@material/web/menu/menu'
import {mdiSort, mdiSortAscending, mdiSortDescending} from '@mdi/js'
import {classMap} from 'lit/directives/class-map.js'

import './GrampsjsTooltip.js'

import {GrampsjsAppStateMixin} from '../mixins/GrampsjsAppStateMixin.js'
import {sharedStyles} from '../SharedStyles.js'
import {clickKeyHandler, fireEvent} from '../util.js'
import {renderIconSvg} from '../icons.js'

export class GrampsjsTable extends GrampsjsAppStateMixin(LitElement) {
  static get styles() {
    return [
      sharedStyles,
      css`
        :host {
          display: block;
        }

        /* The table is a framed card. Separate borders, so the frame can
           round and clip the rows; row rules live on the cells. */
        table {
          border-collapse: separate;
          border-spacing: 0;
          font-weight: 300;
          font-variant-numeric: tabular-nums;
          background-color: var(--grampsjs-card-background-color);
          border: 1px solid var(--grampsjs-card-border-color);
          border-radius: var(--grampsjs-card-radius);
          /* clip, not hidden: hidden makes the table the scroll container
             and the sticky header below would pin to it instead of the page. */
          overflow: clip;
        }

        thead {
          display: none;
        }

        tbody tr {
          display: grid;
          gap: 0.75em;
          border-top: 1px solid var(--grampsjs-card-border-color);
          grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
          padding: 10px 0;
        }

        tbody tr:first-child {
          border-top: none;
        }

        tbody td {
          text-align: left;
          display: block;
          padding: 0 10px;
          border: none;
          position: relative;
          font-size: 1.05em;
        }

        /* A card shows only the fields that have a value. */
        table:not(.wide) tbody td.empty {
          display: none;
        }

        tbody td::before {
          content: attr(data-label);
          display: block;
          margin-bottom: 5px;
          font-size: 0.9em;
          color: var(--md-sys-color-on-surface-variant);
          font-weight: 400;
        }

        table.linked tbody tr:hover {
          cursor: pointer;
        }

        table.linked tbody tr:not(.selected):hover {
          background-color: var(--grampsjs-card-hover-background-color);
        }

        /* Wide table */

        table.wide thead {
          display: table-header-group;
        }

        table.wide thead th {
          text-align: left;
          padding: 12px 16px;
          font-size: 0.9em;
          color: var(--md-sys-color-on-surface-variant);
          font-weight: 450;
          vertical-align: middle;
          white-space: nowrap;
          /* The tint is translucent, so it sits over the opaque card colour
             or rows would show through the pinned header. */
          background-color: var(--grampsjs-card-background-color);
          background-image: linear-gradient(
            var(--grampsjs-card-hover-background-color),
            var(--grampsjs-card-hover-background-color)
          );
          border-bottom: 1px solid var(--grampsjs-card-border-color);
          position: sticky;
          /* Clears the fixed 32px app bar the page scrolls under. */
          top: 32px;
          z-index: 1;
        }

        table.wide tbody tr {
          display: table-row;
          gap: 0;
          padding: 0;
        }

        table.wide tbody td {
          display: table-cell;
          padding: 11px 16px;
          border: none;
          border-top: 1px solid var(--grampsjs-card-border-color);
          font-size: 1em;
        }

        table.wide tbody tr:first-child td {
          border-top: none;
        }

        /* Columns flagged noWrap (dates) keep their full text on one line. */
        table.wide td.nowrap {
          white-space: nowrap;
        }

        /* Set from updated() only while the table is wider than the page.
           It cannot be on all the time: a scroll container would take the
           sticky header away from the page scroll. */
        .table-container.scrolls {
          overflow-x: auto;
        }

        tbody td > .cell-content {
          display: -webkit-box;
          -webkit-box-orient: vertical;
          -webkit-line-clamp: 3;
          overflow: hidden;
        }

        table.wide tbody td > .cell-content {
          -webkit-line-clamp: 1;
        }

        table.wide tbody td::before {
          content: none;
        }

        th {
          --md-icon-button-icon-size: 18px;
          --md-icon-button-container-height: 20px;
          --md-icon-button-container-width: 20px;
          /* The host box follows the state layer, which defaults to 40px
             and made every header row 65px tall. */
          --md-icon-button-state-layer-height: 24px;
          --md-icon-button-state-layer-width: 24px;
        }

        th md-icon-button {
          margin-left: 0.5em;
          vertical-align: middle;
        }

        .mobile-sort {
          position: relative;
          margin-top: 5px;
          margin-bottom: 15px;
        }

        .mobile-sort md-menu {
          --md-menu-item-one-line-container-height: 48px;
          --md-menu-item-selected-container-color: var(
            --md-sys-color-secondary-container
          );
        }

        /* Narrow (card) mode: pull checkbox out of grid flow, pin to left */
        table:not(.wide) tbody tr:has(td.col-select) {
          position: relative;
          padding-left: 48px;
        }

        table:not(.wide) tbody td.col-select {
          position: absolute;
          left: 0;
          top: 0;
          bottom: 0;
          width: 48px;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 0;
        }

        tbody td.col-select::before {
          content: none;
        }

        /* Wide (table) mode */
        table.wide th.col-select {
          width: 48px;
          padding: 0 4px;
          vertical-align: middle;
          text-align: center;
        }

        table.wide td.col-select {
          width: 48px;
          padding: 4px;
          vertical-align: middle;
          text-align: center;
        }

        .narrow-select-all {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 4px 4px 4px 8px;
          font-size: 14px;
          color: var(--grampsjs-body-font-color-70);
        }

        .narrow-select-all + table {
          margin-top: 12px;
        }

        tbody tr.selected {
          background-color: var(
            --md-sys-color-secondary-container,
            var(--grampsjs-color-shade-240)
          );
        }

        .col-select md-checkbox,
        .narrow-select-all md-checkbox {
          --md-checkbox-outline-color: var(--grampsjs-body-font-color-30);
          --md-checkbox-hover-outline-color: var(--grampsjs-body-font-color-50);
        }
      `,
    ]
  }

  static get properties() {
    return {
      columns: {type: Array},
      data: {type: Array},
      narrow: {type: Boolean},
      naturalWidth: {type: Boolean},
      breakPoint: {type: Number},
      loading: {type: Boolean},
      linked: {type: Boolean},
      sortable: {type: Boolean},
      sort: {type: Number},
      descending: {type: Boolean},
      serverSort: {type: Boolean},
      sortDescriptor: {type: String},
      selectable: {type: Boolean},
      selectionKey: {type: Number},
      _containerWidth: {type: Number},
      _selectedIndices: {type: Object},
    }
  }

  constructor() {
    super()
    this.columns = []
    this.data = []
    this.loading = false
    this.narrow = false
    this.naturalWidth = false
    this.breakPoint = 600
    this.linked = false
    this.sortable = false
    this.sort = -1
    this.descending = false
    this.serverSort = false
    this.sortDescriptor = ''
    this.selectable = false
    this.selectionKey = 0
    this._containerWidth = -1
    this._selectedIndices = new Set()
  }

  updated(changed) {
    if (changed.has('selectionKey')) {
      this._selectedIndices = new Set()
    }
    this._updateScrolls()
  }

  get _isWide() {
    return this._containerWidth > this.breakPoint && !this.narrow
  }

  render() {
    return html`
      <div class="table-container">
        ${this.data.length > 0 && this.sortable && !this._isWide
          ? this._renderMobileSort()
          : ''}
        ${this.selectable && !this._isWide ? this._renderNarrowSelectAll() : ''}

        <table
          class="${classMap({
            wide: this._isWide,
            linked: this.linked,
          })}"
          style="${this.naturalWidth && this._isWide
            ? 'width: auto;'
            : 'width: 100%;'}"
        >
          <thead>
            <tr>
              ${this.selectable && this._isWide
                ? html`<th class="col-select">
                    <md-checkbox
                      ?checked="${this._selectedIndices.size ===
                        this.data.length && this.data.length > 0}"
                      ?indeterminate="${this._selectedIndices.size > 0 &&
                      this._selectedIndices.size < this.data.length}"
                      @change="${this._handleSelectAll}"
                      aria-label="${this._('_Select All')}"
                    ></md-checkbox>
                  </th>`
                : ''}
              ${this.columns.map(
                (column, columnIndex) => html`<th
                  class="${column.noWrap ? 'nowrap' : ''}"
                >
                  ${this._colLabel(column.name)}
                  ${this.sortable ? this._renderSortBtn(columnIndex) : ''}
                </th>`
              )}
            </tr>
          </thead>
          <tbody>
            ${this._sortedRows().map(
              ({item, index}) => html`
                <tr
                  class="${this._selectedIndices.has(index) ? 'selected' : ''}"
                  @click="${() => this._handleRowClick(index)}"
                  @keydown="${clickKeyHandler}"
                  tabindex="${this.linked ? '0' : '-1'}"
                  role="${this.linked ? 'button' : 'row'}"
                >
                  ${this.selectable
                    ? html`<td
                        class="col-select"
                        @click="${e => e.stopPropagation()}"
                      >
                        <md-checkbox
                          ?checked="${this._selectedIndices.has(index)}"
                          @change="${() => this._handleSelectRow(index)}"
                          aria-label="${this._('Select row')}"
                        ></md-checkbox>
                      </td>`
                    : ''}
                  ${item.map((value, colIndex) => {
                    const formatted = this._formatValue(
                      this.columns[colIndex],
                      value
                    )
                    const empty =
                      !this.loading && (formatted === '' || formatted == null)
                    return html`
                      <td
                        class="${classMap({
                          nowrap: this.columns[colIndex].noWrap,
                          empty,
                        })}"
                        data-label="${this._colLabel(
                          this.columns[colIndex].name
                        )}"
                      >
                        <div class="cell-content">
                          ${this.loading
                            ? html`<span class="skeleton"
                                ><span style="visibility: hidden;"
                                  >${formatted}</span
                                ></span
                              >`
                            : formatted}
                        </div>
                      </td>
                    `
                  })}
                </tr>
              `
            )}
          </tbody>
        </table>
      </div>
    `
  }

  _renderMobileSort() {
    const hasActive = this.serverSort
      ? this._getActiveSortColumn() >= 0
      : this.sort >= 0
    const isAscending = this.serverSort
      ? !this._isSortDescending()
      : !this.descending
    return html`
      <div class="mobile-sort">
        <md-icon-button @click="${this._toggleSortMenu}" id="btn-sort-menu">
          <md-icon>${this._renderSortIcon(hasActive, isAscending)}</md-icon>
        </md-icon-button>
        <md-menu id="sort-menu" anchor="btn-sort-menu">
          ${this.columns
            .filter(col => !this.serverSort || col.sortKey)
            .map((column, columnIndex) => {
              const realIndex = this.columns.indexOf(column)
              const isSelected = this.serverSort
                ? this._getActiveSortColumn() === realIndex
                : this.sort === realIndex
              return html`
                <md-menu-item
                  @click="${() => this._toggleSort(realIndex)}"
                  ?selected="${isSelected}"
                >
                  <div slot="headline">${this._colLabel(column.name)}</div>
                </md-menu-item>
              `
            })}
        </md-menu>
      </div>
    `
  }

  _toggleSortMenu() {
    const menu = this.renderRoot.querySelector('#sort-menu')
    menu.open = !menu.open
  }

  _colLabel(name) {
    return this._(name).replace(/:$/, '')
  }

  // eslint-disable-next-line class-methods-use-this
  _formatValue(column, value) {
    let returnValue = value
    if (column.format) {
      returnValue = column.format(value)
    }
    if (column.unit) {
      returnValue = `${returnValue} ${column.unit}`
    }
    return returnValue
  }

  _renderSortBtn(columnIndex) {
    const col = this.columns[columnIndex]
    if (this.serverSort && !col.sortKey) return ''
    const isCurrent = this.serverSort
      ? this._getActiveSortColumn() === columnIndex
      : this.sort === columnIndex
    const isAscending = this.serverSort
      ? isCurrent && !this._isSortDescending()
      : !this.descending
    return html`
      <span>
        <md-icon-button
          @click="${() => this._toggleSort(columnIndex)}"
          id="btn-sort-${columnIndex}"
        >
          <md-icon>${this._renderSortIcon(isCurrent, isAscending)}</md-icon>
        </md-icon-button>
        <grampsjs-tooltip
          for="btn-sort-${columnIndex}"
          .strings="${this.strings}"
          >${this._('Sort')}</grampsjs-tooltip
        >
      </span>
    `
  }

  _toggleSort(columnIndex) {
    if (this.serverSort) {
      const col = this.columns[columnIndex]
      if (!col?.sortKey) return
      const isCurrent = this._getActiveSortColumn() === columnIndex
      const wasDescending = this._isSortDescending()
      const descending = isCurrent ? !wasDescending : false
      fireEvent(this, 'table:sort-changed', {key: col.sortKey, descending})
      return
    }
    if (this.sort === columnIndex) {
      this.descending = !this.descending
    } else {
      this.sort = columnIndex
      this.descending = false
    }
  }

  _getActiveSortColumn() {
    if (!this.sortDescriptor) return -1
    const key = this.sortDescriptor.substring(1)
    return this.columns.findIndex(col => col.sortKey === key)
  }

  _isSortDescending() {
    return this.sortDescriptor?.startsWith('-') ?? false
  }

  // eslint-disable-next-line class-methods-use-this
  _renderSortIcon(isCurrent, isAscending) {
    if (isCurrent) {
      if (isAscending) {
        return renderIconSvg(
          mdiSortAscending,
          'var(--grampsjs-body-font-color-60)'
        )
      }
      return renderIconSvg(
        mdiSortDescending,
        'var(--grampsjs-body-font-color-60)'
      )
    }
    return renderIconSvg(mdiSort, 'var(--grampsjs-body-font-color-20)')
  }

  _renderNarrowSelectAll() {
    return html`
      <div class="narrow-select-all">
        <md-checkbox
          ?checked="${this._selectedIndices.size === this.data.length &&
          this.data.length > 0}"
          ?indeterminate="${this._selectedIndices.size > 0 &&
          this._selectedIndices.size < this.data.length}"
          @change="${this._handleSelectAll}"
          aria-label="${this._('_Select All')}"
        ></md-checkbox>
        <span>${this._('_Select All')}</span>
      </div>
    `
  }

  _handleSelectAll() {
    const willSelectAll = this._selectedIndices.size < this.data.length
    this._selectedIndices = willSelectAll
      ? new Set(this.data.map((_, i) => i))
      : new Set()
    fireEvent(this, 'selection:changed', {indices: [...this._selectedIndices]})
  }

  _handleSelectRow(index) {
    const next = new Set(this._selectedIndices)
    if (next.has(index)) next.delete(index)
    else next.add(index)
    this._selectedIndices = next
    fireEvent(this, 'selection:changed', {indices: [...this._selectedIndices]})
  }

  _sortedRows() {
    const indexed = this.data.map((item, index) => ({item, index}))
    if (!this.serverSort && this.sortable && this.sort >= 0) {
      const col = this.sort
      const dir = this.descending ? -1 : 1
      indexed.sort((a, b) => {
        if (a.item[col] > b.item[col]) return dir
        if (a.item[col] < b.item[col]) return -dir
        return 0
      })
    }
    return indexed
  }

  _handleRowClick(originalIndex) {
    fireEvent(this, 'table:row-click', {rowNumber: originalIndex})
  }

  _updateScrolls() {
    const container = this.renderRoot.querySelector('.table-container')
    const table = container?.querySelector('table')
    if (!table) return
    const wider = table.offsetWidth > container.clientWidth + 1
    container.classList.toggle('scrolls', wider)
  }

  firstUpdated() {
    const container = this.renderRoot.querySelector('.table-container')
    this._resizeObserver = new ResizeObserver(() => this.handleResize())
    this._resizeObserver.observe(container)
    this.handleResize()
  }

  disconnectedCallback() {
    super.disconnectedCallback()
    this._resizeObserver?.disconnect()
  }

  handleResize() {
    const container = this.renderRoot.querySelector('.table-container')
    if (container) {
      this._containerWidth = container.offsetWidth
      this._updateScrolls()
    }
  }
}

window.customElements.define('grampsjs-table', GrampsjsTable)
