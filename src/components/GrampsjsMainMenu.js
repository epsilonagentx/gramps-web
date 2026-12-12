/*
The sidebar: search, navigation, and the account card at the foot.

Modelled on the Untitled UI "Dashboards 01" shell — navigation is a column of
rounded rows with the active one filled, and the account sits in a card pinned
to the bottom rather than behind an icon somewhere else. The hamburger in the app
bar collapses it to a rail: labels go, icons stay.

The rows are plain buttons rather than md-list-item or anchors. The Material list
item has no container-colour or container-shape token, so a filled, rounded
active row cannot be expressed through it. An anchor is no better: sharedStyles
paints `a:link` in the link colour and underlines `a:hover`, and both beat a
single class, so the rows would read blue and grow an underline; on top of that
Chrome prints the target URL in the status bar on hover. Navigation therefore
goes through the `nav` event the keyboard shortcuts already use. The cost is that
a row can no longer be middle-clicked into a new tab.
*/

import {html, css, LitElement} from 'lit'
import {classMap} from 'lit/directives/class-map.js'
import '@material/web/iconbutton/icon-button.js'

import {
  mdiAccount,
  mdiAccountMultiple,
  mdiArchive,
  mdiBookOpenVariant,
  mdiCalendar,
  mdiMapMarker,
  mdiTextBox,
  mdiFamilyTree,
  mdiCreation,
  mdiDna,
  mdiHome,
  mdiImage,
  mdiRss,
  mdiFormatListBulleted,
  mdiMap,
  mdiHistory,
  mdiBookmark,
  mdiFormatListChecks,
  mdiDownload,
  mdiFileExportOutline,
  mdiSourceCommit,
  mdiBell,
  mdiEyeOutline,
  mdiPulse,
  mdiNotebookOutline,
  mdiTimelineOutline,
  mdiMagnify,
  mdiHelpCircleOutline,
  mdiCogOutline,
  mdiLogout,
  mdiUnfoldMoreHorizontal,
  mdiPlus,
  mdiChevronRight,
} from '@mdi/js'
import './GrampsjsCommandMenu.js'
import {sharedStyles} from '../SharedStyles.js'
import {GrampsjsAppStateMixin} from '../mixins/GrampsjsAppStateMixin.js'
import {fireEvent} from '../util.js'
import './GrampsjsIcon.js'

const BASE_DIR = ''

// Pages that light up the "Lists" and "DNA" rows, which each stand for a group
// of pages rather than one.
const LIST_PAGES = [
  'people',
  'families',
  'events',
  'places',
  'citations',
  'sources',
  'repositories',
  'notes',
]
const DNA_PAGES = ['dna-matches', 'dna-chromosome', 'ydna']

// What the Add row offers. The fourth field is the keyboard shortcut, the 'n'
// chord handled in GrampsJs._handleKey and listed in its shortcuts dialog; the
// command menu shows it beside the entry. Blog posts have no shortcut.
const ADD_ITEMS = [
  ['Person', '/new_person', mdiAccount, ['n', 'p']],
  ['Family', '/new_family', mdiAccountMultiple, ['n', 'f']],
  ['Event', '/new_event', mdiCalendar, ['n', 'e']],
  ['Place', '/new_place', mdiMapMarker, ['n', 'l']],
  ['Source', '/new_source', mdiBookOpenVariant, ['n', 's']],
  ['Citation', '/new_citation', mdiBookmark, ['n', 'c']],
  ['Repository', '/new_repository', mdiArchive, ['n', 'r']],
  ['Note', '/new_note', mdiTextBox, ['n', 'n']],
  ['Media Object', '/new_media', mdiImage, ['n', 'm']],
  ['Task', '/new_task', mdiFormatListChecks, ['n', 't']],
  ['Blog Post', '/new_blog_post', mdiRss, []],
]

// The same entries in the shape the command menu takes.
const ADD_COMMANDS = ADD_ITEMS.map(([label, href, icon, keys]) => ({
  label,
  href: `${BASE_DIR}${href}`,
  icon,
  keys,
}))

