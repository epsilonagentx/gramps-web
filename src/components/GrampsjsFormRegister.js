/* eslint-disable lit-a11y/click-events-have-key-events */
import {html, css, LitElement} from 'lit'
import '@material/web/button/filled-button'

import {mdiAccountPlusOutline, mdiCheckCircle} from '@mdi/js'

import './GrampsjsIcon.js'
import './GrampsjsThemeToggle.js'
import {sharedStyles, authCardStyles} from '../SharedStyles.js'
import {getAppName, apiRegisterUser} from '../api.js'
import {fireEvent} from '../util.js'

import {GrampsjsAppStateMixin} from '../mixins/GrampsjsAppStateMixin.js'

// email pattern from https://emailregex.com/
const EMAIL_PATTERN =
  /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/

const FIELDS = [
  {id: 'username', label: 'Username', type: 'text', autocomplete: 'username'},
  {
    id: 'password',
    label: 'Password',
    type: 'password',
    autocomplete: 'new-password',
  },
  {
    id: 'password2',
    label: 'Confirm Password',
    type: 'password',
    autocomplete: 'new-password',
  },
  {id: 'email', label: 'E-mail', type: 'email', autocomplete: 'email'},
  {id: 'fullname', label: 'Full Name', type: 'text', autocomplete: 'name'},
]

class GrampsjsFormRegister extends GrampsjsAppStateMixin(LitElement) {
  static get styles() {
    return [
      sharedStyles,
      authCardStyles,
      css`
        :host {
          display: block;
          /* Like the login screen, this one owns the whole viewport and paints
             its own backdrop. */
          background-color: var(--grampsjs-login-background-color);
        }

        /* The confirmation instructions are ordinary body text; only the
           "registered successfully" line itself is coloured. */
        p.success-detail {
          margin: 0.9em 0 0;
          font-size: 0.9em;
          line-height: 1.5;
          color: var(--grampsjs-body-font-color-60);
        }
      `,
    ]
  }

  static get properties() {
    return {
      isFormValid: {type: Boolean},
      email: {type: String},
      register: {type: Boolean},
      tree: {type: String},
      _errors: {type: Object, state: true},
      _touched: {type: Object, state: true},
      _submitAttempted: {type: Boolean, state: true},
      _loading: {type: Boolean, state: true},
      _registered: {type: Boolean, state: true},
    }
  }

  constructor() {
    super()
    this.isFormValid = false
    this.register = true
    this.email = ''
    this.tree = ''
    this._errors = {}
    this._touched = new Set()
    this._submitAttempted = false
    this._loading = false
    this._registered = false
  }

  // The field values live in the DOM rather than in reactive state — the form
  // rerenders on every keystroke to update validation, and rebinding .value on
  // each of those renders is a well-known way to fight with autofill. Only the
  // optional prefill needs to be pushed in.
  firstUpdated() {
    if (this.email) {
      const field = this.shadowRoot.getElementById('email')
      if (field) {
        field.value = this.email
      }
    }
  }

  render() {
    return html`
      <div class="page">
        <div class="theme-toggle">
          <grampsjs-theme-toggle
            .appState="${this.appState}"
          ></grampsjs-theme-toggle>
        </div>
        <div class="card">
          <div class="badge">
            <grampsjs-icon
              path="${mdiAccountPlusOutline}"
              color="var(--md-sys-color-primary)"
              height="26"
              width="26"
            ></grampsjs-icon>
          </div>
          <h1>${getAppName()}</h1>
          ${this._registered
            ? this._renderSuccess()
            : html`
                <p class="subtitle">${this._('Create a new account')}</p>
                ${this._renderForm()}
              `}
        </div>
        ${this._registered
          ? ''
          : html`
              <div class="footer">
                <span>${this._('Already have an account?')}</span>
                <span class="link" @click="${this._handleClickLogin}"
                  >${this._('Sign in')}</span
                >
              </div>
            `}
      </div>
    `
  }

