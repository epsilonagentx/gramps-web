import '@material/web/progress/linear-progress.js'
import '@material/web/button/filled-button.js'
import '@material/web/button/text-button.js'
import {mdiLogout} from '@mdi/js'
import {LitElement, css, html} from 'lit'
import {classMap} from 'lit/directives/class-map.js'
import {installMediaQueryWatcher} from 'pwa-helpers/media-query.js'
import {installRouter} from 'pwa-helpers/router.js'
import {
  getAppName,
  getSettings,
  getTreeConfig,
  getTreeId,
  cleanOldDrafts,
  TREE_CONFIG_APP_TITLE,
  TREE_CONFIG_PRIMARY_COLOR,
} from './api.js'
import './dayjs_locales.js'
import {
  frontendLanguages,
  getFrontendStrings,
  grampsStrings,
} from './strings.js'
import {fireEvent, getBrowserLanguage, apiVersionAtLeast} from './util.js'

import {appStateUpdatePermissions, getInitialAppState} from './appState.js'
import {
  LOADING_STATE_INITIAL,
  LOADING_STATE_UNAUTHORIZED,
  LOADING_STATE_UNAUTHORIZED_NOCONNECTION,
  LOADING_STATE_NO_OWNER,
  LOADING_STATE_DB_SCHEMA_MISMATCH,
  LOADING_STATE_NO_TREE,
  LOADING_STATE_READY,
  selectPreReadyView,
} from './routing.js'
import './components/GrampsjsAppBar.js'
import './components/GrampsjsDnaTabBar.js'
import './components/GrampsjsCreateTree.js'
import './components/GrampsjsFirstRun.js'
import './components/GrampsjsIcon.js'
import './components/GrampsjsFormRegister.js'
import './components/GrampsjsLogin.js'
import './components/GrampsjsMainMenu.js'
import './components/GrampsjsPages.js'
import './components/GrampsjsSnackbar.js'
import './components/GrampsjsTabBar.js'
import './components/GrampsjsUndoTransaction.js'
import './components/GrampsjsUpdateAvailable.js'
import './components/GrampsjsUpgradeDb.js'
import './components/GrampsjsObjectLink.js'
import './components/GrampsjsObjectPreview.js'
import '@material/web/dialog/dialog.js'
import {sharedStyles} from './SharedStyles.js'
import {applyScheme, DEFAULT_PRIMARY} from './theme.js'
import {handleOIDCCallback, handleOIDCComplete} from './oidc.js'

const BASE_DIR = ''

// The element that has focus, however deep in shadow roots it sits.
function deepActiveElement() {
  let element = document.activeElement
  while (element?.shadowRoot?.activeElement) {
    element = element.shadowRoot.activeElement
  }
  return element
}

const MINIMUM_API_VERSION = '3.17.0'

// Pages where the Gramps ID is used as the page title
const OBJECT_PAGES = new Set([
  'person',
  'family',
  'event',
  'place',
  'source',
  'citation',
  'repository',
  'media',
  'note',
  'task',
])

// Map from route name to translatable title string
const PAGE_TITLES = {
  home: 'Home',
  blog: 'Blog',
  people: 'People',
  families: 'Families',
  events: 'Events',
  places: 'Places',
  sources: 'Sources',
  citations: 'Citations',
  repositories: 'Repositories',
  notes: 'Notes',
  medialist: 'Media',
  map: 'Map',
  tree: 'Family Tree',
  'dna-matches': 'DNA',
  'dna-chromosome': 'DNA',
  ydna: 'DNA',
  chat: 'Assistant',
  recent: 'History',
  bookmarks: '_Bookmarks',
  tasks: 'Tasks',
  notifications: 'Notifications',
  tags: 'Tags',
  export: 'Export',
  reports: '_Reports',
  report: '_Reports',
  revisions: 'Revisions',
  revision: 'Revisions',
  search: 'Search',
  settings: 'Settings',
  anniversaries: 'Anniversaries',
}

export class GrampsJs extends LitElement {
  static get properties() {
    return {
      appState: {type: Object},
      wide: {type: Boolean},
      progress: {type: Boolean},
      _saving: {type: Boolean},
      _saveComplete: {type: Boolean},
      loadingState: {type: Number},
      _homePersonDetails: {type: Object},
      _showShortcuts: {type: Boolean},
      _shortcutPressed: {type: String},
      _navCollapsed: {type: Boolean},
      _drawerOpen: {type: Boolean},
      _firstRunToken: {type: String},
      _loadingStrings: {type: Boolean},
      reindexNeeded: {type: Boolean},
      _semanticIndexStale: {type: Boolean},
    }
  }

  constructor() {
    super()
    this.appState = getInitialAppState()
    this.progress = false
    this._saving = false
    this._saveComplete = false
    this._saveCompleteTimer = null
    this.loadingState = LOADING_STATE_INITIAL
    this._homePersonDetails = {}
    this._homePersonFetchingId = null
    this._showShortcuts = false
    this._shortcutPressed = ''
    this._firstRunToken = ''
    this._loadingStrings = false
    this._reindexNeeded = false
    this._semanticIndexStale = false
    this._drawerOpen = false
    this._drawerReturnFocus = null
    this._navCollapsed = false
    this._metadataConfirmed = false
  }

  get canUseChat() {
    return (
      this.appState.permissions.canUseChat && this.appState.dbInfo?.server?.chat
    )
  }

