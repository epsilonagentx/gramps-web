/*
The top app bar: the sidebar toggle, the theme selector, and in edit mode the
title of whatever is being edited along with its save and delete actions.

Add, the account menu and search all live in the sidebar, and the tree's name is
not shown at all — that a Gramps tree is a family tree needs no saying.

The bar is a frosted pane rather than a solid block — it is translucent and
blurs what is behind it, so page content stays visible scrolling underneath
while the title and icons remain readable over whatever passes below. Colours
come from the --grampsjs-top-app-bar-* tokens in global.css.

It is a viewport-fixed bar plus a spacer of the same height that holds the
content clear of it. The app scrolls inside its own container rather than the
window, so nothing here listens for window scroll.
*/

import {html, css, LitElement} from 'lit'
import {classMap} from 'lit/directives/class-map.js'
import '@material/web/iconbutton/icon-button.js'
import '@material/web/progress/circular-progress.js'
import {mdiCheck, mdiClose, mdiContentSave, mdiDelete, mdiMenu} from '@mdi/js'
import './GrampsjsIcon.js'
import '@material/web/dialog/dialog.js'
import '@material/web/button/text-button.js'

import './GrampsjsThemeToggle.js'
import './GrampsjsTooltip.js'

import {fireEvent} from '../util.js'
import {sharedStyles, appBarIconButtonStyles} from '../SharedStyles.js'
import {GrampsjsAppStateMixin} from '../mixins/GrampsjsAppStateMixin.js'

class GrampsjsAppBar extends GrampsjsAppStateMixin(LitElement) {
  static get styles() {
    return [
      sharedStyles,
      appBarIconButtonStyles,
      css`
        :host {
          display: block;
        }

        /* A band across the whole window, above the sidebar as well as the
           content. z-index clears the sidebar's own 6, so the bar stays on top
           of the sidebar — and of the modal drawer on small screens, which
           keeps the hamburger reachable to close it again. */
        header {
          position: fixed;
          top: 0;
          left: 0;
          z-index: 8;
          box-sizing: border-box;
          width: 100%;
          color: var(--grampsjs-top-app-bar-font-color);
          background-color: var(--grampsjs-top-app-bar-background-color);
          backdrop-filter: blur(18px) saturate(160%);
          -webkit-backdrop-filter: blur(18px) saturate(160%);
        }

        /* Without a blur, content scrolling behind the bar would show through
           unblurred and fight the title, so fall back to an opaque bar. */
        @supports not (
          (backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))
        ) {
          header {
            background-color: var(
              --grampsjs-top-app-bar-background-color-solid
            );
          }
        }

        /* Edit mode stays solid: it is a state the user should not be able to
           overlook, and the secondary colour carries that on its own. */
        header.edit {
          color: var(--md-sys-color-on-primary);
          background-color: var(--md-sys-color-primary);
          backdrop-filter: none;
          -webkit-backdrop-filter: none;
        }

        /* Done and Delete are labelled buttons on the solid bar: the
           bar's text colour, and a height that fits inside it. */
        header.edit md-text-button {
          --md-text-button-container-height: 26px;
          --md-text-button-label-text-color: var(--md-sys-color-on-primary);
          --md-text-button-icon-color: var(--md-sys-color-on-primary);
          --md-text-button-hover-label-text-color: var(
            --md-sys-color-on-primary
          );
          --md-text-button-focus-label-text-color: var(
            --md-sys-color-on-primary
          );
          --md-text-button-pressed-label-text-color: var(
            --md-sys-color-on-primary
          );
          --md-text-button-hover-icon-color: var(--md-sys-color-on-primary);
          --md-text-button-focus-icon-color: var(--md-sys-color-on-primary);
          --md-text-button-pressed-icon-color: var(--md-sys-color-on-primary);
          --md-text-button-hover-state-layer-color: var(
            --md-sys-color-on-primary
          );
          --md-text-button-pressed-state-layer-color: var(
            --md-sys-color-on-primary
          );
          --md-text-button-label-text-size: 14px;
          --md-text-button-leading-space: 10px;
          --md-text-button-trailing-space: 12px;
          --md-text-button-with-leading-icon-leading-space: 8px;
        }

        .row {
          display: flex;
          align-items: center;
          box-sizing: border-box;
          height: var(--grampsjs-app-bar-height);
          padding: 0 12px;
        }

        /* Keeps the page content clear of the fixed bar above it. */
        .spacer {
          height: var(--grampsjs-app-bar-height);
        }

        @media (max-width: 599px) {
          .row {
            padding: 0 4px;
          }
        }

        /* line-height is pinned rather than left at normal: the title only
           appears in edit mode, and its descenders would otherwise be what
           decides whether the bar can be this thin. */
        #app-title {
          flex: 1 1 auto;
          min-width: 0;
          padding: 0 8px;
          overflow: hidden;
          white-space: nowrap;
          text-overflow: ellipsis;
          font-family: var(--grampsjs-heading-font-family);
          font-size: 15px;
          font-weight: 550;
          line-height: 1;
        }

        .actions {
          flex: 0 0 auto;
          display: flex;
          align-items: center;
        }

        /* Stands in for an icon button, so it takes the same box. */
        .action-icon-wrapper {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: var(--grampsjs-app-bar-icon-button-size);
          height: var(--grampsjs-app-bar-icon-button-size);
        }

        .action-icon-wrapper md-circular-progress {
          --md-circular-progress-size: 18px;
          --md-circular-progress-active-indicator-width: 14;
          --md-circular-progress-active-indicator-color: var(
            --grampsjs-top-app-bar-font-color
          );
        }

        @keyframes save-complete {
          0% {
            opacity: 0;
          }
          25% {
            opacity: 1;
          }
          85% {
            opacity: 1;
          }
          100% {
            opacity: 0;
          }
        }

        .save-done-icon {
          animation: save-complete 3s ease-out forwards;
        }
      `,
    ]
  }

