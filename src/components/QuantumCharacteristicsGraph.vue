<script setup>

import Highcharts, { Legend, color } from 'highcharts'
import highchartsMore from 'highcharts/highcharts-more';
import highchartsAnnotations from 'highcharts/modules/annotations';
highchartsAnnotations(Highcharts);
highchartsMore(Highcharts);
import { Chart } from 'highcharts-vue'
import { ref, defineProps, watch } from 'vue';
import * as utils from "../store/utils"
import {
    QUBIT_COLORS, qubitColor, qubitUnitLabel, roadmapPointSeries, roadmapZones,
    roadmapSpan, yearTickInterval, roadmapSideLabels, fitRoadmapLabels,
} from '../store/roadmapNotation'

const currentYear = new Date().getFullYear();
const PROBLEM_SIZE_COLOR = '#8b0000'

// Plot background: off-white, so the plot stands out from the white page.
const PLOT_BACKGROUND = '#f7f6f3'
// Sections between the QEA lines, lightest before any advantage and darkest
// once quantum is both faster and cheaper.
const SECTION_SHADES = ['rgba(31, 41, 55, 0)', 'rgba(31, 41, 55, 0.04)', 'rgba(31, 41, 55, 0.085)']
const BEYOND_ROADMAP_COLOR = '#6b7280'

// Runs after every render: draws a short dash on the y axis at each line's
// starting value with that value next to it, hides axis labels the values
// would cover, keeps the two QEA line labels from running into each other,
// and hides a roadmap label that doesn't fit.
function decorate() {
    const chart = this
    const yAxis = chart.yAxis[0]
    chart.startTicks?.destroy()
    const group = chart.startTicks = chart.renderer.g('start-ticks').attr({ zIndex: 7 }).add()

    // Each line's value at the left edge of the plot.
    const starts = chart.series
        .filter(series => series.visible && series.options.custom?.startTick)
        .map(series => {
            const first = series.points.find(p => p.y != null && p.x >= chart.xAxis[0].min)
            return first && { y: first.y, color: series.color, py: yAxis.toPixels(first.y) }
        })
        .filter(start => start && start.py >= chart.plotTop - 1 && start.py <= chart.plotTop + chart.plotHeight + 1)
        .sort((a, b) => a.py - b.py)

    // Space the value labels at least a line apart.
    const LINE = 15
    starts.forEach((start, i) => {
        start.labelY = i ? Math.max(start.py, starts[i - 1].labelY + LINE) : start.py
    })
    const bottom = chart.plotTop + chart.plotHeight + 6
    for (let i = starts.length - 1; i >= 0; i--) {
        const limit = i === starts.length - 1 ? bottom : starts[i + 1].labelY - LINE
        starts[i].labelY = Math.min(starts[i].labelY, limit)
    }

    const x = chart.plotLeft
    starts.forEach(start => {
        chart.renderer.path(['M', x - 9, start.py, 'L', x + 5, start.py])
            .attr({ stroke: start.color, 'stroke-width': 2.5 }).add(group)
        chart.renderer.text(utils.toBase10HTML(start.y), x - 12, start.labelY + 4, true)
            .css({ color: start.color, fontSize: '11px', fontWeight: 'bold' })
            .attr({ align: 'right' }).add(group)
    })

    // Hide the regular axis labels that a starting value would cover.
    Object.values(yAxis.ticks).forEach(tick => {
        if (!tick.label) return
        const py = yAxis.toPixels(tick.pos)
        const covered = starts.some(start => Math.abs(start.labelY - py) < LINE)
        tick.label.css({ opacity: covered ? 0 : 1 })
    })

    // If the two QEA line labels collide, put the earlier one left of its line.
    const lines = (chart.xAxis[0].plotLinesAndBands || []).filter(line => line.options.custom?.qeaLine && line.label)
    if (lines.length === 2) {
        const [a, b] = lines.sort((l, r) => l.options.value - r.options.value)
        const xA = chart.xAxis[0].toPixels(a.options.value)
        const widthA = a.label.getBBox().width
        // Plot line labels are placed by their x attribute. Reset A to the
        // right of its line first, then move it left if it reaches B.
        a.label.attr({ x: xA + 5, 'text-anchor': 'start' })
        const leftOfB = b.label.alignAttr?.x ?? (chart.xAxis[0].toPixels(b.options.value) + 5)
        if (xA + 5 + widthA > leftOfB - 4) {
            a.label.attr({ x: xA - 5, 'text-anchor': 'end' })
        }
    }

    // Hide a roadmap label that runs off the plot or into a QEA label.
    fitRoadmapLabels(chart)
}

