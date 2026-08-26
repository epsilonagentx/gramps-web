/* eslint-disable lit-a11y/click-events-have-key-events */
import {html, css, LitElement} from 'lit'

import '@material/web/button/filled-button'

import {mdiCheckCircle, mdiFamilyTree, mdiLockReset} from '@mdi/js'

import './GrampsjsIcon.js'
import './GrampsjsOidcButton.js'
import './GrampsjsThemeToggle.js'
import {sharedStyles, authCardStyles} from '../SharedStyles.js'
import {
  getAppName,
  apiGetTokens,
  apiResetPassword,
  apiGetOIDCConfig,
  apiOIDCLogin,
} from '../api.js'
import {fireEvent} from '../util.js'
import {GrampsjsAppStateMixin} from '../mixins/GrampsjsAppStateMixin.js'

class GrampsjsLogin extends GrampsjsAppStateMixin(LitElement) {
  static get styles() {
    return [
      sharedStyles,
      authCardStyles,
      css`
        :host {
          display: block;
          /* The login screen owns the whole viewport, so it paints its own
             backdrop instead of inheriting the app background. */
          background-color: var(--grampsjs-login-background-color);
        }

        grampsjs-oidc-button {
          --md-outlined-button-container-shape: 12px;
          --grampsjs-oidc-button-height: 48px;
        }
      `,
    ]
  }

  static get properties() {
    return {
      resetpw: {type: Boolean},
      isFormValid: {type: Boolean},
      credentials: {type: Object},
      tree: {type: String},
      oidcConfig: {type: Object},
      _loading: {type: Boolean, state: true},
    }
  }

  constructor() {
    super()
    this.resetpw = false
    this.isFormValid = false
    this.credentials = {}
    this.tree = ''
    this.oidcConfig = {}
    this._loading = false
  }

  async connectedCallback() {
    super.connectedCallback()
    const config = await apiGetOIDCConfig()
    if (!config.error) {
      this.oidcConfig = config

      if (
        config.enabled &&
        config.disable_local_auth &&
        config.auto_redirect &&
        config.providers &&
        config.providers.length === 1
      ) {
        requestAnimationFrame(() =>
          this._submitOIDCLogin(config.providers[0].id)
        )
      }
    }
  }

  render() {
    if (this.resetpw) {
      return this._renderResetPw()
    }
    return this._renderLogin()
  }

  // eslint-disable-next-line class-methods-use-this
  _renderBadge(icon) {
    return html`
      <div class="badge">
        <grampsjs-icon
          path="${icon}"
          color="var(--md-sys-color-primary)"
          height="26"
          width="26"
        ></grampsjs-icon>
      </div>
    `
  }