  static get styles() {
    return [
      sharedStyles,
      css`
        :host {
          height: 100%;
        }

        main {
          padding: 0;
        }

        .page {
          display: none;
        }

        .page[active] {
          display: block;
        }

        #shell {
          /* Wider than the old 230px: the sidebar now carries a search field
             and an account card with an email address in it. */
          --grampsjs-drawer-width: 268px;
          display: flex;
          height: 100%;
        }

        /* Collapsed by the hamburger: wide enough for the row icons alone. */
        #shell.rail {
          --grampsjs-drawer-width: 72px;
        }

        #app-drawer {
          box-sizing: border-box;
          flex: 0 0 var(--grampsjs-drawer-width);
          width: var(--grampsjs-drawer-width);
          height: 100%;
          overflow-x: hidden;
          overflow-y: auto;
          z-index: 6;
          border-right: 1px solid rgba(0, 0, 0, 0.12);
          background-color: var(--md-sys-color-surface);
        }

        #app-drawer:focus {
          outline: none;
        }

        /* On a small screen the sidebar is a sheet laid over the page instead:
           it slides in from the left above a dimmed scrim, and stays out of the
           tab order while it is closed. */
        #shell.modal #app-drawer {
          position: fixed;
          top: 0;
          left: 0;
          visibility: hidden;
          transform: translateX(-100%);
          box-shadow: 0 8px 10px -5px rgba(0, 0, 0, 0.2),
            0 16px 24px 2px rgba(0, 0, 0, 0.14),
            0 6px 30px 5px rgba(0, 0, 0, 0.12);
          transition: transform 200ms cubic-bezier(0.4, 0, 0.2, 1),
            visibility 0s linear 200ms;
        }

        #shell.modal.open #app-drawer {
          visibility: visible;
          transform: none;
          transition: transform 250ms cubic-bezier(0.4, 0, 0.2, 1),
            visibility 0s;
        }

        #scrim {
          display: none;
        }

        #shell.modal #scrim {
          display: block;
          position: fixed;
          inset: 0;
          z-index: 5;
          background-color: rgba(0, 0, 0, 0.32);
          opacity: 0;
          visibility: hidden;
          transition: opacity 200ms cubic-bezier(0.4, 0, 0.2, 1),
            visibility 0s linear 200ms;
        }

        #shell.modal.open #scrim {
          opacity: 1;
          visibility: visible;
          transition: opacity 250ms cubic-bezier(0.4, 0, 0.2, 1), visibility 0s;
        }

        @media (prefers-reduced-motion: reduce) {
          #shell.modal #app-drawer,
          #shell.modal.open #app-drawer,
          #shell.modal #scrim,
          #shell.modal.open #scrim {
            transition: none;
          }
        }

        /* The page scrolls in this box, so its scrollbar can be styled. The
           app bar overlays the top of this scrollport — hence scroll-padding-top,
           so anchors and scrollIntoView() do not land behind it. Positioned so
           that anything absolutely placed on a page is placed against the page
           rather than the window. */
        #app-content {
          position: relative;
          flex: 1;
          min-width: 0;
          height: 100%;
          box-sizing: border-box;
          overflow-y: auto;
          scroll-padding-top: var(--grampsjs-app-bar-height);
        }

        /* Firefox cannot inset a scrollbar track, so there the app bar overlaps
           the top of it; it draws no stepper arrows, so nothing is lost. The
           guard matters: setting scrollbar-color anywhere Chromium can see it
           switches that element to the native scrollbar and makes it ignore
           every ::-webkit-scrollbar rule below, arrows and inset included. */
        @supports not selector(::-webkit-scrollbar-thumb) {
          #app-content {
            scrollbar-color: var(--grampsjs-scrollbar-thumb-color) transparent;
          }
        }

        #app-content::-webkit-scrollbar {
          width: 12px;
        }

        /* The stepper arrows are the reason the track is inset at all: the top
           one sat behind the app bar, out of reach. They are absent on most
           platforms anyway, so drop them rather than shifting them down. */
        #app-content::-webkit-scrollbar-button {
          display: none;
        }

        /* Starts the scrollbar where the app bar ends. */
        #app-content::-webkit-scrollbar-track {
          margin-top: var(--grampsjs-app-bar-height);
          background: transparent;
        }

        #app-content::-webkit-scrollbar-thumb {
          border: 3px solid transparent;
          border-radius: 6px;
          background-color: var(--grampsjs-scrollbar-thumb-color);
          background-clip: content-box;
        }

        #app-content::-webkit-scrollbar-thumb:hover {
          background-color: var(--grampsjs-scrollbar-thumb-hover-color);
        }

        md-linear-progress {
          --md-linear-progress-active-indicator-color: var(
            --grampsjs-color-page-loading-progress
          );
        }

        #app-content md-linear-progress {
          position: sticky;
          top: var(--grampsjs-app-bar-height);
          z-index: 4;
          visibility: hidden;
        }

        #app-content md-linear-progress.active {
          visibility: visible;
        }

        #app-title:first-letter {
          text-transform: capitalize;
        }

        .center-xy {
          display: flex;
          justify-content: center;
          align-items: center;
          margin: 0 auto;
          height: var(--grampsjs-viewport-height);
        }

        .center-xy div {
          display: block;
          width: 20%;
          text-align: center;
        }

        .shortcut-content section {
          display: flex;
          flex-direction: row;
          gap: 24px;
        }

        .shortcut-content h4 {
          margin-top: 0.5em;
          font-weight: 400;
          font-size: 1em;
        }

        .shortcut-content dl {
          display: grid;
          grid-template-columns: max-content auto;
          row-gap: 6px;
          margin: 0.5em 0em;
        }

        .shortcut-content dt {
          grid-column-start: 1;
          margin-right: 1.2em;
          display: flex;
          align-items: center;
          gap: 4px;
        }

        .shortcut-content dt span {
          font-family: var(--grampsjs-mono-font-family);
          font-size: 13px;
          font-weight: 700;
          display: inline-block;
          min-width: 0.75em;
          padding: 4px 6px;
          text-align: center;
          border: 1px solid var(--grampsjs-border);
          color: var(--grampsjs-text-secondary);
          border-radius: 6px;
        }

        .shortcut-content dd {
          grid-column-start: 2;
          padding: 0;
          display: flex;
          align-items: center;
        }

        @media print {
          :host {
            height: auto !important;
            overflow: visible !important;
          }

          #shell {
            display: block;
            height: auto !important;
            overflow: visible !important;
          }

          #app-drawer,
          #scrim {
            display: none !important;
          }

          #app-content {
            height: auto !important;
            overflow: visible !important;
          }

          main {
            height: auto !important;
            overflow: visible !important;
          }

          grampsjs-main-menu,
          grampsjs-app-bar,
          grampsjs-tab-bar,
          grampsjs-dna-tab-bar,
          #app-content md-linear-progress {
            display: none !important;
          }
        }
      `,
    ]
  }

