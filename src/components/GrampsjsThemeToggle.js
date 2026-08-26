/*
Light / Dark / System theme selector.

On wide screens the three modes are shown as a dense segmented control: a track
with the active mode on a raised chip. It is deliberately self-contained rather
than three loose icons, because it appears both on the pre-login screens, which
have no app bar, and in the top app bar, where it has to read as a group set
apart from the action icons.

On small screens there is no room for three buttons in the app bar, so it
collapses to a single button that opens a menu — the same pattern
grampsjs-settings-menu and grampsjs-add-menu already use.

The underlying setting is settings.theme ('light' | 'dark' | 'system'), which
is also what the Theme select in Settings -> User writes, so the two stay in
sync automatically.
*/

import {html, css, LitElement} from 'lit'
import {classMap} from 'lit/directives/class-map.js'
import '@material/web/iconbutton/icon-button.js'
import '@material/web/icon/icon'
import '@material/web/menu/menu'
import '@material/web/menu/menu-item'

import {mdiWeatherNight, mdiWeatherSunny, mdiMonitor} from '@mdi/js'

import {TREE_CONFIG_PRIMARY_COLOR, TREE_CONFIG_SECONDARY_COLOR} from '../api.js'
import {
  sharedStyles,
  appBarIconButtonStyles,
  shellMenuStyles,
} from '../SharedStyles.js'
import {GrampsjsAppStateMixin} from '../mixins/GrampsjsAppStateMixin.js'
import {applyScheme, DEFAULT_PRIMARY, DEFAULT_SECONDARY} from '../theme.js'
import {renderIconSvg} from '../icons.js'
import {clickKeyHandler} from '../util.js'
import './GrampsjsIcon.js'

// [setting value, icon, label key]. Label keys already exist in lang/en.json.
// A monitor reads as "follow the device" at any size; the split light/dark
// circle turns to mush at the 16px used by the boxed variant.
const MODES = [
  ['light', mdiWeatherSunny, 'Light'],
  ['dark', mdiWeatherNight, 'Dark'],
  ['system', mdiMonitor, 'System'],
]

class GrampsjsThemeToggle extends GrampsjsAppStateMixin(LitElement) {
  static get styles() {
    return [
      sharedStyles,
      appBarIconButtonStyles,
      shellMenuStyles,
      css`
        :host {
          display: inline-flex;
          align-items: center;
        }

        /* inline-flex rather than the default block: as a block this takes a
           line box, which is a fraction taller than the button inside it, and
           at the app bar's height that fraction is the difference between
           fitting and not. */
        .compact {
          display: inline-flex;
        }

        .group {
          display: inline-flex;
          align-items: center;
          gap: 2px;
          padding: 2px;
          border-radius: 9px;
          background-color: var(--grampsjs-theme-toggle-track-color);
        }

        .mode {
          display: inline-flex;
          border-radius: 7px;
        }

        .mode.selected {
          background-color: var(--grampsjs-theme-toggle-selected-color);
          box-shadow: var(--grampsjs-theme-toggle-selected-shadow);
        }

        .mode.selected md-icon-button {
          --grampsjs-icon-button-color: var(--md-sys-color-on-surface);
        }

        /* Unselected modes recede so the active one reads at a glance, but stay
           bright enough to be legible on the track. */
        .mode:not(.selected) md-icon-button {
          opacity: 0.8;
        }

        .mode:not(.selected) md-icon-button:hover {
          opacity: 1;
        }

        /* The control is a setting rather than an action, so it stays a little
           smaller than the icon buttons it sits next to in the app bar. The
           track's 2px of padding is part of the group's height, so this is
           sized to leave the whole group inside the bar. The collapsed form is
           one app bar icon among others, so it is left at the app bar size from
           appBarIconButtonStyles. */
        .mode md-icon-button {
          width: 22px;
          height: 22px;
          --md-icon-button-state-layer-width: 22px;
          --md-icon-button-state-layer-height: 22px;
          --md-icon-button-icon-size: 16px;
        }

        /* Label and icon sizes come from shellMenuStyles, so this menu and the
           sidebar's account menu stay the same size. */
        md-menu-item {
          --md-menu-item-one-line-container-height: 48px;
        }
      `,
    ]
  }

  static get properties() {
    return {
      // Renders the collapsed single-button + menu form instead of the group.
      compact: {type: Boolean},
    }
  }

  constructor() {
    super()
    this.compact = false
  }

  get _theme() {
    return this.appState.settings?.theme ?? 'system'
  }

  render() {
    return this.compact ? this._renderMenu() : this._renderGroup()
  }

  _renderGroup() {
    const current = this._theme
    return html`
      <div class="group" role="group" aria-label="${this._('Theme')}">
        ${MODES.map(([value, icon, label]) => {
          const selected = value === current
          return html`
            <span class="mode ${classMap({selected})}">
              <md-icon-button
                id="theme-${value}"
                touch-target="none"
                aria-label="${this._(label)}"
                aria-pressed="${selected ? 'true' : 'false'}"
                @click="${() => this._selectTheme(value)}"
              >
                <grampsjs-icon
                  path="${icon}"
                  color="currentColor"
                  height="16"
                  width="16"
                ></grampsjs-icon>
              </md-icon-button>
            </span>
          `
        })}
      </div>
    `
  }

  _renderMenu() {
    const current = this._theme
    const [, activeIcon] =
      MODES.find(([value]) => value === current) ?? MODES[2]
    return html`
      <div class="compact" style="position: relative;">
        <md-icon-button
          id="button-theme"
          touch-target="none"
          aria-label="${this._('Theme')}"
          @click="${this._toggleMenu}"
        >
          <grampsjs-icon
            path="${activeIcon}"
            color="currentColor"
          ></grampsjs-icon>
        </md-icon-button>
        <md-menu
          id="menu-theme"
          anchor="button-theme"
          anchor-corner="start-end"
          menu-corner="end-end"
        >
          ${MODES.map(
            ([value, icon, label]) => html`
              <md-menu-item
                @click="${() => this._selectTheme(value)}"
                @keydown="${clickKeyHandler}"
                aria-checked="${value === current ? 'true' : 'false'}"
              >
                <div slot="headline">${this._(label)}</div>
                <md-icon slot="start"
                  >${renderIconSvg(icon, 'var(--icon-color)')}</md-icon
                >
              </md-menu-item>
            `
          )}
        </md-menu>
      </div>
    `
  }

  _toggleMenu() {
    const menu = this.shadowRoot.getElementById('menu-theme')
    menu.open = !menu.open
  }

  _selectTheme(theme) {
    if (theme !== this._theme) {
      this.appState.updateSettings({theme})
      this._applyScheme(theme)
    }
    const menu = this.shadowRoot.getElementById('menu-theme')
    if (menu) {
      menu.open = false
    }
  }

  // Mirrors _handleThemeSelected in GrampsjsViewSettingsUser: fall back to the
  // default seeds if the tree config is unreadable, so a bad config cannot
  // leave the app with no scheme applied at all.
  _applyScheme(theme) {
    try {
      applyScheme(
        this.appState.treeConfig?.[TREE_CONFIG_PRIMARY_COLOR] ||
          DEFAULT_PRIMARY,
        this.appState.treeConfig?.[TREE_CONFIG_SECONDARY_COLOR] ||
          DEFAULT_SECONDARY,
        theme
      )
    } catch {
      applyScheme(DEFAULT_PRIMARY, DEFAULT_SECONDARY, theme)
    }
  }
}

window.customElements.define('grampsjs-theme-toggle', GrampsjsThemeToggle)

export {GrampsjsThemeToggle}
