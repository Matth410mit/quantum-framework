<script setup>
// Every hardware's roadmap with three ways of continuing it past its last
// point, side by side: the last step (the calculator's default), a line
// fitted to all of the roadmap's points, and the same fit with recent points
// weighted more. One small chart per hardware, all on the same axes, with a
// table of the yearly growth each method gives. See roadmapProjection.js and
// decision 17 in docs/model-decisions.md.
import { Chart } from 'highcharts-vue'
import { computed, ref } from 'vue'
import * as utils from '../store/utils'
import { useHardwaresStore } from '../store/hardwares'
import { projectRoadmap, FIT_HALF_LIFE } from '../store/roadmapProjection'
import { roadmapPoints, pointType, roadmapZones, roadmapSpan, PROJECTED_DASH, yearTickInterval } from '../store/roadmapNotation'
import { hardwareTechnology, technologyLabel, nameWithoutTechnology, TECHNOLOGY_ORDER } from '../store/technology'

const props = defineProps({
    // Names of hardware to leave out, as ticked on the comparison graph.
    hidden: { type: Array, default: () => [] },
    // Years shown after the current year.
    yearsAhead: { type: Number, default: 15 },
})

const currentYear = new Date().getFullYear()
const hardwaresStore = useHardwaresStore()
const showTable = ref(false)

// Three colours that stay distinct for colour-blind readers.
const METHODS = [
    { key: 'exponential', label: 'Last step (default)', color: '#257de0' },
    { key: 'fit', label: 'Fit to all points', color: '#f47230' },
    { key: 'fit-weighted', label: `Fit, recent points weighted (half every ${FIT_HALF_LIFE} years)`, color: '#00b894' },
]
const INK = '#111827'
const MUTED = '#6b7280'
const GRID = '#f3f4f6'
const STEP = 0.25

const hardware = computed(() => {
    const hidden = new Set(props.hidden)
    const rank = h => TECHNOLOGY_ORDER.indexOf(hardwareTechnology(h))
    return hardwaresStore.all
        .filter(h => !hidden.has(h.hardwareName) && roadmapSpan(h.roadmap))
        .map((h, index) => ({ h, index }))
        .sort((a, b) => rank(a.h) - rank(b.h) || a.index - b.index)
        .map(({ h }) => h)
})

const lastYear = currentYear + props.yearsAhead
const firstYear = computed(() => Math.min(currentYear, ...hardware.value.map(h => roadmapSpan(h.roadmap)[0])))

// log10 of qubits in a year for one method: the roadmap's own values up to
// its last point (interpolated in log space), then the method's projection.
function seriesFor(h, method) {
    const points = roadmapPoints(h.roadmap)
    const [start, end] = roadmapSpan(h.roadmap)
    const projection = projectRoadmap(h.roadmap, method)
    const data = []
    for (let x = start; x <= lastYear + 1e-9; x += STEP) {
        const year = Math.round(x * 100) / 100
        let y
        if (year <= end) {
            const i = points.findIndex(([py]) => py >= year)
            const [x1, y1] = points[i]
            const [x0, y0] = i > 0 ? points[i - 1] : points[i]
            y = x1 === x0 ? y1 : y0 + (y1 - y0) * (year - x0) / (x1 - x0)
        } else {
            y = projection.at(year)
        }
        if (Number.isFinite(y)) data.push([year, y])
    }
    return { data, growthPerYear: projection.growthPerYear }
}

const panels = computed(() => hardware.value.map(h => ({
    h,
    name: nameWithoutTechnology(h.hardwareName),
    technology: technologyLabel(hardwareTechnology(h)),
    unit: h.roadmapUnit === 'logical' ? 'logical' : 'physical',
    methods: METHODS.map(m => ({ ...m, ...seriesFor(h, m.key) })),
})))

// The same y range on every chart, so the charts can be compared.
const yRange = computed(() => {
    const ys = panels.value.flatMap(p => p.methods.flatMap(m => m.data.map(([, y]) => y)))
    if (!ys.length) return [0, 1]
    return [Math.max(0, Math.floor(Math.min(...ys))), Math.min(Math.ceil(Math.max(...ys)), 16)]
})

function growthLabel(factor) {
    if (!Number.isFinite(factor)) return '–'
    return factor >= 100 ? `${Math.round(factor)}x` : `${factor.toFixed(2)}x`
}