  _renderLogin() {
    const localAuthDisabled =
      this.oidcConfig?.enabled && this.oidcConfig?.disable_local_auth
    const hasOidc = this.oidcConfig?.enabled && this.oidcConfig?.providers

    return html`
      <div class="page">
        ${this._renderThemeToggle()}
        <div class="card">
          ${this._renderBadge(mdiFamilyTree)}
          <h1>${getAppName()}</h1>
          <p class="subtitle">${this._('Sign in to continue')}</p>
          <form
            id="login-form"
            @submit="${this._submitLogin}"
            @keydown="${this._handleFormKeydown}"
          >
            ${localAuthDisabled
              ? ''
              : html`
                  <input
                    id="username"
                    name="username"
                    type="text"
                    autocomplete="username"
                    autocapitalize="off"
                    placeholder="${this._('Username')}"
                    required
                    .value="${this.credentials.username || ''}"
                    @input="${this._credChanged}"
                    @change="${this._credChanged}"
                  />
                  <label for="username">${this._('Username')}</label>
                  <input
                    id="password"
                    name="password"
                    type="password"
                    autocomplete="current-password"
                    placeholder="${this._('Password')}"
                    required
                    .value="${this.credentials.password || ''}"
                    @input="${this._credChanged}"
                    @change="${this._credChanged}"
                  />
                  <label for="password">${this._('Password')}</label>
                  <md-filled-button type="submit" ?disabled="${this._loading}">
                    ${this._loading
                      ? this._('Signing in...')
                      : this._('Sign in')}
                  </md-filled-button>
                `}
            ${hasOidc && !localAuthDisabled
              ? html`<div class="rule"></div>`
              : ''}
            ${hasOidc
              ? this.oidcConfig.providers.map(
                  provider => html`
                    <grampsjs-oidc-button
                      .provider="${provider.id}"
                      .providerName="${provider.name}"
                      .onClick="${() => this._submitOIDCLogin(provider.id)}"
                      .buttonText="${this._getOIDCButtonText(
                        provider.id,
                        provider.name
                      )}"
                      .signingInText="${this._('Signing in...')}"
                    ></grampsjs-oidc-button>
                  `
                )
              : ''}
          </form>
        </div>
        ${localAuthDisabled
          ? ''
          : html`
              <div class="footer">
                <span
                  class="link"
                  @click="${() => {
                    this.resetpw = true
                  }}"
                  >${this._('Lost password?')}</span
                >
                ${window.grampsjsConfig.hideRegisterLink
                  ? ''
                  : html`
                      <span>&middot;</span>
                      <span
                        class="link"
                        @click="${() => this._handleNav('register')}"
                        >${this._('Register new account')}</span
                      >
                    `}
              </div>
            `}
      </div>
    `
  }

  _renderThemeToggle() {
    return html`
      <div class="theme-toggle">
        <grampsjs-theme-toggle
          .appState="${this.appState}"
        ></grampsjs-theme-toggle>
      </div>
    `
  }

  _handleNav(path) {
    fireEvent(this, 'nav', {path})
  }

  _getOIDCButtonText(providerId, providerName) {
    return `${this._('Continue with %s', providerName)}`
  }

  _credChanged(e) {
    this.credentials = {...this.credentials, [e.target.id]: e.target.value}
  }

  // md-filled-button[type="submit"] is not recognized by browsers as the
  // form's default submit button, so pressing Enter in an input does not
  // implicitly submit. Bridge it to a real submit event.
  // eslint-disable-next-line class-methods-use-this
  _handleFormKeydown(event) {
    if (event.key === 'Enter' && event.target.tagName === 'INPUT') {
      event.preventDefault()
      event.currentTarget.requestSubmit()
    }
  }

  _renderResetPw() {
    return html`
      <div class="page">
        ${this._renderThemeToggle()}
        <div class="card">
          ${this._renderBadge(mdiLockReset)}
          <h1 class="sentence-case">${this._('reset password')}</h1>
          <p class="subtitle">
            ${this._('Enter your username to reset your password.')}
          </p>
          <form
            id="login-form"
            @submit="${this._resetPw}"
            @keydown="${this._handleFormKeydown}"
          >
            <div id="inner-form">
              <input
                id="username"
                name="username"
                type="text"
                autocomplete="username"
                autocapitalize="off"
                placeholder="${this._('Username')}"
              />
              <label for="username">${this._('Username')}</label>
              <md-filled-button type="submit">
                <span class="sentence-case">${this._('reset password')}</span>
              </md-filled-button>
            </div>
            <p class="success" id="reset-success" style="display:none;">
              <grampsjs-icon
                path="${mdiCheckCircle}"
                color="currentColor"
                height="32"
                width="32"
              ></grampsjs-icon
              ><br />
              ${this._('A password reset link has been sent by e-mail.')}
            </p>
          </form>
        </div>
        <div class="footer">
          <span
            class="link"
            @click="${() => {
              this.resetpw = false
            }}"
            >${this._('_Back')}</span
          >
        </div>
      </div>
    `
  }

  async _submitLogin(e) {
    // Prevent the native form submit/navigation
    e?.preventDefault()
    e?.stopPropagation()

    // Read directly from the DOM rather than this.credentials: autofill
    // doesn't always fire input/change events, which could otherwise leave
    // stale (empty) values in reactive state.
    const username = this.shadowRoot.getElementById('username')?.value
    const password = this.shadowRoot.getElementById('password')?.value

    if (!username || !password) {
      return
    }

    this._loading = true
    apiGetTokens(username, password).then(res => {
      if ('error' in res) {
        this._loading = false
        this._showError(res.error)
      } else {
        document.location.href = '/'
      }
    })
  }

  async _submitOIDCLogin(providerId) {
    if (!providerId) {
      this._showError('No OIDC provider specified')
      return
    }
    const res = await apiOIDCLogin(providerId)
    if ('error' in res) {
      this._showError(res.error)
    }
  }

  async _resetPw(e) {
    e?.preventDefault()
    e?.stopPropagation()

    const userField = this.shadowRoot.getElementById('username')
    if (userField.value === '') {
      this._showError('Username must not be empty.')
      return
    }
    const res = await apiResetPassword(userField.value)
    const innerForm = this.shadowRoot.getElementById('inner-form')
    const divSuccess = this.shadowRoot.getElementById('reset-success')
    if ('error' in res) {
      this._showError(res.error)
    } else {
      divSuccess.style.display = 'block'
      innerForm.style.display = 'none'
    }
  }

  _showError(message) {
    fireEvent(this, 'grampsjs:error', {message})
  }
}

window.customElements.define('grampsjs-login', GrampsjsLogin)
