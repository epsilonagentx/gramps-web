import {html, css} from 'lit'

import {GrampsjsTableBase} from './GrampsjsTableBase.js'
import {cardStyles} from '../SharedStyles.js'
import {fireEvent} from '../util.js'

const _classes = [
  'people',
  'families',
  'events',
  'places',
  'sources',
  'citations',
  'repositories',
  'notes',
  'media',
  // 'tags'
]

export class GrampsjsStatistics extends GrampsjsTableBase {
  static get styles() {
    return [
      super.styles,
      cardStyles,
      css`
        .tiles {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(8.5em, 1fr));
          gap: 8px;
        }

        .tile {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          gap: 2px;
          padding: 10px 14px;
          font: inherit;
          color: inherit;
          text-align: left;
          background: none;
          border: 1px solid var(--grampsjs-card-border-color);
          border-radius: calc(var(--grampsjs-card-radius) - 4px);
          cursor: pointer;
        }

        .tile:hover {
          background-color: var(--grampsjs-card-hover-background-color);
        }

        .tile:focus-visible {
          outline: 2px solid var(--md-sys-color-primary);
          outline-offset: 2px;
        }

        .count {
          font-size: 1.6em;
          font-weight: 450;
          line-height: 1.2;
          font-variant-numeric: tabular-nums;
        }

        .label {
          font-size: 0.9em;
          color: var(--grampsjs-body-font-color-60);
        }
      `,
    ]
  }

  render() {
    return html`
      <h3>${this._('Statistics')}</h3>
      <div class="tiles">
        ${_classes.map(key => {
          if (!(key in this.data)) {
            return ''
          }
          return html`
            <button class="tile" @click=${() => this._handleClick(key)}>
              <span class="count">${this.data[key]}</span>
              <span class="label"
                >${this._(key.charAt(0).toUpperCase() + key.slice(1))}</span
              >
            </button>
          `
        }, this)}
      </div>
    `
  }

  _handleClick(key) {
    if (key !== 'tags') {
      // we don't have a tag list
      // media is the only case that needs special treatment
      const path = key === 'media' ? 'medialist' : key
      fireEvent(this, 'nav', {path})
    }
  }
}

window.customElements.define('grampsjs-statistics', GrampsjsStatistics)