  static get properties() {
    return {
      editMode: {type: Boolean},
      editTitle: {type: String},
      editDialogContent: {type: String},
      saveButton: {type: Boolean},
      hideDeleteButton: {type: Boolean},
      getDeleteName: {attribute: false},
      footerActions: {type: Boolean},
      saving: {type: Boolean},
      saveComplete: {type: Boolean},
    }
  }

  constructor() {
    super()
    this.editMode = false
    this.editTitle = ''
    this.editDialogContent = ''
    this.saveButton = false
    this.hideDeleteButton = false
    this.getDeleteName = null
    this.footerActions = false
    this.saving = false
    this.saveComplete = false
  }

  render() {
    return html`
      <header class="${classMap({edit: this.editMode})}">
        <div class="row">
          ${this._renderNavigationIcon()}
          <!-- The tree's name is not repeated here: that a Gramps tree is a
               family tree goes without saying. In edit mode the same slot says
               what is being edited, which does carry information. -->
          <div id="app-title">
            ${this.editMode && this.editTitle ? this.editTitle : ''}
          </div>
          <div class="actions">
            ${this._renderSavingIndicator()}
            ${this.editMode
              ? this._renderEditActions()
              : this._renderDefaultActions()}
          </div>
        </div>
      </header>
      <div class="spacer"></div>
      ${this.editDialogContent}
    `
  }

  _renderNavigationIcon() {
    // The record pages carry Done, Delete and Save at the bottom of the page.
    if (this.editMode && this.footerActions) {
      return ''
    }
    if (this.editMode && !this.saveButton) {
      return html`<md-text-button
        id="button-close"
        @click="${this._handleCloseRequest}"
      >
        <grampsjs-icon
          slot="icon"
          path="${mdiCheck}"
          color="currentColor"
        ></grampsjs-icon>
        ${this._('Done')}
      </md-text-button>`
    }
    if (this.editMode) {
      return html`<md-icon-button
          id="button-close"
          touch-target="none"
          aria-label="${this._('Stop editing')}"
          @click="${this._handleCloseRequest}"
        >
          <grampsjs-icon
            path="${mdiClose}"
            color="currentColor"
          ></grampsjs-icon>
        </md-icon-button>
        <grampsjs-tooltip for="button-close" .appState="${this.appState}"
          >${this._('Stop editing')}</grampsjs-tooltip
        >`
    }
    return html`<md-icon-button
      touch-target="none"
      aria-label="${this._('Menu')}"
      @click="${this._toggleDrawer}"
    >
      <grampsjs-icon path="${mdiMenu}" color="currentColor"></grampsjs-icon>
    </md-icon-button>`
  }

  _renderSavingIndicator() {
    if (this.saving) {
      return html`<span class="action-icon-wrapper" id="button-saving">
          <md-circular-progress indeterminate></md-circular-progress>
        </span>
        <grampsjs-tooltip for="button-saving" .appState="${this.appState}"
          >${this._('Saving...')}</grampsjs-tooltip
        >`
    }
    if (this.saveComplete) {
      return html`<span
          class="action-icon-wrapper save-done-icon"
          id="button-saved"
        >
          <grampsjs-icon
            path="${mdiCheck}"
            color="var(--grampsjs-top-app-bar-font-color)"
            height="20"
            width="20"
          ></grampsjs-icon>
        </span>
        <grampsjs-tooltip for="button-saved" .appState="${this.appState}"
          >${this._('Saved')}</grampsjs-tooltip
        >`
    }
    return ''
  }