  render() {
    return html`
      ${this.renderContent()} ${this._renderKeyboardShortcuts()}
      <grampsjs-snackbar id="app-snackbar"></grampsjs-snackbar>
      ${this._reindexNeeded ? this._renderReindexSnackbar() : ''}
      ${this._semanticIndexStale ? this._renderSemanticStaleSnackbar() : ''}
      <grampsjs-undo-transaction
        .appState="${this.appState}"
      ></grampsjs-undo-transaction>
      <grampsjs-update-available>
        <grampsjs-snackbar
          open
          timeoutMs="-1"
          labelText="${this._('A new version of the app is available.')}"
        >
          <md-text-button slot="action">${this._('Refresh')}</md-text-button>
        </grampsjs-snackbar>
      </grampsjs-update-available>
      <grampsjs-object-preview
        .appState="${this.appState}"
      ></grampsjs-object-preview>
    `
  }

  // eslint-disable-next-line class-methods-use-this
  _renderReindexSnackbar() {
    return html`<grampsjs-snackbar
      id="reindex-snackbar"
      open
      timeoutMs="-1"
      labelText="${this._('The search index needs to be rebuilt.')}"
    >
      ${this.appState.permissions.canManageUsers
        ? html`
            <md-text-button slot="action" @click="${this._handleReindexButton}"
              >${this._('Settings')}</md-text-button
            >
          `
        : ''}
    </grampsjs-snackbar>`
  }

  _handleReindexButton(e) {
    fireEvent(this, 'nav', {path: 'settings/administration'})
    e.preventDefault()
    e.stopPropagation()
  }

  // eslint-disable-next-line class-methods-use-this
  _renderSemanticStaleSnackbar() {
    return html`<grampsjs-snackbar
      id="semantic-stale-snackbar"
      open
      timeoutMs="-1"
      labelText="${this._(
        'The semantic search index is out of date. A full reindex is required.'
      )}"
    >
      ${this.appState.permissions.canManageUsers
        ? html`
            <md-text-button slot="action" @click="${this._handleReindexButton}"
              >${this._('Settings')}</md-text-button
            >
          `
        : ''}
    </grampsjs-snackbar>`
  }

  _renderKeyboardShortcuts() {
    return html`
      <md-dialog
        quick
        style="max-height: 90vh; max-width: 90vw;"
        ?open="${this._showShortcuts}"
        @cancel="${() => {
          this._showShortcuts = false
        }}"
        @close="${() => {
          this._showShortcuts = false
        }}"
      >
        <div slot="headline">${this._('Keyboard Shortcuts')}</div>
        <div slot="content" class="shortcut-content">
          <section>
            <div>
              <h4>${this._('Global')}</h4>
              <dl>
                <dt><span>?</span></dt>
                <dd>${this._('Show this dialog')}</dd>
                <dt><span>s</span></dt>
                <dd>${this._('Search')}</dd>
                <dt><span>e</span></dt>
                <dd>${this._('Edit')}</dd>
              </dl>
            </div>
            <div>
              <h4>${this._('Navigation')}</h4>
              <dl>
                <dt><span>g</span> <span>h</span></dt>
                <dd>${this._('Home')}</dd>
                <dt><span>g</span> <span>b</span></dt>
                <dd>${this._('Blog')}</dd>
                <dt><span>g</span> <span>c</span></dt>
                <dd>${this._('Family Tree')}</dd>
                <dt><span>g</span> <span>t</span></dt>
                <dd>${this._('Timeline')}</dd>
                <dt><span>g</span> <span>m</span></dt>
                <dd>${this._('Map')}</dd>
                ${this.appState.frontendConfig.hideDNALink
                  ? ''
                  : html`<dt><span>g</span> <span>d</span></dt>
                      <dd>${this._('DNA')}</dd>`}
                <dt><span>g</span> <span>l</span></dt>
                <dd>${this._('Lists')}</dd>
                <dt><span>g</span> <span>i</span></dt>
                <dd>${this._('Media')}</dd>
                ${this.canUseChat
                  ? html`<dt><span>g</span> <span>a</span></dt>
                      <dd>${this._('Assistant')}</dd>`
                  : ''}
                <dt><span>g</span> <span>r</span></dt>
                <dd>${this._('History')}</dd>
                <dt><span>g</span> <span>f</span></dt>
                <dd>${this._('_Bookmarks')}</dd>
                <dt><span>g</span> <span>j</span></dt>
                <dd>${this._('Tasks')}</dd>
                <dt><span>g</span> <span>e</span></dt>
                <dd>${this._('Export')}</dd>
                <dt><span>g</span> <span>s</span></dt>
                <dd>${this._('Settings')}</dd>
              </dl>
            </div>
            <div>
              <h4>${this._('New')}</h4>
              <dl>
                <dt><span>n</span> <span>p</span></dt>
                <dd>${this._('Person')}</dd>
                <dt><span>n</span> <span>f</span></dt>
                <dd>${this._('Family')}</dd>
                <dt><span>n</span> <span>e</span></dt>
                <dd>${this._('Event')}</dd>
                <dt><span>n</span> <span>l</span></dt>
                <dd>${this._('Place')}</dd>
                <dt><span>n</span> <span>s</span></dt>
                <dd>${this._('Source')}</dd>
                <dt><span>n</span> <span>c</span></dt>
                <dd>${this._('Citation')}</dd>
                <dt><span>n</span> <span>r</span></dt>
                <dd>${this._('Repository')}</dd>
                <dt><span>n</span> <span>n</span></dt>
                <dd>${this._('Note')}</dd>
                <dt><span>n</span> <span>m</span></dt>
                <dd>${this._('Media Object')}</dd>
                <dt><span>n</span> <span>t</span></dt>
                <dd>${this._('Task')}</dd>
              </dl>
            </div>
          </section>
        </div>
      </md-dialog>
    `
  }

