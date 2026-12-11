/*
A mixin for a tab bar whose md-tabs can be wider than the screen. The row
scrolls sideways; the faded edge shows that there is more behind it. The
component calls this._updateFades() after each render and adds
tabScrollFadeStyles to its styles.
*/

import {css} from 'lit'

export const tabScrollFadeStyles = css`
  md-tabs {
    margin: 20px;
    width: max-content;
    max-width: calc(100% - 40px);
  }

  md-tabs.fade-end {
    mask-image: linear-gradient(to right, #000 calc(100% - 40px), transparent);
  }

  md-tabs.fade-start {
    mask-image: linear-gradient(to left, #000 calc(100% - 40px), transparent);
  }

  md-tabs.fade-start.fade-end {
    mask-image: linear-gradient(
      to right,
      transparent,
      #000 40px,
      #000 calc(100% - 40px),
      transparent
    );
  }

  md-primary-tab {
    flex: 0 0 auto;
    width: auto;
  }
`

export const GrampsjsTabScrollFadeMixin = superClass =>
  class extends superClass {
    connectedCallback() {
      super.connectedCallback()
      this._updateFades = this._updateFades.bind(this)
      window.addEventListener('resize', this._updateFades)
    }

    disconnectedCallback() {
      super.disconnectedCallback()
      window.removeEventListener('resize', this._updateFades)
    }

    async _updateFades() {
      const tabs = this.shadowRoot?.querySelector('md-tabs')
      if (!tabs) {
        return
      }
      await tabs.updateComplete
      const scroller = tabs.shadowRoot?.querySelector('.tabs')
      if (!scroller) {
        return
      }
      if (this._scroller !== scroller) {
        this._scroller = scroller
        scroller.addEventListener('scroll', this._updateFades)
      }
      const maxScroll = scroller.scrollWidth - scroller.clientWidth
      tabs.classList.toggle('fade-start', scroller.scrollLeft > 1)
      tabs.classList.toggle('fade-end', scroller.scrollLeft < maxScroll - 1)
    }
  }
