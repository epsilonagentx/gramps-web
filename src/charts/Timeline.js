import {create, select} from 'd3-selection'
import {scaleTime} from 'd3-scale'
import {axisBottom} from 'd3-axis'
import {zoom as d3zoom, zoomIdentity} from 'd3-zoom'
import {schemeSet1} from 'd3-scale-chromatic'

const EVENT_TYPE_COLOR = {
  Birth: schemeSet1[0], // red
  Death: schemeSet1[1], // blue
  Marriage: schemeSet1[2], // green
  Baptism: schemeSet1[3], // purple
  Burial: schemeSet1[4], // orange
}
const COLOR_OTHER = schemeSet1[8] // gray

function isHollow(event) {
  return (event.modifier ?? 0) === 3 || (event.quality ?? 0) === 1
}

function dotShapePath(modifier, cx, cy, r) {
  const t = r * 1.3
  if (modifier === 1 || modifier === 8) {
    // ◁ left-pointing triangle (Before / To)
    return `M ${cx + t},${cy - t} L ${cx - t},${cy} L ${cx + t},${cy + t} Z`
  }
  if (modifier === 2 || modifier === 5 || modifier === 7) {
    // ▷ right-pointing triangle (After / Span / From)
    return `M ${cx - t},${cy - t} L ${cx + t},${cy} L ${cx - t},${cy + t} Z`
  }
  // circle (Regular / About)
  return `M ${cx - r},${cy} a ${r},${r} 0 1,0 ${2 * r},0 a ${r},${r} 0 1,0 ${
    -2 * r
  },0`
}

// Show/hide the shared object preview popup on hover, mirroring the
// behaviour of the relationship/tree/fan charts for person nodes.
// `getAnchorEl` resolves the element the popup should be anchored to and
// positioned around (defaults to the hovered element itself) — for the
// detail labels this is the text, not the whole group reaching down to
// the dot, so the popup doesn't end up anchored at the dot instead.
function attachPreviewHandlers(selection, getAnchorEl = el => el) {
  selection
    .on('mouseenter', function (event, d) {
      if (window.matchMedia('(hover: none)').matches) return
      if (!d.gramps_id) return
      window.dispatchEvent(
        new CustomEvent('object:preview-show', {
          detail: {
            objectType: 'event',
            grampsId: d.gramps_id,
            anchorRect: getAnchorEl(this).getBoundingClientRect(),
          },
        })
      )
    })
    .on('mouseleave', () => {
      if (window.matchMedia('(hover: none)').matches) return
      window.dispatchEvent(new CustomEvent('object:preview-hide'))
    })
}

const MARGIN = {top: 6, right: 20, bottom: 45, left: 20}
const DOT_RADIUS = 6
const N_DENSITY_SAMPLES = 200
const DENSITY_BANDWIDTH_FRACTION = 0.05 // bandwidth = 5% of visible range
const LABEL_FONT_SIZE = 13
const LABEL_HEIGHT = 36 // two lines at 13px + spacing
const INITIAL_ZOOM_EVENTS = 10
const LABEL_LEVEL_GAP = 4 // vertical gap between levels
const LABEL_H_GAP = 8 // minimum horizontal gap between labels

// Normalize Gramps locale codes (de_AT → de-AT) for Intl
export function normalizeLocale(locale) {
  return (locale || 'en').replace('_', '-')
}

// Returns the initial [start, end] domain: Jan 1st 100 years ago to now
/* An evenly spaced sample of at most `max` items, keeping the first and last.

   Caps how many event labels the timeline asks the backend for when a wide range
   is in view. Taking the first `max` instead would cluster every label at the
   left of the chart and leave the rest of the range bare. Expects the items in
   the order they should be spread over — for the timeline, by date. */
export function sampleAcross(items, max) {
  if (max <= 0) {
    return []
  }
  if (items.length <= max) {
    return [...items]
  }
  if (max === 1) {
    return [items[0]]
  }
  const step = (items.length - 1) / (max - 1)
  return Array.from({length: max}, (_, i) => items[Math.round(i * step)])
}

export function initialDomain(now = new Date()) {
  return [new Date(now.getFullYear() - 100, 0, 1), now]
}

// Choose the right formatter based on the tick date's boundary significance.
// Jan 1 → year only; 1st of any other month → month+year; otherwise → day+month.
// This matches D3's own interval selection so label width always fits tick spacing.
export function tickLabel(date, {fmtDay, fmtMonth, fmtYear}) {
  if (date.getMonth() === 0 && date.getDate() === 1) return fmtYear.format(date)
  if (date.getDate() === 1) return fmtMonth.format(date)
  return fmtDay.format(date)
}

