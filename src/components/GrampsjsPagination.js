import {html, css, nothing, LitElement} from 'lit'

import '@material/web/button/text-button.js'

import {mdiDotsHorizontal, mdiChevronLeft, mdiChevronRight} from '@mdi/js'

import './GrampsjsIcon.js'
import {sharedStyles} from '../SharedStyles.js'
import {GrampsjsAppStateMixin} from '../mixins/GrampsjsAppStateMixin.js'

class GrampsjsPagination extends GrampsjsAppStateMixin(LitElement) {
  static get styles() {
    return [
      sharedStyles,
      css`
        .paging {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: center;
          gap: 4px;
          margin-top: 24px;
        }

        .page {
          box-sizing: border-box;
          min-width: 36px;
          height: 36px;
          padding: 0 8px;
          font: inherit;
          font-variant-numeric: tabular-nums;
          color: var(--md-sys-color-on-surface-variant);
          background: none;
          border: 1px solid transparent;
          border-radius: 8px;
          cursor: pointer;
        }

        .page:hover:not([aria-current]) {
          background-color: var(--grampsjs-card-hover-background-color);
        }

        .page:focus-visible {
          outline: 2px solid var(--md-sys-color-primary);
          outline-offset: 1px;
        }

        .page[aria-current] {
          color: var(--md-sys-color-on-surface);
          border-color: var(--grampsjs-card-border-color);
          background-color: var(--grampsjs-card-background-color);
          font-weight: 550;
          cursor: default;
        }

        md-text-button {
          --md-text-button-label-text-color: var(
            --md-sys-color-on-surface-variant
          );
          --md-text-button-hover-label-text-color: var(
            --md-sys-color-on-surface
          );
          --md-text-button-icon-color: var(--md-sys-color-on-surface-variant);
        }

        grampsjs-icon.more {
          color: var(--md-sys-color-outline);
        }
      `,
    ]
  }

  static get properties() {
    return {
      page: {type: Number},
      pages: {type: Number},
      link: {type: String},
    }
  }

  constructor() {
    super()
    this.page = 1
    this.pages = -1
  }

  render() {
    if (this.pages <= 0) {
      return html``
    }
    return html`
      <div class="paging">
        ${this._renderPrevBtn()} ${this._renderPageBtn(1)}
        ${this.pages > 1 ? this._renderPageBtn(2) : ''}
        ${this.page - 1 > 3
          ? html`<grampsjs-icon
              class="more"
              path="${mdiDotsHorizontal}"
              color="currentColor"
            ></grampsjs-icon>`
          : ''}
        ${this.page - 1 > 2 && this.page - 1 < this.pages - 1
          ? this._renderPageBtn(this.page - 1)
          : ''}
        ${this.page > 2 && this.page < this.pages - 1
          ? this._renderPageBtn(this.page)
          : ''}
        ${this.page + 1 > 2 && this.page + 1 < this.pages - 1
          ? this._renderPageBtn(this.page + 1)
          : ''}
        ${this.page + 1 < this.pages - 2
          ? html`<grampsjs-icon
              class="more"
              path="${mdiDotsHorizontal}"
              color="currentColor"
            ></grampsjs-icon>`
          : ''}
        ${this.pages > 3 ? this._renderPageBtn(this.pages - 1) : ''}
        ${this.pages > 2 ? this._renderPageBtn(this.pages) : ''}
        ${this._renderNextBtn()}
        <div></div>
      </div>
    `
  }

  _renderPageBtn(page) {
    return html`
      <button
        class="page"
        aria-current="${this.page === page ? 'page' : nothing}"
        aria-label="${this._('Page')} ${page}"
        @click="${() => this._changePage(page)}"
      >
        ${page}
      </button>
    `
  }

  _renderPrevBtn() {
    return html`
      <md-text-button
        ?disabled=${this.page === 1}
        @click="${() => this._changePage(this.page - 1)}"
      >
        <grampsjs-icon
          slot="icon"
          .path="${mdiChevronLeft}"
          height="20"
          color="currentColor"
        ></grampsjs-icon>
        ${this._('Previous')}
      </md-text-button>
    `
  }

  _renderNextBtn() {
    return html`
      <md-text-button
        trailing-icon
        ?disabled=${this.page === this.pages}
        @click="${() => this._changePage(this.page + 1)}"
      >
        <grampsjs-icon
          slot="icon"
          .path="${mdiChevronRight}"
          height="20"
          color="currentColor"
        ></grampsjs-icon>
        ${this._('Next')}
      </md-text-button>
    `
  }

  _changePage(page) {
    if (page !== this.page) {
      this.page = page
      this._fireEvent()
    }
  }

  _fireEvent() {
    this.dispatchEvent(
      new CustomEvent('page:changed', {
        bubbles: true,
        composed: true,
        detail: {page: this.page},
      })
    )
  }
}

window.customElements.define('grampsjs-pagination', GrampsjsPagination)
