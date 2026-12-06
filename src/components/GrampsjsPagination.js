import {html, css, nothing, LitElement} from 'lit'

import '@material/web/button/text-button.js'

import {mdiDotsHorizontal, mdiChevronLeft, mdiChevronRight} from '@mdi/js'

import './GrampsjsIcon.js'
import {sharedStyles} from '../SharedStyles.js'
import {GrampsjsAppStateMixin} from '../mixins/GrampsjsAppStateMixin.js'

export class GrampsjsPagination extends GrampsjsAppStateMixin(LitElement) {
  static get styles() {
    return [
      sharedStyles,
      css`
        /* Pinned to the bottom of the scrolling page while the list is on
           screen. It runs the full width of the page (the view's 40px side
           margins undone) and fades in over the rows beneath it, so it reads
           as a footer rather than a box cutting the table. The right padding
           keeps the pager clear of the floating button. */
        :host([sticky]) {
          display: block;
          position: sticky;
          bottom: 0;
          z-index: 2;
          margin: 0 -40px;
          padding: 24px 96px 12px 40px;
          background-image: linear-gradient(
            transparent,
            var(--md-sys-color-surface) 24px
          );
        }

        :host([sticky]) .paging {
          margin-top: 0;
        }

        @media (max-width: 768px) {
          :host([sticky]) {
            position: static;
            margin: 0;
            padding: 0;
            background-image: none;
          }

          :host([sticky]) .paging {
            margin-top: 24px;
          }
        }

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
      sticky: {type: Boolean, reflect: true},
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
        ${this._renderPrevBtn()}
        ${this._pageList().map((page, i, list) => {
          const gap = i > 0 && page - list[i - 1] > 1
          return html`${gap
            ? html`<grampsjs-icon
                class="more"
                path="${mdiDotsHorizontal}"
                color="currentColor"
              ></grampsjs-icon>`
            : nothing}${this._renderPageBtn(page)}`
        })}
        ${this._renderNextBtn()}
      </div>
    `
  }

  /**
   * The first two and last two pages and the current one with its
   * neighbours, in order. A gap of exactly one page shows that page
   * rather than an ellipsis standing in for a single number.
   */
  _pageList() {
    const {page, pages} = this
    const wanted = new Set([1, 2, pages - 1, pages, page - 1, page, page + 1])
    const list = [...wanted]
      .filter(p => p >= 1 && p <= pages)
      .sort((a, b) => a - b)
    const result = []
    list.forEach((p, i) => {
      if (i > 0 && p - list[i - 1] === 2) {
        result.push(p - 1)
      }
      result.push(p)
    })
    return result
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