// Compute initial domain from the last N events by date, with padding.
// Falls back to the 100-year range when there aren't enough events.
function computeInitialDomain(validEvents) {
  if (validEvents.length < 2) return initialDomain()
  const sorted = [...validEvents].sort((a, b) => a.jsDate - b.jsDate)
  const recent = sorted.slice(Math.max(0, sorted.length - INITIAL_ZOOM_EVENTS))
  const t0 = recent[0].jsDate.getTime()
  const t1 = recent[recent.length - 1].jsDate.getTime()
  const padding = Math.max((t1 - t0) * 0.1, 30 * 24 * 3600 * 1000) // min 1 month
  return [new Date(t0 - padding), new Date(t1 + padding)]
}

// Epanechnikov kernel — zero outside [-bandwidth, +bandwidth]
function epanechnikov(bandwidth, u) {
  const x = u / bandwidth
  return Math.abs(x) <= 1 ? (0.75 * (1 - x * x)) / bandwidth : 0
}

// Build an SVG path string for a kernel density area.
// baseline: y coordinate of the bottom edge (dot row)
// top: y coordinate of the maximum peak
function buildDensityPath(timestamps, xNew, baseline, top) {
  const [d0, d1] = xNew.domain()
  const t0 = d0.getTime()
  const t1 = d1.getTime()
  const bandwidth = (t1 - t0) * DENSITY_BANDWIDTH_FRACTION
  if (bandwidth === 0 || timestamps.length === 0) return {path: ''}

  // Only events within kernel reach can contribute
  const relevant = timestamps.filter(
    ts => ts >= t0 - bandwidth && ts <= t1 + bandwidth
  )
  if (relevant.length === 0) return {path: ''}

  const step = (t1 - t0) / N_DENSITY_SAMPLES
  let maxDensity = 0
  const densityValues = []

  for (let i = 0; i <= N_DENSITY_SAMPLES; i++) {
    const t = t0 + i * step
    let d = 0
    for (const ts of relevant) d += epanechnikov(bandwidth, t - ts)
    d /= timestamps.length
    densityValues.push(d)
    if (d > maxDensity) maxDensity = d
  }

  if (maxDensity === 0) return {path: ''}

  const scale = (baseline - top) / maxDensity
  const x0 = xNew(d0)
  const x1 = xNew(d1)

  let path = `M ${x0},${baseline}`
  for (let i = 0; i <= N_DENSITY_SAMPLES; i++) {
    const px = xNew(new Date(t0 + i * step))
    const py = baseline - densityValues[i] * scale
    path += ` L ${px},${py}`
  }
  path += ` L ${x1},${baseline} Z`

  return {path}
}