// The destinations that used to be rows of their own and now sit inside the
// View / Activity / Notes menus. `keys` mirrors the existing g-prefixed
// shortcuts, so the menu doubles as the place you learn them.
const VIEW_ITEMS = [
  {
    label: 'Blog',
    href: '/blog',
    icon: mdiRss,
    pages: ['blog'],
    keys: ['g', 'b'],
  },
  {
    label: 'Family Tree',
    href: '/tree',
    icon: mdiFamilyTree,
    pages: ['tree'],
    keys: ['g', 'c'],
  },
  {
    label: 'Timeline',
    href: '/timeline',
    icon: mdiTimelineOutline,
    pages: ['timeline'],
    keys: ['g', 't'],
  },
  {label: 'Map', href: '/map', icon: mdiMap, pages: ['map'], keys: ['g', 'm']},
  {
    label: 'DNA',
    href: '/dna-matches',
    icon: mdiDna,
    pages: DNA_PAGES,
    keys: ['g', 'd'],
    show: el => !el.appState.frontendConfig.hideDNALink,
  },
  {
    label: 'Lists',
    href: '/people',
    icon: mdiFormatListBulleted,
    pages: LIST_PAGES,
    keys: ['g', 'l'],
  },
  {
    label: 'Media',
    href: '/medialist',
    icon: mdiImage,
    pages: ['medialist'],
    keys: ['g', 'i'],
  },
]

const ACTIVITY_ITEMS = [
  {
    label: 'History',
    href: '/recent',
    icon: mdiHistory,
    pages: ['recent'],
    keys: ['g', 'r'],
  },
  {
    label: '_Bookmarks',
    href: '/bookmarks',
    icon: mdiBookmark,
    pages: ['bookmarks'],
    keys: ['g', 'f'],
  },
  {
    label: 'Tasks',
    href: '/tasks',
    icon: mdiFormatListChecks,
    pages: ['tasks'],
    keys: ['g', 'j'],
  },
  {
    label: '_Reports',
    href: '/reports',
    icon: mdiFileExportOutline,
    pages: ['reports'],
  },
  {
    label: 'Export',
    href: '/export',
    icon: mdiDownload,
    pages: ['export'],
    keys: ['g', 'e'],
  },
]

const NOTES_ITEMS = [
  {
    label: 'Revisions',
    href: '/revisions',
    icon: mdiSourceCommit,
    pages: ['revisions'],
    show: el => el.appState.permissions.canViewPrivate,
  },
  {
    label: 'Notifications',
    href: '/notifications',
    icon: mdiBell,
    pages: ['notifications'],
    badge: el => el.unreadCount,
  },
]

// One entry per row, grouped as the dividers group them. `show` is evaluated
// against the element, so a row can depend on permissions or config.
//
// Three kinds of entry: a plain destination (href + pages), the Add row
// (`menu`), and a group that opens a command menu over its own children
// (`submenu`). A group row lights up when any child's page is current and
// carries the sum of its children's badges, so folding a destination away never
// hides where you are or that something is unread.
const NAV_GROUPS = [
  [
    {label: 'Home', href: '/', icon: mdiHome, pages: ['home']},
    // Not a destination: opens the same menu as the app bar's plus button.
    {
      label: 'Add',
      icon: mdiPlus,
      menu: true,
      show: el => el.appState.permissions.canAdd,
    },
    {label: 'View', icon: mdiEyeOutline, submenu: VIEW_ITEMS},
    {
      label: 'Assistant',
      href: '/chat',
      icon: mdiCreation,
      pages: ['chat'],
      show: el => el.canUseChat,
    },
  ],
  // Activity and Notes share a group: with Tasks moved inside Activity these
  // are one row each, and a divider between two single rows is just noise.
  [
    {label: 'Activity', icon: mdiPulse, submenu: ACTIVITY_ITEMS},
    {label: 'Notes', icon: mdiNotebookOutline, submenu: NOTES_ITEMS},
  ],
]

