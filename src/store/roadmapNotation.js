// Shared chart style for qubit roadmaps, used by all the graphs:
// - Filled dots are demonstrated machines that exist.
// - Hollow dots are projected points from the vendor's roadmap.
// - Lines are solid up to the last demonstrated point (confirmed) and dashed
//   after it, where they are predictions: first the vendor's projected
//   points, then the extrapolation past the roadmap.
// - Lines also turn bold after the last roadmap point, where values are
//   extrapolated. The hardware comparison makes them bold after the QEA year.
// - A grey band shades the years after the roadmap. "Roadmap" and "Beyond
//   roadmap" label the two sides of its edge, at the top.
// - Physical qubits are light red and logical qubits are dark red.
// Values are stored as log10 of the qubit count.
import * as utils from './utils'

export const QUBIT_COLORS = { physical: '#E57373', logical: '#a32035' }
const BAND_COLOR = 'rgba(17, 24, 39, 0.04)'
const BAND_TEXT = '#6b7280'
// Dash pattern for the predicted part of a line: projected roadmap points
// and the extrapolation after them.
export const PROJECTED_DASH = 'ShortDash'

// CSS classes for the bold part of a line. Highcharts can't change the line
// width here, so style.css does it.
export const BOLD = 'line-bold'
export const BOLD_THIN = 'line-bold-thin'

// Highcharts zones that make a line bold from x onward. If x is null or not
// finite, the line is never bold.
export function boldAfterZones(x, from = -Infinity, className = BOLD) {
    if (x === null || x === undefined || !Number.isFinite(x)) return []
    if (x <= from) return [{ className }]
    return [{ value: x }, { className }]
}

export function qubitColor(unit) {
    return unit === 'logical' ? QUBIT_COLORS.logical : QUBIT_COLORS.physical
}

export function qubitUnitLabel(unit) {
    return unit === 'logical' ? 'Logical qubits' : 'Physical qubits'
}

// Turns a roadmap { year: qubits } into [year, log10 qubits] pairs, sorted by year.
export function roadmapPoints(roadmap) {
    return Object.entries(roadmap || {})
        .map(([year, count]) => [Number(year), Math.log10(Number(count))])
        .filter(([year, log]) => Number.isFinite(year) && Number.isFinite(log))
        .sort((a, b) => a[0] - b[0])
}

// Whether a point is demonstrated or projected. Points default to projected.
export function pointType(dataPointTypes, year) {
    return dataPointTypes?.[year] === 'demonstrated' ? 'demonstrated' : 'projected'
}

// Chart series for the roadmap's demonstrated and projected points.
export function roadmapPointSeries(roadmap, dataPointTypes, color) {
    const points = roadmapPoints(roadmap)
    const dataLabels = {
        enabled: true,
        useHTML: true,
        formatter() { return utils.toBase10HTML(this.y) },
        color,
        style: { fontSize: '10px', fontWeight: 'normal', color, textOutline: 'none' },
    }
    const series = (type, fillColor) => ({
        name: type === 'demonstrated' ? 'Demonstrated (built)' : 'Projected (vendor roadmap)',
        type: 'scatter',
        color,
        // Dots only, no line.
        lineWidth: 0,
        data: points.filter(([year]) => pointType(dataPointTypes, year) === type),
        marker: { enabled: true, symbol: 'circle', radius: 5, fillColor, lineColor: color, lineWidth: 2 },
        // Projected values are written in italics, demonstrated ones upright.
        dataLabels: type === 'demonstrated'
            ? { ...dataLabels, style: { ...dataLabels.style, fontWeight: 'bold' } }
            : { ...dataLabels, style: { ...dataLabels.style, fontStyle: 'italic' } },
        zIndex: 5,
    })
    return [series('demonstrated', color), series('projected', '#ffffff')]
}

// First and last roadmap years, or null if there are no points.
export function roadmapSpan(roadmap) {
    const points = roadmapPoints(roadmap)
    return points.length ? [points[0][0], points.at(-1)[0]] : null
}

// First year of the Quantum Timelines graph: the roadmap's first point, so
// the machines already built are shown, but never later than the current
// year and never more than maxBack years before it.
export function timelineStartYear(roadmap, now = new Date().getFullYear(), maxBack = 10) {
    const span = roadmapSpan(roadmap)
    if (!span) return now
    return Math.max(Math.min(span[0], now), now - maxBack)
}

// Last demonstrated roadmap year, or null if no point is demonstrated.
export function lastDemonstratedYear(roadmap, dataPointTypes) {
    const years = roadmapPoints(roadmap)
        .map(([year]) => year)
        .filter(year => pointType(dataPointTypes, year) === 'demonstrated')
    return years.length ? years.at(-1) : null
}

