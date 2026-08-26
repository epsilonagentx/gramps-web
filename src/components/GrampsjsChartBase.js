import {html, css, LitElement} from 'lit'
import {zoomTransform} from 'd3-zoom'

import '@material/mwc-menu'
import '@material/mwc-list/mwc-list-item'

import {sharedStyles} from '../SharedStyles.js'
import {GrampsjsAppStateMixin} from '../mixins/GrampsjsAppStateMixin.js'
import {applyTransform, fitTransform, zoomByFactor} from '../charts/zoomable.js'

export class GrampsjsChartBase extends GrampsjsAppStateMixin(LitElement) {
  static get styles() {
    return [
      sharedStyles,
      css`
        div#container {
          display: flex;
          height: calc(100vh - var(--grampsjs-tree-chart-offset));
          /* The charts pan and zoom like a map, so the browser must not claim
             the gestures for itself: without this, a touch drag scrolls the
             page and a pinch zooms the document instead of the chart. */
          touch-action: none;
          cursor: grab;
        }

        div#container:active {
          cursor: grabbing;
        }

        /* Person boxes set their own cursor inline, so navigating still reads
           as clickable rather than draggable. */
      `,
    ]
  }

  static get properties() {
    return {
      data: {type: Array},
      containerWidth: {type: Number},
      containerHeight: {type: Number},
    }
  }

  /* Properties whose change means a *different* chart is on screen, so the view
     should re-fit instead of keeping the previous pan and zoom. Anything not
     listed — a resize, a generation-count tweak, a name-format change — keeps
     the view where the user put it.

     Subclasses add the properties that select their subject. */
  static get viewResetProperties() {
    return ['data']
  }

  constructor() {
    super()
    this.data = []
    this.containerWidth = -1
    this.containerHeight = -1
    this._savedZoom = null
    this._fitPending = false
  }

  render() {
    return html`<div id="container">${this.renderChart()}</div>`
  }

  firstUpdated() {
    const container = this.renderRoot.getElementById('container')
    this.handleResize()
    new ResizeObserver(() => this.handleResize()).observe(container)
    /* The relationship chart lays out through Graphviz after updated() has
       already run, so its content is not measurable on the render that created
       it. It reports back here instead. */
    container.addEventListener('chart:rendered', () => {
      if (this._fitPending) {
        this._fitPending = !this.fitToView()
      }
    })
  }

  get chartSvg() {
    return (
      this.renderRoot?.getElementById('container')?.querySelector('svg') ?? null
    )
  }

  /* Lit throws the SVG node away and the chart builders make a new one on every
     render, so the transform has to be carried across by hand. */
  willUpdate(changed) {
    const isNewChart = this.constructor.viewResetProperties.some(prop =>
      changed.has(prop)
    )
    const svg = this.chartSvg
    this._savedZoom = isNewChart || !svg ? null : zoomTransform(svg)
    if (isNewChart) {
      this._fitPending = true
    }
  }

  updated() {
    if (this._fitPending && this.chartSvg) {
      // Only counts as done once there was something to measure; an empty
      // chart leaves it pending for the render that has data.
      this._fitPending = !this.fitToView()
    }
  }

  handleResize() {
    const container = this.renderRoot.getElementById('container')
    if (container) {
      this.containerWidth = container.offsetWidth
      this.containerHeight = container.offsetHeight
    }
  }

  // Returns whether a fit actually happened.
  fitToView({animate = false} = {}) {
    const svg = this.chartSvg
    const transform = fitTransform(svg)
    if (!transform) {
      return false
    }
    applyTransform(svg, transform, {animate})
    return true
  }

  zoomIn() {
    zoomByFactor(this.chartSvg, 1.4)
  }

  zoomOut() {
    zoomByFactor(this.chartSvg, 1 / 1.4)
  }
}