  // eslint-disable-next-line class-methods-use-this
  _renderInitial() {
    return html`<div class="center-xy">
      <div>
        <md-linear-progress indeterminate></md-linear-progress>
      </div>
    </div> `
  }

  _renderNoConn() {
    return html`<div class="center-xy">
      <div>
        ${this._('No connection')}<br /><br />
        <md-filled-button @click=${this._handleReload}
          >${this._('Reload')}</md-filled-button
        >
      </div>
    </div> `
  }

  _renderSchemaMismatch() {
    return html`<grampsjs-upgrade-db
      .appState="${this.appState}"
      @dbupgrade:complete="${this._handleDbUpgradeComplete}"
    ></grampsjs-upgrade-db>`
  }

  _renderLogin() {
    return html`
      <grampsjs-login
        .appState="${this.appState}"
        tree="${this.appState.path.pageId}"
      ></grampsjs-login>
    `
  }

  _renderRegister() {
    return html`
      <grampsjs-form-register
        .appState="${this.appState}"
        tree="${this.appState.path.pageId}"
      ></grampsjs-form-register>
    `
  }

  _renderFirstRun() {
    return html`
      <grampsjs-first-run
        .appState="${this.appState}"
        token="${this._firstRunToken}"
        @firstrun:done="${this._firstRunDone}"
      ></grampsjs-first-run>
    `
  }

  _renderCreateTree() {
    return html`
      <grampsjs-create-tree
        .appState="${this.appState}"
        @tree:created="${this._handleTreeCreated}"
      ></grampsjs-create-tree>
    `
  }

  _renderNoTreeWait() {
    return html`<div class="center-xy">
      <div>
        ${this._('Waiting for an administrator to set up your family tree.')}
        <br /><br />
        <md-filled-button @click=${() => this.appState.signout()}>
          <grampsjs-icon
            slot="icon"
            .path="${mdiLogout}"
            color="var(--md-filled-button-label-text-color, var(--md-sys-color-on-primary))"
          ></grampsjs-icon>
          ${this._('Log out')}
        </md-filled-button>
      </div>
    </div>`
  }

  // Turn a selectPreReadyView() decision into navigation side-effects + render.
  _renderPreReadyView(decision) {
    if (decision.redirect) {
      window.location.href = decision.redirect
    }
    if (decision.navigateTo) {
      window.history.pushState({}, '', decision.navigateTo)
    }
    switch (decision.view) {
      case 'initial':
        return this._renderInitial()
      case 'noconn':
        return this._renderNoConn()
      case 'register':
        return this._renderRegister()
      case 'login':
        return this._renderLogin()
      case 'firstrun':
        return this._renderFirstRun()
      case 'create-tree':
        return this._renderCreateTree()
      case 'no-tree-wait':
        return this._renderNoTreeWait()
      default:
        return html``
    }
  }

  renderContent() {
    const decision = selectPreReadyView(this.loadingState, {
      page: this.appState.path.page,
      permissions: this.appState.permissions,
      frontendConfig: this.appState.frontendConfig,
    })
    if (decision.view !== 'continue') {
      return this._renderPreReadyView(decision)
    }
    if (!this.appState.settings.lang) {
      // this can only happen if the user has not set the language
      // AND the browser's language was not detected for some reason.
      // In that case, we fall back to English.
      this.appState.updateSettings({
        lang: 'en',
      })
    }
    if (this.loadingState === LOADING_STATE_DB_SCHEMA_MISMATCH) {
      return this._renderSchemaMismatch()
    }
    if (this.appState.path.page === 'login' && this._metadataConfirmed) {
      window.history.pushState({}, '', '')
      this._updateAppState({path: {page: 'home', pageId: '', pageId2: ''}})
    }
    if (this.appState.path.page === 'settings' && !this.appState.path.pageId) {
      // needed for backwards compatibility
      window.history.pushState({}, '', 'settings/user')
      this._updateAppState({
        path: {page: 'settings', pageId: 'user', pageId2: ''},
      })
    }
    if (
      this.appState.settings.lang &&
      !this._backendStringsLoaded() &&
      !this._loadingStrings &&
      'gramps_webapi' in (this.appState.dbInfo ?? {})
    ) {
      this._loadStrings(grampsStrings, this.appState.settings.lang)
    }
    return html`
      <div
        id="shell"
        class="${classMap({
          rail: this._railed,
          modal: this._modalDrawer,
          open: this._drawerOpen,
        })}"
      >
        <aside
          id="app-drawer"
          tabindex="-1"
          @keydown="${this._handleDrawerKeydown}"
        >
          <grampsjs-main-menu
            .appState="${this.appState}"
            ?collapsed="${this._railed}"
          ></grampsjs-main-menu>
        </aside>
        <div id="scrim" aria-hidden="true" @click="${this._closeDrawer}"></div>
        <div id="app-content">
          <grampsjs-app-bar
            .appState="${this.appState}"
            ?saving="${this._saving}"
            ?saveComplete="${this._saveComplete}"
          ></grampsjs-app-bar>
          <md-linear-progress
            ?indeterminate="${this.progress}"
            class="${this.progress ? 'active' : ''}"
          ></md-linear-progress>

          <main ?inert="${this._modalDrawer && this._drawerOpen}">
            <grampsjs-tab-bar .appState="${this.appState}"></grampsjs-tab-bar>
            <grampsjs-dna-tab-bar
              .appState="${this.appState}"
            ></grampsjs-dna-tab-bar>
            <grampsjs-pages
              .appState="${this.appState}"
              .dbInfo="${this.appState.dbInfo}"
              .homePersonDetails=${this._homePersonDetails}
              .settings="${this.appState.settings}"
              .page="${this.appState.path.page}"
              .pageId="${this.appState.path.pageId}"
              .pageId2="${this.appState.path.pageId2}"
            >
            </grampsjs-pages>
          </main>
        </div>
      </div>
    `
  }