class GrampsjsMainMenu extends GrampsjsAppStateMixin(LitElement) {
  static get styles() {
    return [
      sharedStyles,
      css`
        :host {
          display: block;
          height: 100%;
        }

        /* The app bar is a band across the top of the window, so the sidebar
           starts below it. The offset is padding rather than a shorter column
           on purpose: the sidebar's own background then still paints behind the
           bar, which is translucent, instead of leaving the drawer's plain
           surface showing through in a different shade. */
        .sidebar {
          box-sizing: border-box;
          display: flex;
          flex-direction: column;
          height: 100%;
          padding: calc(var(--grampsjs-app-bar-height) + 14px) 0 12px;
          background-color: var(--grampsjs-sidebar-background-color);
        }

        /* Collapsed by the hamburger: the labels go, the icons stay. Every row
           keeps its height and hit area, so the column reads as the same
           navigation, only narrower. */
        :host([collapsed]) .row {
          justify-content: center;
          gap: 0;
          padding: 0;
        }

        :host([collapsed]) .row .label,
        :host([collapsed]) .row .chevron,
        :host([collapsed]) .row .unread-badge {
          display: none;
        }

        :host([collapsed]) .account {
          justify-content: center;
          padding: 8px 0;
          border: none;
        }

        /* The avatar takes over as the menu's trigger, so that logging out does
           not need the sidebar expanded again. */
        :host([collapsed]) .avatar-button {
          display: flex;
          padding: 0;
          border: none;
          background: none;
          cursor: pointer;
        }

        /* The navigation scrolls on its own so the account card stays put
           however long the list of rows gets. overflow-x is clipped rather than
           left to scroll: a row a few pixels too wide should ellipsize, not put
           a bar across the sidebar. */
        nav {
          flex: 1 1 auto;
          overflow-y: auto;
          overflow-x: hidden;
          padding: 0 12px;
        }

        /* Firefox only — see the note on the same guard in GrampsJs.js. */
        @supports not selector(::-webkit-scrollbar-thumb) {
          nav {
            scrollbar-color: var(--grampsjs-scrollbar-thumb-color) transparent;
            scrollbar-width: thin;
          }
        }

        nav::-webkit-scrollbar {
          width: 8px;
        }

        nav::-webkit-scrollbar-button {
          display: none;
        }

        nav::-webkit-scrollbar-track {
          background: transparent;
        }

        nav::-webkit-scrollbar-thumb {
          border: 2px solid transparent;
          border-radius: 4px;
          background-color: var(--grampsjs-scrollbar-thumb-color);
          background-clip: content-box;
        }

        .search {
          padding: 0 12px 14px;
        }

        .field {
          display: flex;
          align-items: center;
          gap: 8px;
          box-sizing: border-box;
          height: 38px;
          padding: 0 10px;
          border: 1px solid var(--grampsjs-sidebar-border-color);
          border-radius: 9px;
          background-color: var(--grampsjs-sidebar-field-background-color);
          transition: border-color 0.15s ease;
        }

        .field:focus-within {
          border-color: color-mix(
            in srgb,
            var(--md-sys-color-primary) 55%,
            transparent
          );
        }

        .field input {
          flex: 1 1 auto;
          min-width: 0;
          border: none;
          outline: none;
          background: none;
          font-family: var(--grampsjs-body-font-family);
          font-size: 14px;
          color: var(--md-sys-color-on-surface);
        }

        .field input::placeholder {
          color: var(--grampsjs-text-muted);
        }

        /* Mirrors the global shortcut that opens the search page. */
        kbd {
          flex: 0 0 auto;
          padding: 1px 5px;
          border: 1px solid var(--grampsjs-sidebar-border-color);
          border-radius: 4px;
          font-family: var(--grampsjs-mono-font-family);
          font-size: 11px;
          color: var(--grampsjs-text-muted);
        }

        .row {
          display: flex;
          align-items: center;
          gap: 10px;
          box-sizing: border-box;
          height: 40px;
          margin-bottom: 2px;
          padding: 0 10px;
          border-radius: 8px;
          color: var(--grampsjs-color-drawer-text);
          font-family: var(--grampsjs-body-font-family);
          font-size: 14.5px;
          font-weight: 450;
          text-decoration: none;
        }

        /* Every row is a button, so the browser's own button chrome has to come
           off before it reads as a navigation row. */
        button.row {
          width: 100%;
          border: none;
          background: none;
          text-align: left;
          cursor: pointer;
          -webkit-appearance: none;
          appearance: none;
        }

        .row:hover {
          background-color: var(--grampsjs-sidebar-item-hover-background-color);
        }

        .row.selected {
          background-color: var(
            --grampsjs-sidebar-item-active-background-color
          );
          color: var(--grampsjs-color-icon-selected);
          font-weight: 600;
        }

        .row .label {
          flex: 1 1 auto;
          overflow: hidden;
          white-space: nowrap;
          text-overflow: ellipsis;
        }

        /* A plain rule rather than md-divider: the divider element is full
           width, so insetting it with margins overflows the nav. */
        .rule {
          height: 1px;
          margin: 8px 10px;
          background-color: var(--grampsjs-sidebar-border-color);
        }

        .unread-badge {
          flex: 0 0 auto;
          min-width: 18px;
          height: 18px;
          padding: 0 5px;
          border-radius: 9px;
          background: var(--md-sys-color-error, #b00020);
          color: #fff;
          font-size: 11px;
          font-weight: 700;
          line-height: 18px;
          text-align: center;
          box-sizing: border-box;
        }

        .footer {
          flex: 0 0 auto;
          padding: 8px 12px 0;
        }

        .account {
          position: relative;
          display: flex;
          align-items: center;
          gap: 10px;
          margin-top: 8px;
          padding: 0;
          border: 1px solid var(--grampsjs-sidebar-border-color);
          border-radius: 12px;
        }

        /* The whole card opens the account menu. A button for the same reason
           the rows are — see the note at the top. */
        .account-button {
          display: flex;
          align-items: center;
          gap: 10px;
          width: 100%;
          padding: 8px;
          border: none;
          border-radius: 12px;
          background: none;
          font: inherit;
          color: inherit;
          text-align: left;
          cursor: pointer;
          -webkit-appearance: none;
          appearance: none;
        }

        .account-button:hover {
          background-color: var(--grampsjs-sidebar-item-hover-background-color);
        }

        .account .who {
          flex: 1 1 auto;
          min-width: 0;
        }

        .who .who-name,
        .who .who-mail {
          display: block;
        }

        .account-chevron {
          flex: 0 0 auto;
          --grampsjs-icon-size: 18px;
          color: var(--grampsjs-sidebar-icon-color);
        }

        .avatar {
          flex: 0 0 auto;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 34px;
          height: 34px;
          border-radius: 50%;
          background-color: color-mix(
            in srgb,
            var(--md-sys-color-primary) 22%,
            transparent
          );
          font-size: 13px;
          font-weight: 600;
          color: var(--md-sys-color-on-surface);
        }

        .who .who-name,
        .who .who-mail {
          overflow: hidden;
          white-space: nowrap;
          text-overflow: ellipsis;
        }

        .who .who-name {
          font-size: 13.5px;
          font-weight: 600;
          color: var(--md-sys-color-on-surface);
        }

        .who .who-mail {
          font-size: 12px;
          color: var(--grampsjs-text-muted);
        }
      `,
    ]
  }