const props = defineProps({
    data: Object,
})

function processDataToGraph(data) {
    // data contains classicalCostSteps, classicalSteps, quantumCostSteps, quantumSteps, stepCostStar, nCostStar, stepStar, nStar
    // the steps ara list of lists of the form [problem size, step]
    // I want to round the problem sizes to 2 decimal places, and remove duplicates
    let nStar = utils.round(data.nStar, 2)
    let nCostStar = utils.round(data.nCostStar, 2)
    let tStar = utils.round(data.tStar, 2)
    let tCostStar = utils.round(data.tCostStar, 2)


    const maxX = Math.max(tCostStar, tStar) + 1

    let problemSize = data.quantumFeasible.filter(step => step[0] <= maxX)
    const logQubitsNeeded = utils.createLogQubitsNeeded(data.qubitsNeeded)
    const logicalQubits = problemSize.map(point => [point[0], Math.max(logQubitsNeeded(point[1]), 0)])
    // A roadmap in logical qubits has no physical qubit counts.
    const roadmapUnit = data.roadmapUnit === 'logical' ? 'logical' : 'physical'
    const physicalQubits = roadmapUnit === 'physical'
        ? problemSize.map(point => [point[0], utils.getPhysicalQubits(point[0], data.roadmap, data.extrapolationType)])
        : []

    const maxY = Math.max(...problemSize.map(point => point[1]), ...logicalQubits.map(point => point[1]), ...physicalQubits.map(point => point[1]))


    const startYear = Number.isFinite(data.startYear) ? data.startYear : currentYear
    return {
        startYear,
        problemSize, logicalQubits, tStar, nStar, tCostStar, nCostStar, maxY, maxX, physicalQubits,
        roadmap: data.roadmap, dataPointTypes: data.dataPointTypes || {}, roadmapUnit,
    }
}

let data = processDataToGraph(props.data)

const key = ref(0);



