import {html} from 'lit'

import '@material/web/textfield/outlined-text-field.js'
import '@material/web/select/outlined-select.js'
import '@material/web/select/select-option.js'

import '../components/GrampsjsEditor.js'
import '../components/GrampsjsFormString.js'
import '../components/GrampsjsFormPrivate.js'
import {GrampsjsViewNewSource} from './GrampsjsViewNewSource.js'

import {makeHandle, fireEvent} from '../util.js'

const dataDefault = {
  _class: 'Source',
  attribute_list: [{_class: 'SrcAttribute', type: 'Priority', value: '5'}],
}

export class GrampsjsViewNewTask extends GrampsjsViewNewSource {
  static get properties() {
    return {
      _todoTagHandle: {type: String},
    }
  }

  constructor() {
    super()
    this.data = dataDefault
    this.postUrl = '/api/objects/'
    this.itemPath = 'task'
    this.objClass = 'Source'
    this._todoTagHandle = ''
  }

  renderContent() {
    const priority = Number(
      this.data.attribute_list.filter(att => att.type === 'Priority')[0]
        ?.value ?? 5
    )
    // Gramps priorities run 1 (high) to 9 (low); the form offers three steps.
    let priorityStep = '5'
    if (priority < 4) priorityStep = '1'
    else if (priority > 5) priorityStep = '9'
    return html`
      <h2>${this._('New Task')}</h2>

      <h4 class="label">${this._('Title')}</h4>
      <p>
        <md-outlined-text-field
          required
          error-text="${this._('This field is mandatory')}"
          style="width:100%;"
          @input="${this.handleName}"
          @blur="${this._validateRequired}"
          id="source-name"
        ></md-outlined-text-field>
      </p>

      <h4 class="label">${this._('Description')}</h4>
      <p>
        <grampsjs-editor
          @formdata:changed="${this.handleEditor}"
          id="task-description-editor"
          .appState="${this.appState}"
        ></grampsjs-editor>
      </p>

      <h4 class="label">${this._('Priority')}</h4>
      <div>
        <md-outlined-select
          .value="${priorityStep}"
          @change="${this.handlePriority}"
        >
          <md-select-option value="1">
            <div slot="headline">${this._('High')}</div>
          </md-select-option>
          <md-select-option value="5">
            <div slot="headline">${this._('Medium')}</div>
          </md-select-option>
          <md-select-option value="9">
            <div slot="headline">${this._('Low')}</div>
          </md-select-option>
        </md-outlined-select>
      </div>

      ${this._renderTagsForm()}

      <div class="spacer"></div>
      <grampsjs-form-private
        id="private"
        .appState="${this.appState}"
      ></grampsjs-form-private>

      ${this.renderButtons()}
    `
    // <pre>${JSON.stringify(this.data, null, 2)}</pre>
  }

  handleName(e) {
    this._validateRequired(e)
    this.checkFormValidity()
    this.data = {...this.data, title: e.target.value.trim()}
  }

  _handleFormData(e) {
    this.checkFormValidity()
    super._handleFormData(e)
  }

  handleEditor(e) {
    if (e.detail?.data?.string && e.detail.data.string.trim()) {
      this.data = {
        ...this.data,
        note: {_class: 'Note', text: e.detail.data},
      }
    } else {
      const {note, ...data} = this.data
      this.data = data
    }
  }

  checkFormValidity() {
    const name = this.shadowRoot.getElementById('source-name')
    try {
      this.isFormValid = name?.validity?.valid
    } catch {
      this.isFormValid = false
    }
  }

  handlePriority(e) {
    const {value} = e.target
    this.data = {
      ...this.data,
      attribute_list: [
        ...this.data.attribute_list.filter(att => att.type !== 'Priority'),
        {_class: 'SrcAttribute', type: 'Priority', value},
      ],
    }
  }

  _reset() {
    super._reset()
    const text = this.shadowRoot.querySelector('grampsjs-editor')
    text.reset()
    this.isFormValid = false
    this.data = dataDefault
  }

  _processedData() {
    const handleSource = makeHandle()
    const handleNote = makeHandle()
    const {note, ...source} = this.data
    const hasNote = note?.text?.string
    const attrStatus = {_class: 'SrcAttribute', type: 'Status', value: 'Open'}
    const tagList = [
      ...new Set(
        [this._todoTagHandle, ...(this.data.tag_list || [])].filter(Boolean)
      ),
    ]
    if (!hasNote) {
      return [
        {
          ...source,
          attribute_list: [...source.attribute_list, attrStatus],
          tag_list: tagList,
        },
      ]
    }
    return [
      {
        ...source,
        handle: handleSource,
        note_list: [handleNote],
        attribute_list: [...source.attribute_list, attrStatus],
        tag_list: tagList,
      },
      {
        ...note,
        handle: handleNote,
        tag_list: tagList,
        type: 'To Do',
      },
    ]
  }

  async _fetchTodoTagHandle(retry = true) {
    const lang = this.appState?.i18n?.lang || 'en'
    const data = await this.appState.apiGet(
      `/api/tags/?locale=${lang}&pagesize=500`
    )
    if ('data' in data) {
      this._allTags = data.data
      const tags = data.data.filter(tag => tag.name === 'ToDo')
      if (tags.length > 0) {
        this._todoTagHandle = tags[0].handle
      } else {
        const newTag = {name: 'ToDo'}
        await this.appState.apiPost('/api/tags/', newTag)
        if (retry) {
          await this._fetchTodoTagHandle(false)
        }
      }
    }
  }

  firstUpdated() {
    this._fetchTodoTagHandle()
  }

  async _submit() {
    if (!this._todoTagHandle) {
      await this._fetchTodoTagHandle()
    }
    if (!this._todoTagHandle) {
      this.error = true
      this._errorMessage = this._('Failed to fetch the ToDo tag')
      return
    }
    const processedData = this._processedData()
    this.appState.apiPost(this.postUrl, processedData).then(data => {
      if ('data' in data) {
        this.error = false
        fireEvent(this, 'nav', {path: 'tasks'})
        this._reset()
      } else if ('error' in data) {
        this.error = true
        this._errorMessage = data.error
      }
    })
  }
}

window.customElements.define('grampsjs-view-new-task', GrampsjsViewNewTask)