  static get properties() {
    return {
      // Icons-only rail: set by the hamburger. Reflected so the :host([collapsed])
      // rules above apply.
      collapsed: {type: Boolean, reflect: true},
      unreadCount: {type: Number},
      _userInfo: {type: Object},
    }
  }

  constructor() {
    super()
    this.collapsed = false
    this.unreadCount = 0
    this._userInfo = {}
    this._boundHandleNotifications = this._handleNotificationsChanged.bind(this)
  }

  connectedCallback() {
    super.connectedCallback()
    const existing = this.appState?.getNotifications?.() ?? []
    this.unreadCount = existing.filter(n => n?.read === false).length
    window.addEventListener(
      'notifications:changed',
      this._boundHandleNotifications
    )
  }

  disconnectedCallback() {
    super.disconnectedCallback()
    window.removeEventListener(
      'notifications:changed',
      this._boundHandleNotifications
    )
  }

  firstUpdated() {
    this._fetchUserInfo()
  }

  // The card falls back to the username from the token if this fails, so a
  // failed read is not worth surfacing as an error.
  async _fetchUserInfo() {
    const data = await this.appState.apiGet('/api/users/-/')
    if ('data' in data) {
      this._userInfo = data.data
    }
  }

  _handleNotificationsChanged(e) {
    this.unreadCount = e.detail.unreadCount
  }

  get _userName() {
    return (
      this._userInfo?.full_name ||
      this._userInfo?.name ||
      this.appState.auth?.claims?.sub ||
      ''
    )
  }

  get _initials() {
    const name = this._userName
    if (!name) {
      return ''
    }
    return name
      .split(/\s+/)
      .slice(0, 2)
      .map(part => part[0].toUpperCase())
      .join('')
  }