// Zones for a line drawn from a roadmap: solid up to the last demonstrated
// point, dashed after it (projected points and extrapolation), and also bold
// after the roadmap. Without dataPointTypes the roadmap part stays solid and
// only the extrapolation is dashed.
export function roadmapZones(roadmap, className = BOLD, dataPointTypes = null) {
    const span = roadmapSpan(roadmap)
    if (!span) return []
    const beyond = { className, dashStyle: PROJECTED_DASH }
    if (!dataPointTypes) return [{ value: span[1] }, beyond]
    const demonstrated = lastDemonstratedYear(roadmap, dataPointTypes)
    const zones = []
    if (demonstrated !== null) zones.push({ value: demonstrated })
    if (demonstrated === null || demonstrated < span[1]) zones.push({ value: span[1], dashStyle: PROJECTED_DASH })
    zones.push(beyond)
    return zones
}

// Labels for the two sides of the line or band edge where a roadmap ends,
// at the top, where lines rarely run. fitRoadmapLabels hides one that
// doesn't fit. arrows: "Roadmap ←" and "Beyond roadmap →", for a plain line.
export function roadmapSideLabels(arrows = false) {
    const style = { color: BAND_TEXT, fontSize: '11px' }
    const common = { verticalAlign: 'top', rotation: 0, y: 14, style }
    return {
        roadmap: { ...common, text: arrows ? '\u2190 Roadmap' : 'Roadmap', align: 'right', textAlign: 'right', x: -6 },
        beyond: { ...common, text: arrows ? 'Beyond roadmap \u2192' : 'Beyond roadmap', align: 'left', textAlign: 'left', x: 6 },
    }
}

// Grey bands that shade the years outside the roadmap, with "Roadmap" and
// "Beyond roadmap" on either side of the band's edge. The roadmap side has an
// invisible band so it can carry its label.
export function beyondRoadmapBands(roadmap, axisStart = new Date().getFullYear()) {
    const span = roadmapSpan(roadmap)
    if (!span) return []
    const labels = roadmapSideLabels()
    const custom = { roadmapLabel: true }
    const before = span[0] > axisStart ? [{ from: axisStart - 1000, to: span[0], color: BAND_COLOR }] : []
    const during = { from: before.length ? span[0] : axisStart - 1000, to: span[1], color: 'transparent', label: labels.roadmap, custom }
    const after = { from: span[1], to: span[1] + 1000, color: BAND_COLOR, label: labels.beyond, custom }
    return [...before, during, after]
}

// Call from a chart's render event. Hides a "Roadmap" or "Beyond roadmap"
// label that would run past the plot area (when the roadmap ends near the
// edge of the axis), out of its own band (a short roadmap that starts after
// the axis does), or into another label on the x axis, such as a QEA line's.
// Labels are measured where they are drawn, so charts that call this turn off
// redraw animation (chart.animation: false); otherwise a label would be
// measured at its old position while it moves, for example when zooming.
export function fitRoadmapLabels(chart) {
    const axis = chart.xAxis[0]
    const items = (axis?.plotLinesAndBands || []).filter(item => item.label)
    const origin = chart.container.getBoundingClientRect()
    const box = item => {
        const r = item.label.element.getBoundingClientRect()
        return { left: r.left - origin.left, right: r.right - origin.left, top: r.top - origin.top, bottom: r.bottom - origin.top }
    }
    const others = items.filter(item => !item.options.custom?.roadmapLabel).map(box)
    const overlaps = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
    for (const item of items.filter(item => item.options.custom?.roadmapLabel)) {
        const b = box(item)
        // A band's label stays within the band; a line's within the plot.
        let left = chart.plotLeft, right = chart.plotLeft + chart.plotWidth
        if (item.options.from !== undefined && item.options.to !== undefined) {
            left = Math.max(left, axis.toPixels(item.options.from))
            right = Math.min(right, axis.toPixels(item.options.to))
        }
        const inside = b.left >= left - 1 && b.right <= right + 1
        item.label.attr({ opacity: inside && !others.some(o => overlaps(b, o)) ? 1 : 0 })
    }
}

// Tick spacing for a year axis: whole years, with at most about eight labels.
export function yearTickInterval(range) {
    return Math.max(1, Math.ceil(range / 8))
}

// Whether a year's value is a roadmap point, interpolated or extrapolated.
export function yearKind(roadmap, dataPointTypes, year) {
    const points = roadmapPoints(roadmap)
    if (points.some(([y]) => y === year)) return pointType(dataPointTypes, year)
    if (!points.length || year < points[0][0] || year > points.at(-1)[0]) return 'extrapolated'
    return 'interpolated'
}