  _renderEditActions() {
    if (this.footerActions) {
      return ''
    }
    return html`
      ${this.saveButton
        ? html`<md-icon-button
              id="button-save"
              touch-target="none"
              aria-label="${this._('_Save')}"
              @click="${this._handleSaveIcon}"
            >
              <grampsjs-icon
                path="${mdiContentSave}"
                color="currentColor"
              ></grampsjs-icon>
            </md-icon-button>
            <grampsjs-tooltip for="button-save" .appState="${this.appState}"
              >${this._('_Save')}</grampsjs-tooltip
            >`
        : ''}
      ${!this.hideDeleteButton
        ? html`<md-text-button
            id="button-delete"
            @click="${this._handleDeleteIcon}"
          >
            <grampsjs-icon
              slot="icon"
              path="${mdiDelete}"
              color="currentColor"
            ></grampsjs-icon>
            ${this._('_Delete')}
          </md-text-button>`
        : ''}
    `
  }

  // Add, the account menu and search have all moved into the sidebar, so the
  // bar carries nothing but the theme selector outside of edit mode.
  _renderDefaultActions() {
    return html`
      <grampsjs-theme-toggle
        id="button-theme-toggle"
        .appState="${this.appState}"
        ?compact="${this.appState.screenSize === 'small'}"
      ></grampsjs-theme-toggle>
    `
  }

  _toggleDrawer() {
    fireEvent(this, 'drawer:toggle')
  }

  _handleCloseRequest() {
    if (this.saveButton) {
      this.editDialogContent = html`
        <md-dialog open @cancel="${e => e.preventDefault()}">
          <div slot="content">${this._('Abort changes?')}</div>
          <div slot="actions">
            <md-text-button @click="${() => this._handleDialogCancel()}">
              ${this._('Cancel')}
            </md-text-button>
            <md-text-button @click="${() => this._handleDialogDiscard()}">
              ${this._('Discard')}
            </md-text-button>
          </div>
        </md-dialog>
      `
    } else {
      this._editModeOff()
    }
  }

  _handleDeleteIcon() {
    const name = this.getDeleteName?.()
    this.editDialogContent = html`
      <md-dialog open @cancel="${e => e.preventDefault()}">
        <div slot="content">
          ${name
            ? this._('Are you sure you want to delete %s?', name)
            : this._('Delete this object?')}
        </div>
        <div slot="actions">
          <md-text-button @click="${() => this._handleDialogCancel()}">
            ${this._('Cancel')}
          </md-text-button>
          <md-text-button @click="${() => this._handleDialogDelete()}">
            ${this._('_Delete')}
          </md-text-button>
        </div>
      </md-dialog>
    `
  }

  _handleDialogCancel() {
    this.editDialogContent = ''
  }

  _handleDialogDiscard() {
    fireEvent(this, 'edit:cancel', {})
    this._editModeOff()
    this.editDialogContent = ''
  }

  _handleDialogDelete() {
    this._deleteObject()
    this.editDialogContent = ''
  }

  _editModeOff() {
    fireEvent(this, 'edit-mode:off', {})
  }

  _handleSaveIcon() {
    fireEvent(this, 'edit-mode:save')
  }

  _disableEditMode() {
    this.editMode = false
  }

  _enableEditMode(e) {
    this.editMode = true
    this.editTitle = e.detail.title
    this.saveButton = e.detail?.saveButton || false
    this.hideDeleteButton = e.detail?.hideDeleteButton || false
    this.getDeleteName = e.detail?.getDeleteName || null
    this.footerActions = e.detail?.footerActions || false
  }

  _deleteObject() {
    fireEvent(this, 'edit-mode:delete')
  }

  connectedCallback() {
    super.connectedCallback()
    window.addEventListener('edit-mode:on', e => this._enableEditMode(e))
    window.addEventListener('edit-mode:off', e => this._disableEditMode(e))
    window.addEventListener('edit-mode:close-request', e =>
      this._handleCloseRequest(e)
    )
    window.addEventListener('edit-mode:delete-request', () =>
      this._handleDeleteIcon()
    )
  }
}

window.customElements.define('grampsjs-app-bar', GrampsjsAppBar)

export {GrampsjsAppBar}