  // Whether the sidebar is currently the icons-only rail. Never on small
  // screens: there the drawer is a modal overlay, so the hamburger opens and
  // closes it outright instead.
  get _railed() {
    return this._navCollapsed && this.appState.screenSize !== 'small'
  }

  // On a small screen the sidebar is a sheet over the page rather than a column
  // beside it.
  get _modalDrawer() {
    return this.appState.screenSize === 'small'
  }

  _toggleDrawer() {
    if (!this._modalDrawer) {
      this._navCollapsed = !this._navCollapsed
      return
    }
    if (this._drawerOpen) {
      this._closeDrawer()
    } else {
      this._openDrawer()
    }
  }

  _openDrawer() {
    this._drawerReturnFocus = deepActiveElement()
    this._drawerOpen = true
  }

  _closeDrawer() {
    this._drawerOpen = false
  }

  _handleDrawerKeydown(event) {
    if (event.key === 'Escape' && this._modalDrawer && this._drawerOpen) {
      this._closeDrawer()
    }
  }

  // The sheet takes focus when it opens, so Tab walks its rows, and hands it
  // back to whatever opened it when it closes.
  _handleDrawerFocus(wasOpen) {
    if (this._drawerOpen) {
      this.shadowRoot.getElementById('app-drawer')?.focus()
    } else if (wasOpen) {
      this._drawerReturnFocus?.focus?.()
      this._drawerReturnFocus = null
    }
  }

  _handleReload() {
    this._metadataConfirmed = false
    this.loadingState = LOADING_STATE_INITIAL
    this._loadDbInfo()
  }

  // eslint-disable-next-line class-methods-use-this
  _firstRunDone() {
    document.location.href = '/'
  }

  _handleTreeCreated() {
    this.loadingState = LOADING_STATE_INITIAL
    this._loadDbInfo()
  }

  connectedCallback() {
    super.connectedCallback()

    // Clean up old editor drafts (older than 7 days)
    cleanOldDrafts()

    window.addEventListener('storage', event => this._handleStorage(event))
    window.addEventListener('settings:changed', () => this._handleSettings())
    window.addEventListener('treeconfig:changed', () =>
      this._handleTreeConfig()
    )
    window.addEventListener(
      'requests:changed',
      this._handleRequestsChanged.bind(this)
    )
    window.addEventListener('db:changed', () => this._loadDbInfo(false))
    window.addEventListener('tree:missing', () => {
      this.loadingState = LOADING_STATE_NO_TREE
    })
    this.addEventListener('drawer:toggle', this._toggleDrawer)
    window.addEventListener('keydown', event => this._handleKey(event))
    window.addEventListener('shortcuts:show', event =>
      this._handleShowShortcuts(event)
    )
    document.addEventListener('visibilitychange', () =>
      this._handleVisibilityChange()
    )
    window.addEventListener('online', () => this._handleOnline())
    window.addEventListener('token:refresh', () => this._handleRefresh(true))

    if (window.location.pathname.includes('/oidc/complete')) {
      return
    }

    if (this.appState.auth.refreshToken) {
      this.loadingState = LOADING_STATE_READY
      this.progress = true
    }

    this._loadDbInfo()

    const browserLang = getBrowserLanguage()
    if (browserLang && !this.appState.settings.lang) {
      this.appState.updateSettings({lang: browserLang})
      this._loadFrontendStrings(browserLang)
    } else if (this.appState.settings.lang) {
      this._loadFrontendStrings(this.appState.settings.lang)
    }

    this._applyColorScheme()
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    mediaQuery.addEventListener('change', () => this._applyColorScheme())
  }

  _applyColorScheme() {
    const treeConfig = getTreeConfig()
    try {
      applyScheme(
        treeConfig[TREE_CONFIG_PRIMARY_COLOR] || DEFAULT_PRIMARY,
        this.appState.settings.theme
      )
    } catch {
      applyScheme(DEFAULT_PRIMARY, this.appState.settings.theme)
    }
  }

  firstUpdated() {
    installRouter(location =>
      this._loadPage(decodeURIComponent(location.pathname))
    )
    installMediaQueryWatcher('(max-width: 991px)', matches => {
      if (matches && this.appState.screenSize !== 'small') {
        this._updateAppState({screenSize: 'small'})
      }
    })
    installMediaQueryWatcher(
      '(min-width: 992px) and (max-width: 1199px)',
      matches => {
        if (matches && this.appState.screenSize !== 'medium') {
          this._updateAppState({screenSize: 'medium'})
        }
      }
    )
    installMediaQueryWatcher('(min-width: 1200px)', matches => {
      if (matches && this.appState.screenSize !== 'large') {
        this._updateAppState({screenSize: 'large'})
      }
    })
    this.addEventListener('nav', this._handleNav.bind(this))
    this.addEventListener('grampsjs:error', this._handleError.bind(this))
    this.addEventListener(
      'grampsjs:notification',
      this._handleNotification.bind(this)
    )
    window.addEventListener('user:loggedout', this._handleLogout.bind(this))
  }

