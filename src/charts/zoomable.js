import {select} from 'd3-selection'
import {zoom as d3zoom, zoomIdentity} from 'd3-zoom'

/* Pan/zoom shared by the tree, fan and relationship charts.

   All three build the same shape — an <svg> with a viewBox sized to the
   container, wrapping a single #chart-content group that the zoom transform is
   applied to — so the wiring lives here once instead of three times. */

/* A bare zoom() defaults to a scale range of [0, Infinity], which lets a chart
   shrink to a pinprick or blow up past any readable magnification with nothing
   to get back from. */
export const SCALE_EXTENT = [0.2, 8]

/* Bounds for an automatic fit. It never magnifies past 1:1 — a two-person tree
   blown up to fill the viewport reads as broken rather than helpful — and never
   shrinks past FIT_MIN_SCALE, below which the boxes stop being legible; a chart
   too large for that is centred at FIT_MIN_SCALE and panned instead. */
const FIT_MAX_SCALE = 1
const FIT_MIN_SCALE = 0.3

// Leaves a little air around the content so it does not touch the edges.
const FIT_MARGIN = 0.94

/* Attaches pan/zoom to a chart's SVG. Must be called after #chart-content
   exists, since restoring a transform writes to it.

   The behaviour is stashed on the node rather than returned to the caller
   because the charts are built as detached nodes and handed to Lit; the
   component that owns them needs to reach the behaviour later to drive it from
   buttons, and the node is the only thing it gets. */
export function attachZoom(svg, initialZoom = null) {
  const content = svg.select('#chart-content')
  const behaviour = d3zoom()
    .scaleExtent(SCALE_EXTENT)
    .on('zoom', e => content.attr('transform', e.transform))
  svg.call(behaviour)
  const node = svg.node()
  node.__zoomBehaviour = behaviour
  if (initialZoom) {
    // d3-zoom keeps its state on the node, so seeding both that and the
    // rendered transform makes the restored view the one the next gesture
    // continues from rather than jumping back to the identity.
    node.__zoom = initialZoom
    content.attr('transform', initialZoom.toString())
  }
  return behaviour
}

/* The transform that centres the whole chart in the viewport, or null when
   there is nothing to measure yet.

   getBBox() on #chart-content reports the union of its children in its own
   coordinate space, excluding its own transform — so the answer does not depend
   on the zoom currently applied. It does require the node to be in the
   document, which is why fitting happens from the component's updated() rather
   than while the chart is being built. */
export function fitTransform(svgNode) {
  const content = svgNode?.querySelector('#chart-content')
  if (!content) {
    return null
  }
  let box
  try {
    box = content.getBBox()
  } catch {
    // Firefox throws on an unrendered node instead of returning zeros.
    return null
  }
  return fitTransformFor(box, svgNode.viewBox?.baseVal)
}

/* The maths of the fit, split out from the DOM so it can be tested: `box` is
   the content's bounding rect, `view` the viewport (the SVG's viewBox). Returns
   null when either is degenerate, i.e. there is nothing to fit yet. */
export function fitTransformFor(box, view) {
  if (!box?.width || !box?.height || !view?.width || !view?.height) {
    return null
  }
  const scale = Math.min(
    FIT_MAX_SCALE,
    Math.max(
      FIT_MIN_SCALE,
      Math.min(view.width / box.width, view.height / box.height) * FIT_MARGIN
    )
  )
  // Put the centre of the content on the centre of the viewport. The viewBox
  // origin is not (0,0) — the charts offset it to centre content smaller than
  // the container — so it has to be carried through.
  const x = view.x + view.width / 2 - scale * (box.x + box.width / 2)
  const y = view.y + view.height / 2 - scale * (box.y + box.height / 2)
  return zoomIdentity.translate(x, y).scale(scale)
}

// Applies a transform through the behaviour so d3's own state stays in step —
// setting the group's transform alone would make the next gesture jump.
export function applyTransform(svgNode, transform, {animate = false} = {}) {
  const behaviour = svgNode?.__zoomBehaviour
  if (!behaviour || !transform) {
    return
  }
  const target = animate
    ? select(svgNode).transition().duration(250)
    : select(svgNode)
  target.call(behaviour.transform, transform)
}

// Zooms about the centre of the viewport, the way a map's +/- buttons do.
export function zoomByFactor(svgNode, factor, {animate = true} = {}) {
  const behaviour = svgNode?.__zoomBehaviour
  if (!behaviour) {
    return
  }
  const target = animate
    ? select(svgNode).transition().duration(200)
    : select(svgNode)
  target.call(behaviour.scaleBy, factor)
}