  render() {
    return html`
      <div class="sidebar">
        ${this._renderSearch()}

        <nav>
          ${NAV_GROUPS.map(
            (group, index) => html`
              ${index > 0 ? html`<div class="rule"></div>` : ''}
              ${group.map(item => this._renderRow(item))}
            `
          )}
        </nav>

        <div class="footer">${this._renderAccount()}</div>
      </div>
    `
  }

  _renderSearch() {
    if (this.collapsed) {
      return html`
        <div class="search">
          <button
            class="row"
            role="link"
            title="${this._('Search')}"
            aria-label="${this._('Search')}"
            @click="${() => this._navigate('/search')}"
          >
            <grampsjs-icon
              path="${mdiMagnify}"
              color="var(--grampsjs-sidebar-icon-color)"
              height="20"
              width="20"
            ></grampsjs-icon>
          </button>
        </div>
      `
    }
    return html`
      <div class="search">
        <div class="field">
          <grampsjs-icon
            path="${mdiMagnify}"
            color="var(--grampsjs-text-muted)"
            height="18"
            width="18"
          ></grampsjs-icon>
          <input
            id="search"
            type="search"
            autocomplete="off"
            aria-label="${this._('Search')}"
            placeholder="${this._('Search')}"
            @keydown="${this._handleSearchKey}"
          />
          <kbd>S</kbd>
        </div>
      </div>
    `
  }

  _renderRow(item) {
    if (item.show && !item.show(this)) {
      return ''
    }
    if (item.menu) {
      return this._renderAddRow()
    }
    if (item.submenu) {
      return this._renderSubmenuRow(item)
    }
    const page = this.appState.path.page
    const selected = item.pages.includes(page)
    const badge = item.badge?.(this) ?? 0
    return html`
      <button
        class="row ${classMap({selected})}"
        role="link"
        title="${this.collapsed ? this._(item.label) : ''}"
        @click="${() => this._navigate(item.href)}"
      >
        <grampsjs-icon
          path="${item.icon}"
          color="${selected
            ? 'var(--grampsjs-color-icon-selected)'
            : 'var(--grampsjs-sidebar-icon-color)'}"
          height="20"
          width="20"
        ></grampsjs-icon>
        <span class="label">${this._(item.label)}</span>
        ${badge > 0 ? html`<span class="unread-badge">${badge}</span>` : ''}
      </button>
    `
  }