  async _loadFrontendStrings(lang) {
    const additionalStrings = await getFrontendStrings(lang)
    const strings = {...this.appState.i18n.strings, ...additionalStrings}
    this._updateAppState({i18n: {strings, lang}})
  }

  _loadDbInfo(setReady = true) {
    this.appState.apiGet('/api/metadata/').then(data => {
      if ('error' in data) {
        if (data.error === 'Network error') {
          this.loadingState = LOADING_STATE_UNAUTHORIZED_NOCONNECTION
        } else {
          this._fetchOnboardingToken()
        }
        return
      }
      if ('data' in data) {
        this._updateAppState({dbInfo: data.data})
        this._checkSearch()
        this._checkApiVersion()
        if (this.appState.dbInfo?.locale?.language !== undefined) {
          this.appState.updateSettings({
            serverLang: this.appState.dbInfo.locale.language,
          })
        }
        if (!this._checkDbSchema()) {
          this.setPermissions()
          return
        }
        if (!getTreeId()) {
          this.setPermissions()
          this.loadingState = LOADING_STATE_NO_TREE
          return
        }
        if (setReady) {
          this._setReady()
        }
        // appState was built before sign-in, when the access token — and with
        // it the tree and the user whose settings bucket to read — did not
        // exist yet. Re-read it now that both are known, or a signed-in user's
        // home person stays invisible until they set it again.
        this._handleSettings()
        this._loadHomePersonInfo()
      }
    })
  }

  _checkApiVersion() {
    const apiVersion = this.appState.dbInfo?.gramps_webapi?.version
    if (!apiVersion) {
      return
    }
    const [major, minor, patch] = MINIMUM_API_VERSION.split('.').map(Number)
    if (!apiVersionAtLeast(this.appState.dbInfo, major, minor, patch)) {
      this._showError(`${this._('outdated backend')} (${apiVersion})`)
    }
  }

  _checkSearch() {
    const searchVersion = this.appState.dbInfo?.search?.sifts?.version
    if (searchVersion === undefined) {
      window._oldSearchBackend = true
      return
    }
    window._oldSearchBackend = false
    const searchCount = this.appState.dbInfo?.search?.sifts?.count ?? 0
    const objCounts = this.appState.dbInfo?.object_counts ?? {}
    const objCount = Object.values(objCounts).reduce(
      (sum, value) => sum + value,
      0
    )
    if (searchCount === 0 && objCount > 0) {
      this._reindexNeeded = true
    } else {
      this._reindexNeeded = false
    }
    // Check if the semantic search index is stale due to a model change
    const semanticSearch = this.appState.dbInfo?.server?.semantic_search
    if (semanticSearch) {
      this._semanticIndexStale =
        this.appState.dbInfo?.search?.sifts?.semantic_index_stale === true
    } else {
      this._semanticIndexStale = false
    }
  }

  _checkDbSchema() {
    if (this.appState.dbInfo?.database?.actual_schema) {
      const actualSchema = parseInt(
        this.appState.dbInfo.database.actual_schema,
        10
      )
      const requiredSchema = parseInt(
        this.appState.dbInfo.database.schema.split('.')[0],
        10
      )
      if (actualSchema < requiredSchema) {
        this.loadingState = LOADING_STATE_DB_SCHEMA_MISMATCH
        return false
      }
    }
    return true
  }

  _fetchOnboardingToken() {
    const hasTree =
      this.appState.path.page === 'firstrun' && this.appState.path.pageId
    const url = '/api/token/create_owner/'
    const payload = hasTree ? {tree: this.appState.path.pageId} : {}
    this.appState
      .apiPost(url, payload, {
        dbChanged: false,
        saving: false,
        skipAuth: true,
      })
      .then(data => {
        if (!('error' in data) && data?.data?.access_token) {
          this.loadingState = LOADING_STATE_NO_OWNER
          this._firstRunToken = data?.data?.access_token
        } else {
          this.loadingState = LOADING_STATE_UNAUTHORIZED
        }
      })
  }

  _loadHomePersonInfo() {
    const grampsId = this.appState.settings.homePerson
    if (!grampsId || grampsId === this._homePersonFetchingId) {
      return
    }
    this._homePersonFetchingId = grampsId
    this.appState
      .apiGet(
        `/api/people/?gramps_id=${grampsId}&profile=self&extend=media_list`
      )
      .then(data => {
        if (grampsId !== this._homePersonFetchingId) {
          return
        }
        this._homePersonFetchingId = null
        if ('data' in data) {
          ;[this._homePersonDetails] = data.data
        } else if ('error' in data) {
          this._showError(data.error)
        }
      })
  }

  _setReady() {
    this._metadataConfirmed = true
    this.loadingState = LOADING_STATE_READY
    this.progress = false
    this.setPermissions()
    this._loadTreeConfig()
    this.appState.loadActiveTasks()
  }

  _loadTreeConfig() {
    this.appState.apiGet('/api/trees/-/config').then(data => {
      if ('data' in data) {
        this.appState.cacheTreeConfig(data.data)
      }
    })
  }

  _loadPage(path) {
    this._disableEditMode()

    if (path.includes('/oidc/callback')) {
      handleOIDCCallback(msg => this._showError(msg))
      return
    }

    if (path.includes('/oidc/complete')) {
      handleOIDCComplete(msg => this._showError(msg))
      return
    }

    if (path === '/' || path === `${BASE_DIR}/`) {
      this._updateAppState({path: {page: 'home', pageId: '', pageId2: ''}})
    } else if (BASE_DIR === '') {
      const pathId = path.slice(1)
      const page = pathId.split('/')[0]
      const pageId = pathId.split('/')[1]
      const pageId2 = pathId.split('/')[2]
      this._updateAppState({
        path: {page, pageId: pageId ?? '', pageId2: pageId2 ?? ''},
      })
    } else if (path.split('/')[0] === BASE_DIR.split('/')[0]) {
      const pathId = path.slice(1)
      const page = pathId.split('/')[1]
      const pageId = pathId.split('/')[2]
      const pageId2 = pathId.split('/')[3]
      this._updateAppState({
        path: {page, pageId: pageId ?? '', pageId2: pageId2 ?? ''},
      })
    }

    if (this.appState.screenSize === 'small') {
      this._closeDrawer()
    }
  }