const chartOptions = {
    chart: {
        zooming: {
            type: 'xy',

        },
        // No redraw animation, so fitRoadmapLabels measures labels where they end up.
        animation: false,

        marginRight: 180,
        plotBackgroundColor: PLOT_BACKGROUND,
        plotBorderColor: '#d1d5db',
        plotBorderWidth: 1,
        events: { render: decorate },
    },
    credits: {
        enabled: false
    },
    title: {
        text: 'Quantum Timelines',
        style: {
            fontSize: '14px'
        }
    },
    // legend: false,
    tooltip: {
        useHTML: true,
        shared: true,
        crosshairs: true,
        shadow: false,
        backgroundColor: 'transparent',
        positioner: function (labelWidth, labelHeight, point) {
            const chart = this.chart;
            const x = Math.max(chart.plotLeft, Math.min(
                point.plotX + chart.plotLeft - labelWidth / 2,
                chart.plotLeft + chart.plotWidth - labelWidth
            ));
            const y = chart.plotTop + chart.plotHeight + 10;
            return { x, y };
        },
        formatter: function () {

            const year = utils.round(this.points[0].x, data.maxX - currentYear <= 5 ? 1 : 0)


            return `
            <div class="flex flex-col gap-1 bg-white p-2 rounded-lg shadow-md">
                <p class="text-gray-700 mb-1 font-bold"><span >${year}</span></p>
                ${this.points.map(point => `<div class="flex items-center gap-1">
                        <span class="w-4 h-[2px]" style="background-color: ${point.series.color};"></span>
                        <span class="flex-1 gap-1 flex justify-between" >${point.series.name === 'Classical' ? 'Classical Steps/Cost' : point.series.name}: <span class="min-w-[5ch] text-gray-700 font-bold">${utils.toBase10HTML(point.y)}</span></span>
                        </div>`).join('')
                }
            </div>
            `
        }
    },
    xAxis: {
        title: {
            text: 'Year'
        },
        type: 'linear',
        labels: {

            useHTML: true,
            formatter: function () {
                return this.value.toFixed(2);
            }
        },
        min: currentYear,
        max: data.maxX,
        plotLines: [{
            value: data.tStar,
            color: 'rgba(0,45,157,1)',
            width: 2,
            label: {
                text: 'Quantum faster',
                style: {
                    color: 'rgba(0,45,157,1)'
                }
            }
        },
        {
            value: data.tCostStar,
            color: 'rgba(48,158,244,1)',
            width: 2,
            align: 'left',

            label: {
                text: 'Quantum cheaper',
                align: 'left',

                style: {
                    color: 'rgba(48,158,244,1)'
                }
            }
        },
        ]
    },
    yAxis: {
        title: {
            text: ''
        },
        type: 'linear',
        labels: {

            useHTML: true,
            formatter: function () {
                // return `10<sup>${this.value}</sup>`;
                return utils.toBase10HTML(this.value);
            }
        },
        min: 0,
        gridLineWidth: 1,
        gridLineColor: 'rgba(255,255,255,0.9)',
        gridZIndex: -1,
        // Short marks on the axis at each labelled value.
        tickWidth: 1,
        tickLength: 5,
        tickColor: '#9ca3af',
        lineWidth: 1,
        lineColor: '#9ca3af',
        endOnTick: false,
        maxPadding: 0.2,

    },
    plotOptions: {
        areaspline: {
            fillOpacity: 0.5,
            threshold: 20
        },
        series: {
            labels: {
                connectorAllowed: false
            },
            lineWidth: 2,
            animation: false,

        },
        scatter: {
            dataLabels: {
                color: 'black',
                verticalAlign: 'bottom',
                enabled: true
            },
            enableMouseTracking: false,
            marker: {
                enabled: true
            }
        }
    },
    series: [

    ]
}

watch(() => props.data, async () => {
    // console.log(props.data)
    data = processDataToGraph(props.data)
    updateGraph()

    key.value += 1;
}, { immediate: true, deep: true })