  // `nav` bubbles out of this shadow root to GrampsJs, which pushes the history
  // entry and closes the drawer if it is a modal one. The leading slash goes:
  // _handleNav() puts BASE_DIR and the slash back on.
  _navigate(href) {
    fireEvent(this, 'nav', {path: href.replace(/^\//, '')})
  }

  // A group row: same shape as the Add row, but its menu is built from the
  // group's own children and it reports their state. Children hidden by `show`
  // are dropped here, so a group whose entries are all forbidden — Notes for a
  // user who cannot see Revisions, say — never renders an empty menu.
  _renderSubmenuRow(item) {
    const children = item.submenu.filter(
      child => !child.show || child.show(this)
    )
    if (children.length === 0) {
      return ''
    }
    const page = this.appState.path.page
    const selected = children.some(child => child.pages?.includes(page))
    const badge = children.reduce(
      (total, child) => total + (child.badge?.(this) ?? 0),
      0
    )
    const id = `submenu-${item.label.toLowerCase()}`
    return html`
      <button
        class="row ${classMap({selected})}"
        id="button-${id}"
        aria-haspopup="menu"
        title="${this.collapsed ? this._(item.label) : ''}"
        @click="${() => this._toggleSubmenu(id)}"
      >
        <grampsjs-icon
          path="${item.icon}"
          color="${selected
            ? 'var(--grampsjs-color-icon-selected)'
            : 'var(--grampsjs-sidebar-icon-color)'}"
          height="20"
          width="20"
        ></grampsjs-icon>
        <span class="label">${this._(item.label)}</span>
        ${badge > 0 ? html`<span class="unread-badge">${badge}</span>` : ''}
        <grampsjs-icon
          class="chevron"
          path="${mdiChevronRight}"
          color="var(--grampsjs-sidebar-icon-color)"
          height="18"
          width="18"
        ></grampsjs-icon>
      </button>
      <grampsjs-command-menu
        id="menu-${id}"
        .appState="${this.appState}"
        .items="${children.map(child => ({
          label: child.label,
          href: `${BASE_DIR}${child.href}`,
          icon: child.icon,
          keys: child.keys ?? [],
        }))}"
      ></grampsjs-command-menu>
    `
  }

  _toggleSubmenu(id) {
    const menu = this.shadowRoot.getElementById(`menu-${id}`)
    if (menu.open) {
      menu.close()
    } else {
      menu.openAt(this.shadowRoot.getElementById(`button-${id}`))
    }
  }

  _renderAddRow() {
    return html`
      <button
        class="row"
        id="button-add"
        aria-haspopup="menu"
        title="${this.collapsed ? this._('Add') : ''}"
        @click="${this._toggleAddMenu}"
      >
        <grampsjs-icon
          path="${mdiPlus}"
          color="var(--grampsjs-sidebar-icon-color)"
          height="20"
          width="20"
        ></grampsjs-icon>
        <span class="label">${this._('Add')}</span>
        <grampsjs-icon
          class="chevron"
          path="${mdiChevronRight}"
          color="var(--grampsjs-sidebar-icon-color)"
          height="18"
          width="18"
        ></grampsjs-icon>
      </button>
      <grampsjs-command-menu
        id="menu-add"
        .appState="${this.appState}"
        .items="${ADD_COMMANDS}"
      ></grampsjs-command-menu>
    `
  }

  _toggleAddMenu() {
    const menu = this.shadowRoot.getElementById('menu-add')
    if (menu.open) {
      menu.close()
    } else {
      menu.openAt(this.shadowRoot.getElementById('button-add'))
    }
  }

  _renderAccount() {
    if (this.collapsed) {
      return html`
        <div class="account">
          <button
            class="avatar-button"
            id="button-account"
            aria-haspopup="menu"
            title="${this._userName}"
            aria-label="${this._('Account')}"
            @click="${this._toggleAccountMenu}"
          >
            <span class="avatar">${this._initials}</span>
          </button>
          ${this._renderAccountMenu()}
        </div>
      `
    }
    return html`
      <div class="account">
        <button
          class="account-button"
          id="button-account"
          aria-haspopup="menu"
          aria-label="${this._('Account')}"
          @click="${this._toggleAccountMenu}"
        >
          <span class="avatar">${this._initials}</span>
          <span class="who">
            <span class="who-name">${this._userName}</span>
            <span class="who-mail">${this._userInfo?.email || ''}</span>
          </span>
          <grampsjs-icon
            class="account-chevron"
            path="${mdiUnfoldMoreHorizontal}"
            color="currentColor"
          ></grampsjs-icon>
        </button>
        ${this._renderAccountMenu()}
      </div>
    `
  }

  // Built here rather than as a module constant because logging out needs the
  // element's appState. Log out is an action, not a destination, so it carries
  // `action` instead of `href` and `danger` for the colour it had as a
  // md-menu-item.
  get _accountCommands() {
    return [
      {
        label: 'Preferences',
        href: `${BASE_DIR}/settings/user`,
        icon: mdiCogOutline,
      },
      {label: 'Help', href: `${BASE_DIR}/help`, icon: mdiHelpCircleOutline},
      {
        label: 'Log out',
        icon: mdiLogout,
        danger: true,
        action: () => this.appState.signout(),
      },
    ]
  }

  _renderAccountMenu() {
    return html`
      <grampsjs-command-menu
        id="menu-account"
        .appState="${this.appState}"
        .items="${this._accountCommands}"
      ></grampsjs-command-menu>
    `
  }

  _toggleAccountMenu() {
    const menu = this.shadowRoot.getElementById('menu-account')
    if (menu.open) {
      menu.close()
    } else {
      menu.openAt(this.shadowRoot.getElementById('button-account'))
    }
  }

  // The search page renders its own field and owns the query; this one is a
  // launcher, so it hands the query over and clears itself.
  _handleSearchKey(event) {
    const input = event.target
    if (event.code === 'Escape') {
      input.value = ''
      input.blur()
      return
    }
    if (event.code !== 'Enter' || input.value.trim() === '') {
      return
    }
    fireEvent(this, 'nav', {path: 'search'})
    fireEvent(window, 'search:query', {query: input.value.trim()})
    input.value = ''
  }
}

window.customElements.define('grampsjs-main-menu', GrampsjsMainMenu)