  _updateTitle() {
    const {page, pageId} = this.appState.path
    const suffix =
      this.appState.treeConfig?.[TREE_CONFIG_APP_TITLE] ||
      this.appState.dbInfo?.database?.name ||
      getAppName()
    if (OBJECT_PAGES.has(page) && pageId) {
      document.title = `${pageId} · ${suffix}`
      return
    }
    const pageTitle = PAGE_TITLES[page]
    if (pageTitle) {
      document.title = `${this._(pageTitle)} · ${suffix}`
    } else {
      document.title = suffix
    }
  }

  _handleRequestsChanged(e) {
    this.progress = e.detail.activeGet > 0
    const wasSaving = this._saving
    this._saving = e.detail.activeSave > 0
    if (wasSaving && !this._saving && e.detail.lastSaveSucceeded) {
      this._saveComplete = true
      clearTimeout(this._saveCompleteTimer)
      this._saveCompleteTimer = setTimeout(() => {
        this._saveComplete = false
      }, 3000)
    } else if (this._saving) {
      clearTimeout(this._saveCompleteTimer)
      this._saveComplete = false
    }
  }

  _handleTab(page) {
    if (page !== this.appState.path.page) {
      const href = `${BASE_DIR}/${page}`
      this._loadPage(href)
      window.history.pushState({}, '', href)
      this._disableEditMode()
    }
  }

  _handleNav(e) {
    const {path} = e.detail
    const page = path.split('/')[0]
    const pageId = path.split('/')[1]
    const pageId2 = path.split('/')[2]
    const appPath = this.appState.path
    if (
      page !== appPath.page ||
      pageId !== appPath.pageId ||
      pageId2 !== appPath.pageId2
    ) {
      const href = `${BASE_DIR}/${path}`
      this._loadPage(href)
      window.history.pushState({}, '', href)
      this._disableEditMode()
    }
  }

  _disableEditMode() {
    fireEvent(this, 'edit-mode:off', {})
  }

  _handleError(e) {
    const {message, silent = false, source = 'api', detail = {}} = e.detail
    this.appState.addNotification({type: 'error', message, source, detail})
    if (!silent) {
      this._showMessage(`${this._('Error')}: ${message}`)
    }
  }

  _handleNotification(e) {
    const {message} = e.detail
    this._showMessage(message)
  }

  _handleDbUpgradeComplete() {
    this._handleReload()
  }

  // eslint-disable-next-line class-methods-use-this
  _handleVisibilityChange() {
    if (document.visibilityState === 'visible') {
      this._handleRefresh()
    }
  }

  _handleShowShortcuts() {
    this._showShortcuts = true
  }

  // eslint-disable-next-line class-methods-use-this
  _handleOnline() {
    this._handleRefresh()
  }

  // eslint-disable-next-line class-methods-use-this
  async _handleRefresh(force = false) {
    await this.appState.refreshTokenIfNeeded(force)
    this.setPermissions()
  }

  willUpdate(changed) {
    // The sheet starts closed whenever the window crosses into or out of the
    // small layout, so it neither reopens by itself nor stays open behind a
    // layout that has no sheet.
    if (
      changed.has('appState') &&
      changed.get('appState')?.screenSize !== this.appState.screenSize
    ) {
      this._drawerOpen = false
    }
  }

  updated(changed) {
    if (changed.has('_drawerOpen')) {
      this._handleDrawerFocus(changed.get('_drawerOpen'))
    }
    if (
      changed.has('appState') &&
      this.loadingState > LOADING_STATE_UNAUTHORIZED_NOCONNECTION
    ) {
      if (
        this.appState.settings.lang &&
        this.appState.settings.lang !== this.appState.i18n.lang &&
        'gramps_webapi' in (this.appState.dbInfo ?? {})
      ) {
        this._loadStrings(grampsStrings, this.appState.settings.lang)
      }
      // Re-run on any path change (covers _loadPage() and internal redirects)
      if (changed.get('appState')?.path !== this.appState.path) {
        this._updateTitle()
      }
      // Re-run whenever strings are replaced (frontend + backend load separately)
      if (
        changed.get('appState')?.i18n?.strings !== this.appState.i18n.strings
      ) {
        this._updateTitle()
      }
    }
  }

  _backendStringsLoaded() {
    // to find out if we have already fetched the translations
    // from the backend, we just check for the first string
    return Boolean(grampsStrings[0] in this.appState.i18n.strings)
  }

  async _loadStrings(strings, lang) {
    this._loadingStrings = true
    const apiVersion = this.appState.dbInfo?.gramps_webapi?.version
    const versionParam = apiVersion
      ? `?v=${encodeURIComponent(apiVersion)}`
      : ''
    const data = await this.appState.apiPost(
      `/api/translations/${lang}${versionParam}`,
      {strings},
      {dbChanged: false, saving: false}
    )
    let _strings
    if ('data' in data) {
      _strings = data.data.reduce(
        (obj, item) => Object.assign(obj, {[item.original]: item.translation}),
        {}
      )
      if (frontendLanguages.includes(lang)) {
        const additionalStrings = await getFrontendStrings(lang)
        _strings = Object.assign(additionalStrings, _strings)
      }
      this._updateAppState({i18n: {strings: _strings, lang}})
    }
    this._loadingStrings = false
    if ('error' in data) {
      this._showError(data.error)
    }
  }

  _showError(msg) {
    this._showMessage(`${this._('Error')}: ${msg}`)
  }