function chartOptions(panel) {
    const zones = roadmapZones(panel.h.roadmap, '', panel.h.dataPointTypes)
    const points = roadmapPoints(panel.h.roadmap)
    const dots = type => ({
        name: type === 'demonstrated' ? 'Demonstrated' : 'Projected',
        type: 'scatter',
        color: INK,
        data: points.filter(([year]) => pointType(panel.h.dataPointTypes, year) === type),
        marker: { symbol: 'circle', radius: 4, lineWidth: 2, lineColor: INK, fillColor: type === 'demonstrated' ? INK : '#ffffff' },
        enableMouseTracking: false,
        zIndex: 5,
    })
    return {
        chart: { height: 230, spacing: [8, 8, 8, 8], style: { fontFamily: 'inherit' } },
        credits: { enabled: false },
        title: { text: undefined },
        legend: { enabled: false },
        xAxis: {
            min: firstYear.value, max: lastYear,
            tickInterval: yearTickInterval(lastYear - firstYear.value),
            labels: { style: { color: MUTED, fontSize: '10px' } },
            lineColor: '#d1d5db', tickColor: '#d1d5db',
            plotLines: [{ value: currentYear, color: '#9ca3af', width: 1, dashStyle: 'Dot', zIndex: 2,
                label: { text: 'Today', rotation: 0, y: 12, x: 3, style: { color: MUTED, fontSize: '10px' } } }],
        },
        yAxis: {
            min: yRange.value[0], max: yRange.value[1],
            title: { text: undefined },
            gridLineColor: GRID,
            labels: { useHTML: true, formatter() { return utils.toBase10HTML(this.value) }, style: { color: MUTED, fontSize: '10px' } },
        },
        tooltip: {
            shared: true, useHTML: true, outside: true,
            formatter() {
                const rows = this.points.map(p => `<div><span style="display:inline-block;width:10px;height:2px;margin-right:4px;vertical-align:middle;background:${p.series.color}"></span>${p.series.name}: <b>${utils.toBase10HTML(p.y)}</b></div>`)
                return `<div style="font-size:11px;color:${INK}"><b>${utils.round(this.x, 0)}</b>${rows.join('')}</div>`
            },
        },
        plotOptions: { series: { animation: false, marker: { enabled: false }, states: { inactive: { opacity: 1 } } } },
        series: [
            // Drawn in reverse so the default (last step) is on top.
            ...[...panel.methods].reverse().map(m => ({
                name: m.label, type: 'line', color: m.color, lineWidth: 2, data: m.data,
                zoneAxis: 'x', zones,
            })),
            dots('demonstrated'),
            dots('projected'),
        ],
    }
}
</script>

<template>
    <div>
        <h3 class="text-lg font-semibold text-gray-900">Roadmap projections side by side</h3>
        <p class="mt-1 text-xs text-gray-600 text-justify">
            Each chart is one hardware's roadmap in physical qubits (logical where marked). Past the last point, the roadmap is continued three ways: at the growth of its last step (what
            the calculator uses unless you pick another option in Edit Roadmap), at the slope of a line fitted to all of
            its points, and with that fit weighting recent points more. Filled dots are machines already built, hollow
            dots are vendor targets, and dashed lines are projections. All charts use the same axes.
        </p>

        <div class="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-gray-700">
            <span v-for="m in METHODS" :key="m.key" class="flex items-center gap-1.5">
                <span class="inline-block h-[2px] w-5" :style="{ background: m.color }"></span>{{ m.label }}
            </span>
            <span class="flex items-center gap-1.5"><span class="inline-block h-2.5 w-2.5 rounded-full bg-gray-900"></span>Built</span>
            <span class="flex items-center gap-1.5"><span class="inline-block h-2.5 w-2.5 rounded-full border-2 border-gray-900"></span>Vendor target</span>
            <button class="ml-auto text-blue-900 hover:underline" @click="showTable = !showTable">
                {{ showTable ? 'Hide' : 'Show' }} growth table
            </button>
        </div>

        <table v-if="showTable" class="mt-3 w-full text-xs">
            <thead class="bg-gray-100 text-left text-gray-700">
                <tr>
                    <th class="p-1">Hardware</th>
                    <th class="p-1">Technology</th>
                    <th v-for="m in METHODS" :key="m.key" class="p-1 text-right">{{ m.label }}, a year</th>
                </tr>
            </thead>
            <tbody>
                <tr v-for="p in panels" :key="p.h.hardwareName" class="border-b">
                    <td class="p-1">{{ p.name }}</td>
                    <td class="p-1">{{ p.technology }}</td>
                    <td v-for="m in p.methods" :key="m.key" class="p-1 text-right tabular-nums">{{ growthLabel(m.growthPerYear) }}</td>
                </tr>
            </tbody>
        </table>

        <div class="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div v-for="p in panels" :key="p.h.hardwareName" class="rounded-md border border-gray-100 p-2">
                <div class="flex items-baseline justify-between gap-2 px-1">
                    <span class="text-sm font-medium text-gray-900">{{ p.name }}</span>
                    <span class="text-xs text-gray-500">{{ p.technology }}<template v-if="p.unit === 'logical'"> · logical qubits</template></span>
                </div>
                <Chart :options="chartOptions(p)" />
                <div class="flex flex-wrap gap-x-3 px-1 text-[11px] text-gray-700">
                    <span v-for="m in p.methods" :key="m.key" class="flex items-center gap-1">
                        <span class="inline-block h-[2px] w-3" :style="{ background: m.color }"></span>
                        {{ growthLabel(m.growthPerYear) }}/yr
                    </span>
                </div>
            </div>
        </div>
        <p v-if="!panels.length" class="mt-3 text-xs text-gray-500">No hardware selected.</p>
    </div>
</template>