export function Timeline(
  events,
  {
    width = 800,
    height = 80,
    locale = 'en',
    onZoomEnd = null,
    onDotClick = null,
    onDetailClick = null,
  } = {}
) {
  const innerWidth = Math.max(0, width - MARGIN.left - MARGIN.right)
  const validEvents = events.filter(e => e.jsDate != null)

  const [start, end] = computeInitialDomain(validEvents)
  const x = scaleTime().domain([start, end]).range([0, innerWidth])

  const MS_PER_CENTURY = 100 * 365.25 * 24 * 3600 * 1000
  const MS_PER_WEEK = 7 * 24 * 3600 * 1000
  const MIN_ZOOM_CENTURIES = 10
  const MAX_ZOOM_WEEKS = 2

  function updateScaleExtent() {
    const [d0, d1] = x.domain()
    const span = d1 - d0
    zoomBehavior.scaleExtent([
      span / (MIN_ZOOM_CENTURIES * MS_PER_CENTURY),
      span / (MAX_ZOOM_WEEKS * MS_PER_WEEK),
    ])
  }

  const intlLocale = normalizeLocale(locale)
  const formatters = {
    fmtDay: new Intl.DateTimeFormat(intlLocale, {
      day: 'numeric',
      month: 'short',
    }),
    fmtMonth: new Intl.DateTimeFormat(intlLocale, {
      month: 'short',
      year: 'numeric',
    }),
    fmtYear: new Intl.DateTimeFormat(intlLocale, {year: 'numeric'}),
  }

  const axis = axisBottom(x)
    .ticks(Math.max(2, Math.floor(innerWidth / 100)))
    .tickPadding(8)
    .tickFormat(date => tickLabel(date, formatters))

  const svg = create('svg')
    .attr('width', width)
    .attr('height', height)
    .attr('style', 'display: block; user-select: none;')

  svg.append('style').text(`
    .domain, .tick line {
      stroke: var(--grampsjs-body-font-color-50);
      stroke-width: 1.5;
    }
    .tick text {
      fill: var(--grampsjs-body-font-color-50);
      font-weight: 550;
    }
    .event-dot {
      opacity: 0.6;
    }
    .density-area {
      fill: var(--md-sys-color-primary);
      opacity: 0.15;
    }
    .event-detail {
      cursor: pointer;
    }
    .detail-line {
      stroke: var(--grampsjs-body-font-color-50);
      stroke-width: 1;
      opacity: 0.35;
    }
    .detail-summary {
      fill: var(--grampsjs-body-font-color);
      font-size: ${LABEL_FONT_SIZE}px;
      font-weight: 550;
      font-family: var(--grampsjs-body-font-family);
    }
    .detail-date {
      fill: var(--grampsjs-body-font-color-50);
      font-size: ${LABEL_FONT_SIZE}px;
      font-family: var(--grampsjs-body-font-family);
    }
  `)

  const defs = svg.append('defs')

  defs
    .append('clipPath')
    .attr('id', 'timeline-data-clip')
    .append('rect')
    .attr('width', innerWidth)
    .attr('height', height - MARGIN.bottom + DOT_RADIUS)

  // The detail labels need a clip of their own. They reach well above and below
  // the band the dots and the density curve live in, so sharing the data clip
  // silently ate every label that stacked past it. This one spans the full
  // height, and runs into the right margin so a label near the right edge is not
  // cut mid-word.
  defs
    .append('clipPath')
    .attr('id', 'timeline-label-clip')
    .append('rect')
    .attr('width', width - MARGIN.left)
    .attr('height', height)

  const axisY = Math.round(height / 2)
  const dotY = axisY
  const densityBaseline = axisY
  const densityTop = axisY - 48
  const labelAboveBase = densityTop - LABEL_LEVEL_GAP - LABEL_HEIGHT
  const labelBelowBase = axisY + 44 // 44px clears tick labels below axis
  const LABEL_LEVEL_STEP = LABEL_HEIGHT + LABEL_LEVEL_GAP
  // How many stacking levels actually fit on each side. Without a ceiling the
  // placement loop below allocated a fresh level per label and walked straight
  // off the top and bottom of the chart. A label's block runs from
  // labelY - LABEL_FONT_SIZE (top of the first line) down by LABEL_HEIGHT.
  //
  // Counts, not maximum indices: on a short chart even level 0 can fail to fit,
  // and a clamped index would still have permitted it.
  const levelsThatFit = span =>
    span < 0 ? 0 : Math.floor(span / LABEL_LEVEL_STEP) + 1
  const aboveLevels = levelsThatFit(
    labelAboveBase - LABEL_FONT_SIZE - MARGIN.top
  )
  const belowLevels = levelsThatFit(
    height + LABEL_FONT_SIZE - LABEL_HEIGHT - labelBelowBase
  )
  let timestamps = validEvents.map(e => e.jsDate.getTime())
  let eventByHandle = new Map(validEvents.map(e => [e.handle, e]))

  let currentX = x

  const dataGroup = svg
    .append('g')
    .attr('transform', `translate(${MARGIN.left},0)`)
    .attr('clip-path', 'url(#timeline-data-clip)')

  const densityPath = dataGroup
    .append('path')
    .attr('class', 'density-area')
    .attr(
      'd',
      buildDensityPath(timestamps, x, densityBaseline, densityTop).path
    )

  // A sibling of dataGroup rather than a child: clip paths intersect down the
  // tree, so nesting this inside the data clip would reimpose it. Kept in the
  // same document position so the labels still paint under the axis and dots.
  const detailGroup = svg
    .append('g')
    .attr('class', 'detail-group')
    .attr('transform', `translate(${MARGIN.left},0)`)
    .attr('clip-path', 'url(#timeline-label-clip)')

  const axisGroup = svg
    .append('g')
    .attr('transform', `translate(${MARGIN.left},${axisY})`)
    .call(axis)
    .style('font-size', '14px')
    .style('font-family', 'var(--grampsjs-body-font-family)')

  // Dots appended after the axis so they render on top and remain clickable
  const dotGroup = svg
    .append('g')
    .attr('transform', `translate(${MARGIN.left},0)`)
    .attr('clip-path', 'url(#timeline-data-clip)')

  const applyDotAttrs = (sel, xScale) =>
    sel
      .attr('d', d =>
        dotShapePath(d.modifier ?? 0, xScale(d.jsDate), dotY, DOT_RADIUS)
      )
      .attr('fill', d =>
        isHollow(d) ? 'none' : EVENT_TYPE_COLOR[d.eventType] ?? COLOR_OTHER
      )
      .attr('stroke', d => EVENT_TYPE_COLOR[d.eventType] ?? COLOR_OTHER)
      .attr('stroke-width', d => (isHollow(d) ? 1.5 : 0))

  dotGroup
    .selectAll('.event-dot')
    .data(validEvents, d => d.handle)
    .join('path')
    .attr('class', 'event-dot')
    .call(applyDotAttrs, x)
    .style('cursor', onDotClick ? 'pointer' : null)
    .on(
      'click',
      onDotClick
        ? (event, d) => {
            event.stopPropagation()
            onDotClick(d.handle)
          }
        : null
    )

  function repositionDetails(xScale) {
    const nodes = []
    detailGroup.selectAll('.event-detail').each(function (d) {
      const event = eventByHandle.get(d.handle)
      if (!event?.jsDate) return
      nodes.push({el: this, d, cx: xScale(event.jsDate)})
    })

    // Right to left, so each level's occupied span grows leftwards and a new
    // label only has to clear the left-most thing already on that level.
    nodes.sort((a, b) => b.cx - a.cx)

    // Per level, the left edge of the run of labels placed there so far.
    const aboveEdge = []
    const belowEdge = []

    for (const {el, cx} of nodes) {
      // Its dot has been panned out of the plot: the text would be left hanging
      // at the edge with nothing to point at, so drop it. The view refetches
      // details for the new domain once the gesture settles, but that is
      // debounced and this runs on every frame.
      if (cx < 0 || cx > innerWidth) {
        select(el).style('display', 'none')
        continue
      }
      const textEl = select(el).select('text').node()
      const width = textEl ? textEl.getBBox().width || 0 : 0
      // The label occupies cx (where its leader line drops) to the end of its
      // text. It fits a level when its right end clears what is already there.
      const labelRight = cx + 6 + width
      const fits = edge => labelRight + LABEL_H_GAP <= (edge ?? Infinity)

      let chosenLevel = 0
      let chosenSide = 'above'
      let placed = false
      const levelCount = Math.max(aboveLevels, belowLevels)

      for (let lvl = 0; lvl < levelCount && !placed; lvl++) {
        if (lvl < aboveLevels && fits(aboveEdge[lvl])) {
          chosenLevel = lvl
          chosenSide = 'above'
          placed = true
        } else if (lvl < belowLevels && fits(belowEdge[lvl])) {
          chosenLevel = lvl
          chosenSide = 'below'
          placed = true
        }
      }

      // Nowhere left to put it. Hiding beats drawing it on top of another label
      // or off the edge of the chart, which is what used to happen.
      select(el).style('display', placed ? null : 'none')
      if (!placed) {
        continue
      }

      const labelY =
        chosenSide === 'above'
          ? labelAboveBase - chosenLevel * LABEL_LEVEL_STEP
          : labelBelowBase + chosenLevel * LABEL_LEVEL_STEP

      if (chosenSide === 'above') aboveEdge[chosenLevel] = cx
      else belowEdge[chosenLevel] = cx

      select(el)
        .select('.detail-line')
        .attr('x1', cx)
        .attr('x2', cx)
        .attr('y2', labelY - LABEL_FONT_SIZE)
      select(el)
        .select('text')
        .attr('x', cx + 6)
        .attr('y', labelY)
      select(el)
        .selectAll('tspan')
        .attr('x', cx + 6)
    }
  }

  function updateDetails(details) {
    detailGroup
      .selectAll('.event-detail')
      .data(Object.values(details), d => d.handle)
      .join(
        enter => {
          const g = enter
            .append('g')
            .attr('class', 'event-detail')
            .style('opacity', 0)
          g.append('line').attr('class', 'detail-line').attr('y1', axisY)
          const text = g.append('text')
          text.append('tspan').attr('class', 'detail-summary').attr('dy', 0)
          text.append('tspan').attr('class', 'detail-date').attr('dy', '1.4em')
          g.call(attachPreviewHandlers, el => select(el).select('text').node())
          if (onDetailClick) {
            g.on('click', (event, d) => {
              event.stopPropagation()
              onDetailClick(d.gramps_id)
            })
          }
          g.transition().duration(300).style('opacity', 1)
          return g
        },
        update => update,
        exit => exit.transition().duration(200).style('opacity', 0).remove()
      )
      .each(function (d) {
        select(this)
          .select('.detail-summary')
          .text(d.profile?.summary || '')
        select(this)
          .select('.detail-date')
          .text(d.profile?.date || '')
      })
    requestAnimationFrame(() => repositionDetails(currentX))
  }

  let rafId = null
  let pendingTransform = zoomIdentity

  const zoomBehavior = d3zoom()
    .scaleExtent([1, 1000])
    .on('zoom', ({transform}) => {
      const xNew = transform.rescaleX(x)
      axisGroup.call(axis.scale(xNew))
      pendingTransform = transform
      if (!rafId) {
        rafId = requestAnimationFrame(() => {
          const xRaf = pendingTransform.rescaleX(x)
          currentX = xRaf
          dotGroup.selectAll('.event-dot').call(applyDotAttrs, xRaf)
          const {path} = buildDensityPath(
            timestamps,
            xRaf,
            densityBaseline,
            densityTop
          )
          densityPath.attr('d', path)
          repositionDetails(xRaf)
          rafId = null
        })
      }
    })
    .on('end', ({transform}) => {
      if (onZoomEnd) onZoomEnd(transform.rescaleX(x).domain(), innerWidth)
    })

  svg.call(zoomBehavior)
  updateScaleExtent()

  if (onDotClick) svg.on('click', () => onDotClick(null))

  if (onZoomEnd)
    requestAnimationFrame(() => onZoomEnd([start, end], innerWidth))

  const pan = dx =>
    svg.transition().duration(200).call(zoomBehavior.translateBy, dx, 0)

  function updateEvents(newEvents) {
    const newValid = newEvents.filter(e => e.jsDate != null)
    const wasEmpty = timestamps.length === 0
    timestamps = newValid.map(e => e.jsDate.getTime())
    eventByHandle = new Map(newValid.map(e => [e.handle, e]))
    if (wasEmpty && newValid.length > 0) {
      const [newStart, newEnd] = computeInitialDomain(newValid)
      x.domain([newStart, newEnd])
      updateScaleExtent()
      axisGroup.call(axis.scale(x))
      svg.call(zoomBehavior.transform, zoomIdentity)
      if (onZoomEnd)
        requestAnimationFrame(() => onZoomEnd([newStart, newEnd], innerWidth))
    }
    dotGroup
      .selectAll('.event-dot')
      .data(newValid, d => d.handle)
      .join(
        enter =>
          enter
            .append('path')
            .attr('class', 'event-dot')
            .call(applyDotAttrs, currentX)
            .style('cursor', onDotClick ? 'pointer' : null)
            .on(
              'click',
              onDotClick
                ? (event, d) => {
                    event.stopPropagation()
                    onDotClick(d.handle)
                  }
                : null
            ),
        update => update.call(applyDotAttrs, currentX),
        exit => exit.remove()
      )
    const {path} = buildDensityPath(
      timestamps,
      currentX,
      densityBaseline,
      densityTop
    )
    densityPath.attr('d', path)
    if (onZoomEnd) onZoomEnd(currentX.domain(), innerWidth)
  }

  return {
    node: svg.node(),
    updateEvents,
    updateDetails,
    zoomIn: () => svg.transition().duration(300).call(zoomBehavior.scaleBy, 2),
    zoomOut: () =>
      svg.transition().duration(300).call(zoomBehavior.scaleBy, 0.5),
    reset: () =>
      svg.transition().duration(300).call(zoomBehavior.transform, zoomIdentity),
    panLeft: () => pan(innerWidth * 0.2),
    panRight: () => pan(-innerWidth * 0.2),
    scrollToDate: date => {
      const MS_PER_YEAR = 365.25 * 24 * 3600 * 1000
      const span = MS_PER_YEAR
      const t = date.getTime()
      const d0 = new Date(t - span / 2)
      const d1 = new Date(t + span / 2)
      const k = innerWidth / (x(d1) - x(d0))
      svg
        .transition()
        .duration(600)
        .call(
          zoomBehavior.transform,
          zoomIdentity.scale(k).translate(-x(d0), 0)
        )
    },
  }
}