  _showMessage(msg) {
    const snackbar = this.shadowRoot.getElementById('app-snackbar')
    snackbar.labelText = msg
    snackbar.show()
  }

  _handleLogout(e) {
    this._metadataConfirmed = false
    // The tokens are already gone, so this re-reads the anonymous bucket and
    // drops the settings that belonged to the user who just left — otherwise
    // whoever signs in next inherits their home person and column choices.
    this._handleSettings()
    // On an OIDC logout the browser is about to leave for the identity
    // provider; showing the login view here would re-enter the OIDC flow
    // before that happens (#1325).
    if (!e?.detail?.redirecting) {
      this.loadingState = LOADING_STATE_UNAUTHORIZED
    }
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistration().then(reg => {
        if (reg?.active) reg.active.postMessage({type: 'CLEAR_MEDIA_CACHES'})
      })
    }
  }

  _handleStorage(e) {
    if (e?.key === 'grampsjs_tree_config') {
      this._handleTreeConfig()
    }
    this._handleSettings()
  }

  _handleTreeConfig() {
    this._updateAppState({treeConfig: getTreeConfig()})
    this._updateTitle()
    this._applyColorScheme()
  }

  _handleSettings() {
    this._updateAppState({settings: getSettings()})
    const grampsId = this.appState.settings?.homePerson
    if (!grampsId) {
      // Either the setting was cleared or a different user signed in and has
      // no home person of their own — drop the details rather than keep showing
      // relationships to the previous user's home person.
      this._forgetHomePerson()
    } else if (grampsId !== this._homePersonDetails.gramps_id) {
      this._loadHomePersonInfo()
    }
  }

  _forgetHomePerson() {
    this._homePersonDetails = {}
    this._homePersonFetchingId = null
  }

  _handleKey(e) {
    const target = e.composedPath()[0]
    if (
      ['input', 'textarea', 'select', 'option', 'md-dialog', 'dialog'].includes(
        target.tagName.toLowerCase()
      ) ||
      target.getAttribute('contenteditable')
    ) {
      return
    }
    if (
      e
        .composedPath()
        .some(el =>
          ['md-filled-select', 'md-outlined-select'].includes(
            el.tagName?.toLowerCase()
          )
        )
    ) {
      return
    }
    if (this._showShortcuts) {
      this._showShortcuts = false
    }
    if (this._shortcutPressed === 'g') {
      if (e.key === 'h') {
        fireEvent(this, 'nav', {path: ''})
      } else if (e.key === 'b') {
        fireEvent(this, 'nav', {path: 'blog'})
      } else if (e.key === 'l') {
        fireEvent(this, 'nav', {path: 'people'})
      } else if (e.key === 'm') {
        fireEvent(this, 'nav', {path: 'map'})
      } else if (e.key === 'c') {
        fireEvent(this, 'nav', {path: 'tree'})
      } else if (e.key === 'r') {
        fireEvent(this, 'nav', {path: 'recent'})
      } else if (e.key === 'f') {
        fireEvent(this, 'nav', {path: 'bookmarks'})
      } else if (e.key === 't') {
        fireEvent(this, 'nav', {path: 'timeline'})
      } else if (e.key === 'j') {
        fireEvent(this, 'nav', {path: 'tasks'})
      } else if (e.key === 'e') {
        fireEvent(this, 'nav', {path: 'export'})
      } else if (e.key === 'i') {
        fireEvent(this, 'nav', {path: 'medialist'})
      } else if (e.key === 'd') {
        if (!this.appState.frontendConfig.hideDNALink) {
          fireEvent(this, 'nav', {path: 'dna-matches'})
        }
      } else if (e.key === 'a') {
        if (this.canUseChat) {
          fireEvent(this, 'nav', {path: 'chat'})
        }
      } else if (e.key === 's') {
        fireEvent(this, 'nav', {path: 'settings'})
      }
      this._shortcutPressed = ''
    } else if (this._shortcutPressed === 'n') {
      if (e.key === 'p') {
        fireEvent(this, 'nav', {path: 'new_person'})
      } else if (e.key === 'f') {
        fireEvent(this, 'nav', {path: 'new_family'})
      } else if (e.key === 'e') {
        fireEvent(this, 'nav', {path: 'new_event'})
      } else if (e.key === 'l') {
        fireEvent(this, 'nav', {path: 'new_place'})
      } else if (e.key === 's') {
        fireEvent(this, 'nav', {path: 'new_source'})
      } else if (e.key === 'c') {
        fireEvent(this, 'nav', {path: 'new_citation'})
      } else if (e.key === 'r') {
        fireEvent(this, 'nav', {path: 'new_repository'})
      } else if (e.key === 'n') {
        fireEvent(this, 'nav', {path: 'new_note'})
      } else if (e.key === 'm') {
        fireEvent(this, 'nav', {path: 'new_media'})
      } else if (e.key === 't') {
        fireEvent(this, 'nav', {path: 'new_task'})
      }
      this._shortcutPressed = ''
    } else if (e.key === 'g') {
      this._shortcutPressed = 'g'
    } else if (e.key === 'n') {
      this._shortcutPressed = 'n'
    } else if (e.key === 's') {
      fireEvent(this, 'nav', {path: 'search'})
    } else if (e.key === 'e') {
      fireEvent(this, 'edit-mode:toggle')
    } else if (e.key === '?') {
      this._showShortcuts = true
    } else {
      return
    }
    e.preventDefault()
    e.stopPropagation()
  }

  setPermissions() {
    this.appState = appStateUpdatePermissions(this.appState)
  }

  _(s) {
    let t = s
    if (t in this.appState.i18n.strings) {
      t = this.appState.i18n.strings[t]
    }
    t = t.replace('_', '')
    return t
  }

  _updateAppState(obj) {
    this.appState = {...this.appState, ...obj}
  }
}