  _renderForm() {
    return html`
      <form
        id="register-form"
        @submit="${this._register}"
        @keydown="${this._handleFormKeydown}"
      >
        ${FIELDS.map(field => this._renderField(field))}
        <md-filled-button type="submit" ?disabled="${this._loading}">
          ${this._('Register new account')}
        </md-filled-button>
      </form>
    `
  }

  _renderField(field) {
    const error = this._visibleError(field.id)
    return html`
      <input
        id="${field.id}"
        name="${field.id}"
        type="${field.type}"
        autocomplete="${field.autocomplete}"
        autocapitalize="${field.id === 'fullname' ? 'words' : 'off'}"
        class="${error ? 'invalid' : ''}"
        placeholder="${this._(field.label)}"
        required
        @input="${this._handleInput}"
        @blur="${this._handleBlur}"
      />
      <label for="${field.id}">${this._(field.label)}</label>
      ${error ? html`<p class="error-text">${this._(error)}</p>` : ''}
    `
  }

  // eslint-disable-next-line class-methods-use-this
  _renderSuccess() {
    return html`
      <p class="success" id="register-success">
        <grampsjs-icon
          path="${mdiCheckCircle}"
          color="currentColor"
          height="32"
          width="32"
        ></grampsjs-icon
        ><br />
        ${this._('New account registered successfully.')}
      </p>
      <p class="success-detail">
        ${this._(
          'Please confirm your e-mail address by clicking the link in the e-mail you received and then wait for the tree owner to activate your account.'
        )}
      </p>
    `
  }

  // An error is only shown once the user has left the field, or once they have
  // tried to submit — typing a password should not flag it as too short.
  _visibleError(id) {
    if (!this._submitAttempted && !this._touched.has(id)) {
      return ''
    }
    return this._errors[id] || ''
  }

  _values() {
    return Object.fromEntries(
      FIELDS.map(field => [
        field.id,
        this.shadowRoot.getElementById(field.id)?.value || '',
      ])
    )
  }

  // Returns an untranslated message key, translated at render time.
  // eslint-disable-next-line class-methods-use-this
  _fieldError(id, values) {
    const value = values[id]
    if (!value) {
      return 'This field is required.'
    }
    if (id === 'email' && !EMAIL_PATTERN.test(value)) {
      return 'Invalid E-mail address'
    }
    if (id === 'password2' && value !== values.password) {
      return 'Passwords do not match.'
    }
    return ''
  }

  _validate() {
    const values = this._values()
    const errors = {}
    for (const {id} of FIELDS) {
      const error = this._fieldError(id, values)
      if (error) {
        errors[id] = error
      }
    }
    this._errors = errors
    this.isFormValid = Object.keys(errors).length === 0
  }

  _handleInput(e) {
    if (e.target.id === 'email') {
      this.email = e.target.value
    }
    // Revalidate the whole form on every keystroke so that a shown error
    // clears as soon as it is fixed — including the confirmation field when
    // the password above it changes.
    this._validate()
  }

  _handleBlur(e) {
    this._touched = new Set(this._touched).add(e.target.id)
    this._validate()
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

  _handleClickLogin() {
    this.register = false
    this._handleNav('login')
  }

  _handleNav(path) {
    fireEvent(this, 'nav', {path})
  }

  async _register(e) {
    e?.preventDefault()
    e?.stopPropagation()

    this._submitAttempted = true
    this._validate()
    if (!this.isFormValid) {
      return
    }

    const values = this._values()
    this._loading = true
    const res = await apiRegisterUser(
      values.username,
      values.password,
      values.email,
      values.fullname,
      this.tree || ''
    )
    this._loading = false
    if ('error' in res) {
      this._showError(res.error)
    } else {
      this._registered = true
    }
  }

  _showError(message) {
    fireEvent(this, 'grampsjs:error', {message})
  }
}

window.customElements.define('grampsjs-form-register', GrampsjsFormRegister)