function updateGraph() {
    if (data.tStar <= 0) {
        chartOptions.yAxis.max = 100
    } else {
    }
    chartOptions.xAxis.max = data.maxX
    // The graph starts at the roadmap's first point (timelineStartYear in
    // roadmapNotation.js), so built machines show before today.
    const firstYear = data.startYear
    chartOptions.xAxis.min = firstYear
    const lastYear = data.maxX
    const mid = parseInt((data.maxX - firstYear) / 2) + firstYear
    // Use whole-year ticks when there is room, so roadmap points line up with
    // their year.
    if (lastYear - firstYear > 3) {
        chartOptions.xAxis.tickPositions = undefined
        chartOptions.xAxis.tickInterval = yearTickInterval(lastYear - firstYear)
    } else {
        chartOptions.xAxis.tickInterval = undefined
        chartOptions.xAxis.tickPositions = [
            firstYear,
            (firstYear + mid) / 2,
            mid,
            (mid + lastYear) / 2,
            lastYear
        ]
    }
    chartOptions.xAxis.labels = {

        useHTML: true,
        formatter: function () {
            if (lastYear - firstYear > 3)
                return this.value.toFixed(0);
            if (lastYear - firstYear > 1)
                return utils.yearToQuarter(this.value);
            return utils.yearToMonth(this.value);
        }
    }
    // Vertical lines at the QEA years. decorate() moves the earlier label to
    // the left of its line if the two labels would collide.
    const fasterFirst = data.tStar < data.tCostStar
    const qeaLine = (value, color, text) => ({
        value,
        color,
        width: 2,
        zIndex: 3,
        custom: { qeaLine: true },
        label: { align: 'left', x: 5, rotation: 0, text, style: { color } },
    })
    const qeaLines = [
        qeaLine(data.tStar, 'rgba(0,45,157,1)', fasterFirst ? '<br>Quantum<br>Faster' : '<br>Quantum<br>Faster and Cheaper'),
        qeaLine(data.tCostStar, 'rgba(48,158,244,1)', fasterFirst ? '<br>Quantum<br>Faster and Cheaper' : '<br>Quantum<br>Cheaper'),
    ]
    // Where the roadmap ends: a dashed line with "Roadmap" on its left and
    // "Beyond roadmap" on its right, at the top. The left label rides on a
    // second, invisible line at the same year.
    const span = roadmapSpan(data.roadmap)
    const sideLabels = roadmapSideLabels(true)
    const roadmapEnd = span ? [{
        value: span[1],
        color: BEYOND_ROADMAP_COLOR,
        width: 1,
        dashStyle: 'Dash',
        zIndex: 2,
        custom: { roadmapLabel: true },
        label: sideLabels.beyond,
    }, {
        value: span[1],
        width: 0,
        zIndex: 2,
        custom: { roadmapLabel: true },
        label: sideLabels.roadmap,
    }] : []
    // A line at today when the graph starts earlier.
    const today = firstYear < currentYear ? [{
        value: currentYear,
        color: '#9ca3af',
        width: 1,
        dashStyle: 'Dot',
        zIndex: 2,
        label: {
            text: 'Today',
            align: 'left',
            verticalAlign: 'bottom',
            rotation: 0,
            x: 4,
            y: -6,
            style: { color: BEYOND_ROADMAP_COLOR, fontSize: '11px' },
        },
    }] : []
    chartOptions.xAxis.plotLines = [...qeaLines, ...roadmapEnd, ...today]

    // Shade the sections between the QEA lines, light to dark left to right.
    const edges = [currentYear - 1000, ...[data.tStar, data.tCostStar].filter(Number.isFinite).sort((a, b) => a - b), currentYear + 1000]
    chartOptions.xAxis.plotBands = edges.slice(0, -1).map((from, i) => ({
        from,
        to: edges[i + 1],
        // With one QEA year there are two sections: lightest, then darkest.
        color: edges.length === 4 ? SECTION_SHADES[i] : SECTION_SHADES[i === 0 ? 0 : 2],
    }))



    // Label each series at the end of its line.
    function withEndLabel(points, name, color) {
        const last = points.at(-1)
        if (!last) return points
        return [...points, {
            x: last[0],
            y: last[1],
            dataLabels: {
                enabled: true,
                align: 'left',
                x: 3,
                verticalAlign: 'middle',
                overflow: false,
                crop: false,
                color,
                shadow: false,
                style: { fontSize: '12px', fontWeight: 'bold', textOutline: 'none' },
                formatter: () => name,
            },
        }]
    }

    function lineSeries(name, points, color) {
        return {
            name,
            data: withEndLabel(points, name, color),
            color,
            zoneAxis: 'x',
            zones: roadmapZones(data.roadmap, undefined, data.dataPointTypes),
            custom: { startTick: true },
            marker: { enabled: false, symbol: 'circle' },
        }
    }

    chartOptions.series = [
        lineSeries(qubitUnitLabel('logical'), data.logicalQubits, QUBIT_COLORS.logical),
        ...(data.physicalQubits.length ? [lineSeries(qubitUnitLabel('physical'), data.physicalQubits, QUBIT_COLORS.physical)] : []),
        lineSeries('Problem size', data.problemSize, PROBLEM_SIZE_COLOR),
        // The roadmap's data points, drawn on the matching qubit line.
        ...roadmapPointSeries(data.roadmap, data.dataPointTypes, qubitColor(data.roadmapUnit)),
    ]
    chartOptions.annotations = [
    ]
}

</script>

<template>
    <div>
        <Chart :key="key" :options="chartOptions" />
        <p class="mt-1 text-center text-xs text-gray-600">
            Filled dots and solid lines: machines already built. Hollow dots and dashed lines: predictions (vendor targets,
            then the roadmap's last step continued). Shading darkens once quantum is faster, then faster and cheaper.
        </p>
    </div>
</template>