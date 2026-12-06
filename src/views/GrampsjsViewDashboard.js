import {html, css} from 'lit'

import '@material/web/button/text-button'
import '@material/web/button/outlined-button'

import {cardSurface} from '../SharedStyles.js'
import {GrampsjsView} from './GrampsjsView.js'
import './GrampsjsViewRecentlyChanged.js'
import './GrampsjsViewRecentBlogPosts.js'
import './GrampsjsViewAnniversaries.js'
import '../components/GrampsjsHomePerson.js'
import '../components/GrampsjsStatistics.js'
import '../components/GrampsjsConnectedNote.js'
import '../components/GrampsjsImg.js'
import {
  TREE_CONFIG_HOME_PAGE_NOTE,
  TREE_CONFIG_HOME_PAGE_IMAGE,
} from '../api.js'

export class GrampsjsViewDashboard extends GrampsjsView {
  static get properties() {
    return {
      dbInfo: {type: Object},
      homePersonDetails: {type: Object},
      homePersonGrampsId: {type: String},
    }
  }

  constructor() {
    super()
    this.dbInfo = {}
    this.homePersonDetails = {}
    this.homePersonGrampsId = ''
  }

  static get styles() {
    return [
      super.styles,
      css`
        .columns {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 20px;
          align-items: start;
        }

        .column {
          display: flex;
          flex-direction: column;
          gap: 20px;
          min-width: 0;
        }

        .card {
          ${cardSurface}
        }

        .card h3 {
          margin: 0 0 14px;
          font-size: 1.1em;
          font-weight: 550;
        }

        .card > :last-child {
          margin-bottom: 0;
        }

        .buttons {
          display: flex;
          gap: 1em;
          margin-top: 1em;
          flex-wrap: wrap;
        }

        .home-page-block {
          width: 100%;
          margin-top: 2em;
          margin-bottom: 1.5em;
          overflow: hidden;
        }

        .home-page-block:not(.home-page-block-combined) {
          padding-left: 1em;
          box-sizing: border-box;
        }

        .home-page-block-combined {
          display: flex;
          gap: 3em;
          align-items: center;
        }

        .home-page-block-combined .home-page-image {
          flex: 0 0 auto;
          margin-top: 1em;
        }

        .home-page-block-combined .home-page-note {
          flex: 1;
          min-width: 0;
        }

        .home-page-image-only {
          display: flex;
          justify-content: center;
          margin-top: 1em;
          margin-bottom: 1.5em;
        }

        @media screen and (max-width: 768px) {
          .columns {
            grid-template-columns: minmax(0, 1fr);
          }

          .home-page-block-combined {
            flex-direction: column;
          }

          .home-page-block-combined .home-page-image {
            flex: unset;
            width: 100%;
          }
        }
      `,
    ]
  }

  _renderHomePageBlock() {
    const noteHandle =
      this.appState.treeConfig?.[TREE_CONFIG_HOME_PAGE_NOTE] ?? ''
    const imageHandle =
      this.appState.treeConfig?.[TREE_CONFIG_HOME_PAGE_IMAGE] ?? ''

    if (!noteHandle) return html``

    if (imageHandle) {
      return html`
        <div class="home-page-block home-page-block-combined">
          <div class="home-page-image">
            <grampsjs-img
              handle="${imageHandle}"
              size="300"
              displayHeight="180"
            ></grampsjs-img>
          </div>
          <div class="home-page-note">
            <grampsjs-connected-note
              handle="${noteHandle}"
              .framed="${false}"
              .appState="${this.appState}"
            ></grampsjs-connected-note>
          </div>
        </div>
      `
    }

    return html`
      <div class="home-page-block">
        <grampsjs-connected-note
          handle="${noteHandle}"
          .framed="${false}"
          .appState="${this.appState}"
        ></grampsjs-connected-note>
      </div>
    `
  }

  _renderHomePageImage() {
    const noteHandle =
      this.appState.treeConfig?.[TREE_CONFIG_HOME_PAGE_NOTE] ?? ''
    const imageHandle =
      this.appState.treeConfig?.[TREE_CONFIG_HOME_PAGE_IMAGE] ?? ''

    if (!imageHandle || noteHandle) return html``

    return html`
      <div class="home-page-image-only">
        <grampsjs-img
          handle="${imageHandle}"
          size="300"
          displayHeight="200"
        ></grampsjs-img>
      </div>
    `
  }

  renderContent() {
    return html`
      ${this._renderHomePageBlock()}
      <div class="columns">
        <div class="column">
          ${this.appState.dbInfo?.object_counts?.people === 0 &&
          this.appState.permissions.canEdit
            ? html`
                <div class="card">
                  <h3>${this._('Get started')}</h3>
                  <p>
                    ${this._(
                      'To start building your family tree, add yourself as a person or import a family tree file.'
                    )}
                  </p>
                  <div class="buttons">
                    <md-outlined-button href="/new_person"
                      >${this._('New Person')}</md-outlined-button
                    ><md-outlined-button href="/settings/administration"
                      >${this._('Import Family Tree')}</md-outlined-button
                    >
                  </div>
                </div>
              `
            : ''}
          ${this.appState.dbInfo?.object_counts?.people ||
          this.homePersonGrampsId
            ? html`
                <grampsjs-home-person
                  id="homeperson"
                  .appState="${this.appState}"
                  .homePersonDetails=${this.homePersonDetails}
                  .homePersonGrampsId=${this.homePersonGrampsId}
                >
                </grampsjs-home-person>
              `
            : ''}
          ${this.appState.dbInfo?.object_counts?.events
            ? html`
                <grampsjs-view-anniversaries
                  id="anniversaries"
                  .appState="${this.appState}"
                >
                </grampsjs-view-anniversaries>
              `
            : ''}
          <grampsjs-view-recently-changed
            id="recently-changed"
            .appState="${this.appState}"
          >
          </grampsjs-view-recently-changed>
        </div>
        <div class="column">
          ${this._renderHomePageImage()}
          <grampsjs-view-recent-blog-posts
            id="recent-blog"
            .appState="${this.appState}"
          >
          </grampsjs-view-recent-blog-posts>
          <grampsjs-statistics
            .data="${this.dbInfo?.object_counts || {}}"
            id="statistics"
            .appState="${this.appState}"
          >
          </grampsjs-statistics>
        </div>
      </div>
    `
  }
}

window.customElements.define('grampsjs-view-dashboard', GrampsjsViewDashboard)
