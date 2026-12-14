<script setup>
import Highcharts from 'highcharts'
import highchartsMore from 'highcharts/highcharts-more';
import highchartsAnnotations from 'highcharts/modules/annotations';
highchartsAnnotations(Highcharts);
highchartsMore(Highcharts);
import { Chart } from 'highcharts-vue'
import { ref, defineProps, watch } from 'vue';
import * as utils from "../store/utils"
import { BOLD_THIN, roadmapZones, beyondRoadmapBands, fitRoadmapLabels, yearTickInterval } from '../store/roadmapNotation'

// Lines based on the roadmap are solid while they follow built machines and
// dashed where they are predictions (roadmapNotation.js). They also turn bold
// after the roadmap ends, and that part of the background is shaded.
const FEASIBILITY_COLOR = '#8b0000'
const UNCAPPED_COLOR = '#008000'

const currentYear = new Date().getFullYear();

const props = defineProps({
    data: Object,
    // NEW: toggles from parent
    showSteps: {
        type: Boolean,
        default: true
    },
    showCost: {
        type: Boolean,
        default: true
    }
})

function processDataToGraph(data) {
    // Safe defaults so the component can mount when no model is loaded yet
    if (!data || !Array.isArray(data.quantumAdvantage) || data.quantumAdvantage.length === 0) {
        const fallbackMaxX = new Date().getFullYear() + 5;
        return {
            graphTitle: 'Quantum Economic Advantage',
            quantumAdvantage: [],
            quantumCostAdvantage: [],
            quantumFeasible: [],
            tStar: 0,
            nStar: 0,
            tCostStar: 0,
            nCostStar: 0,
            maxY: 100,
            maxX: fallbackMaxX,
            quantumAdvantageArea: [],
            quantumCostAdvantageArea: [],
            advantageAreaXMid: 0,
            advantageAreaYMid: 0,
            costAdvantageAreaXMid: 0,
            costAdvantageAreaYMid: 0,
            advantageAreaMid: [0, 0],
            costAdvantageAreaMid: [0, 0],
        };
    }

    let nStar = utils.round(data.nStar, 2);
    let nCostStar = utils.round(data.nCostStar, 2);
    let tStar = utils.round(data.tStar, 2);
    let tCostStar = utils.round(data.tCostStar, 2);

    const midY = (nCostStar + nStar) / 2;
    const midX = (tStar + tCostStar) / 2;

    // If there is no advantage in range (for example, no known quantum
    // speedup), size the axes to fit the data instead.
    const maxY = (midY === 0 || !Number.isFinite(midY))
        ? Math.min(...[data.quantumAdvantage, data.quantumCostAdvantage, data.quantumFeasible]
            .filter(arr => Array.isArray(arr) && arr.length)
            .map(arr => Math.max(...arr.map(step => step[1])))
            .filter(Number.isFinite), 100)
        : midY * 2;

    const maxX = (midX === 0 || !Number.isFinite(midX))
        ? Math.min(...[data.quantumAdvantage, data.quantumCostAdvantage, data.quantumFeasible]
            .filter(arr => Array.isArray(arr) && arr.length)
            .map(arr => Math.max(...arr.map(step => step[0])))
            .filter(Number.isFinite), new Date().getFullYear() + 5)
        : midX + (midX - currentYear);

    let quantumAdvantage = data.quantumAdvantage.filter(step => step[0] <= maxX && step[1] <= maxY);
    let quantumCostAdvantage = data.quantumCostAdvantage.filter(step => step[0] <= maxX && step[1] <= maxY);
    let quantumFeasible = data.quantumFeasible.filter(step => step[0] <= maxX && step[1] <= maxY);

    // Capped feasibility (when max compute time cap is enabled)
    const hasTimeCap = Array.isArray(data.quantumFeasibleCapped) && data.quantumFeasibleCapped.length > 0;
    let quantumFeasibleCapped = hasTimeCap
        ? data.quantumFeasibleCapped.filter(step => step[0] <= maxX && step[1] <= maxY)
        : null;

    // For advantage area calculations, use capped feasibility if available
    const feasibleForAreas = hasTimeCap ? data.quantumFeasibleCapped : data.quantumFeasible;

    let quantumAdvantageArea = data.quantumAdvantage.filter(step => step[0] >= tStar);
    let quantumCostAdvantageArea = data.quantumCostAdvantage.filter(step => step[0] >= tCostStar);
    const quantumFeasibleAux = Object.fromEntries(feasibleForAreas.map(step => [step[0], step[1]]));
    const quantumCostAdvantageAux = Object.fromEntries(data.quantumCostAdvantage.map(step => [step[0], step[1]]));
    const quantumAdvantageAux = Object.fromEntries(data.quantumAdvantage.map(step => [step[0], step[1]]));

    quantumAdvantageArea = quantumAdvantageArea.map(step => [step[0], step[1], Math.min(
        nStar >= nCostStar ? maxY : quantumCostAdvantageAux[step[0]], quantumFeasibleAux[step[0]])]);
    quantumCostAdvantageArea = quantumCostAdvantageArea.map(step => [step[0], step[1], Math.min(
        nCostStar > nStar ? maxY : quantumAdvantageAux[step[0]], quantumFeasibleAux[step[0]])]);

    const advantageAreaXSum = quantumAdvantageArea.reduce((sum, step) => sum + step[0], 0);
    const advantageAreaYSum = quantumAdvantageArea.reduce((sum, step) => sum + step[1], 0);
    const advantageAreaXMid = quantumAdvantageArea.length ? advantageAreaXSum / quantumAdvantageArea.length : 0;
    const advantageAreaYMid = quantumAdvantageArea.length ? advantageAreaYSum / quantumAdvantageArea.length : 0;

    const costAdvantageAreaXSum = quantumCostAdvantageArea.reduce((sum, step) => sum + step[0], 0);
    const costAdvantageAreaYSum = quantumCostAdvantageArea.reduce((sum, step) => sum + step[1], 0);
    const costAdvantageAreaXMid = quantumCostAdvantageArea.length ? costAdvantageAreaXSum / quantumCostAdvantageArea.length : 0;
    const costAdvantageAreaYMid = quantumCostAdvantageArea.length ? costAdvantageAreaYSum / quantumCostAdvantageArea.length : 0;

    const advantageAreaMid = [advantageAreaXMid, advantageAreaYMid];
    const costAdvantageAreaMid = [costAdvantageAreaXMid, costAdvantageAreaYMid];

    const problemName = props.data.problemName.split('(')[0];
    const graphTitle = 'Quantum Economic Advantage for ' + (problemName.length > 40 ? '<br>' + problemName : problemName);

    return {
        graphTitle,
        roadmap: data.roadmap,
        dataPointTypes: data.dataPointTypes || {},
        quantumAdvantage,
        quantumCostAdvantage,
        quantumFeasible,
        quantumFeasibleCapped,
        hasTimeCap,
        tStar,
        nStar,
        tCostStar,
        nCostStar,
        maxY,
        maxX,
        quantumAdvantageArea,
        quantumCostAdvantageArea,
        advantageAreaXMid,
        advantageAreaYMid,
        costAdvantageAreaXMid,
        costAdvantageAreaYMid,
        advantageAreaMid,
        costAdvantageAreaMid
    };
}

let data = processDataToGraph(props.data)

const key = ref(0);

// Places the labels of the QEA year dots where they cover the least: each
// label tries spots around its dot, and the pair with the fewest collisions
// with each other, the lines and the other dot wins. This runs after every
// render, so it uses the real label sizes and line positions.
const LABEL_GAP = 6;
function labelCandidates(px, py, w, h) {
    const g = LABEL_GAP;
    return [
        // Diagonals first: the feasibility line rises to the right, so
        // above-left and below-right of a dot are usually clear.
        [px - g - w, py - g - h], [px + g, py + g],
        [px + g, py - g - h], [px - g - w, py + g],
        [px - w / 2, py - g - h - 4], [px - w / 2, py + g + 4],
        [px - g - w - 2, py - h / 2], [px + g + 2, py - h / 2],
        [px - w - 24, py - h - 18], [px + 24, py + 18],
        [px + 24, py - h - 18], [px - w - 24, py + 18],
    ];
}

function overlapArea(a, b) {
    const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
    const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    return w > 0 && h > 0 ? w * h : 0;
}

// Line points in plot coordinates, every few pixels along each segment.
function linePoints(chart) {
    const out = [];
    chart.series.forEach(series => {
        if (!series.visible || series.options.custom?.qeaStar) return;
        if (!['line', 'spline'].includes(series.type)) return;
        const pts = series.points.filter(p => p.plotX != null && p.plotY != null && !p.isNull);
        for (let i = 1; i < pts.length; i++) {
            const [a, b] = [pts[i - 1], pts[i]];
            const steps = Math.max(1, Math.ceil(Math.hypot(b.plotX - a.plotX, b.plotY - a.plotY) / 3));
            for (let k = 0; k <= steps; k++) {
                out.push([a.plotX + (b.plotX - a.plotX) * k / steps, a.plotY + (b.plotY - a.plotY) * k / steps]);
            }
        }
    });
    return out;
}

function placeStarLabels() {
    const chart = this;
    const stars = chart.series
        .filter(series => series.visible && series.options.custom?.qeaStar)
        .map(series => series.points[0])
        .filter(point => point?.dataLabel && point.plotX != null && point.plotY != null);
    if (!stars.length) return;
    const lines = linePoints(chart);
    const dots = stars.map(p => ({ x: p.plotX - 6, y: p.plotY - 6, w: 12, h: 12 }));
    const options = stars.map(point => {
        const label = point.dataLabel;
        const w = label.width || label.getBBox().width;
        const h = label.height || label.getBBox().height;
        return labelCandidates(point.plotX, point.plotY, w, h).map(([x, y], rank) => {
            const box = { x, y, w, h };
            let cost = rank * 0.5;
            // Stay inside the plot area.
            const out = box.w * box.h - overlapArea(box, { x: 0, y: 0, w: chart.plotWidth, h: chart.plotHeight });
            cost += out * 2;
            // Don't sit on a line or a dot.
            cost += lines.filter(([lx, ly]) => lx > x - 1 && lx < x + w + 1 && ly > y - 1 && ly < y + h + 1).length * 20;
            cost += dots.reduce((sum, dot) => sum + overlapArea(box, dot) * 5, 0);
            return { box, cost };
        });
    });
    // Try every combination (two labels at most) and keep the cheapest.
    let best = null;
    const search = (i, chosen, cost) => {
        if (best && cost >= best.cost) return;
        if (i === options.length) { best = { chosen: [...chosen], cost }; return; }
        for (const option of options[i]) {
            const clash = chosen.reduce((sum, other) => sum + overlapArea(option.box, other.box) * 50, 0);
            chosen.push(option);
            search(i + 1, chosen, cost + option.cost + clash);
            chosen.pop();
        }
    };
    search(0, [], 0);
    best.chosen.forEach((option, i) => {
        stars[i].dataLabel.attr({ x: Math.round(option.box.x), y: Math.round(option.box.y) });
    });
}

const chartOptions = {
    chart: {
        marginRight: 80,
        marginBottom: 80,
        // No redraw animation, so fitRoadmapLabels measures labels where they end up.
        animation: false,
        events: { render() { placeStarLabels.call(this); fitRoadmapLabels(this) } },
    },
    credits: {
        enabled: false
    },
    title: {
        text: data.graphTitle,
        style: {
            fontSize: '14px'
        }
    },
    legend: false,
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
                        <span class="flex-1 gap-1 flex justify-between" >${point.series.name === 'Classical' ? 'Classical Steps/Cost' : point.series.name}: <span class="min-w-[5ch] text-gray-700 font-bold">${point.point.low != null && point.point.high != null
                            ? `${utils.toBase10HTML(point.point.low)} to ${utils.toBase10HTML(point.point.high)}`
                            : utils.toBase10HTML(point.y)}</span></span>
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
    },
    yAxis: {
        title: {
            text: 'Problem Size'
        },
        type: 'linear',
        labels: {
            useHTML: true,
            formatter: function () {
                return utils.toBase10HTML(this.value);
            }
        },
        min: 0,
        max: data.maxY,
        gridLineWidth: 1,
        gridLineColor: 'rgba(250,250,250,1)',
        endOnTick: false,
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
                enabled: false
            }
        }
    },
    series: []
}

watch(() => props.data, async () => {
    data = processDataToGraph(props.data)
    try { updateGraph() } catch (err) { console.warn('QEA graph update error:', err) }
    key.value += 1;
}, { immediate: true, deep: true })

// also watch the toggles so hiding a line updates immediately
watch(() => [props.showSteps, props.showCost], () => {
    try { updateGraph() } catch (err) { console.warn('QEA graph toggle update error:', err) }
    key.value += 1;
})

function updateGraph() {
    if (!data) return;

    if (data.tStar <= 0) {
        chartOptions.yAxis.max = 100
    } else {
        chartOptions.yAxis.max = data.maxY
    }

    chartOptions.title.text = data.graphTitle
    chartOptions.xAxis.max = data.maxX
    const currentYear = new Date().getFullYear()
    const lastYear = data.maxX
    const mid = parseInt((data.maxX - currentYear) / 2) + currentYear
    // Use whole-year ticks when there is room, as in the roadmap charts.
    if (lastYear - currentYear > 3) {
        chartOptions.xAxis.tickPositions = undefined
        chartOptions.xAxis.tickInterval = yearTickInterval(lastYear - currentYear)
    } else {
        chartOptions.xAxis.tickInterval = undefined
        chartOptions.xAxis.tickPositions = [
            currentYear,
            (currentYear + mid) / 2,
            mid,
            (mid + lastYear) / 2,
            lastYear
        ]
    }
    chartOptions.xAxis.plotBands = beyondRoadmapBands(data.roadmap)
    chartOptions.xAxis.labels = {
        useHTML: true,
        formatter: function () {
            if (lastYear - currentYear > 3)
                return this.value.toFixed(0);
            if (lastYear - currentYear > 1)
                return utils.yearToQuarter(this.value);
            return utils.yearToMonth(this.value);
        }
    }

    // ******** Recompute area ceilings based on toggle state ********
    // When one toggle is off, the other area should fill to maxY (bounded by feasibility)
    // instead of stopping at the invisible line.
    const feasibleForAreas = data.hasTimeCap && data.quantumFeasibleCapped
        ? data.quantumFeasibleCapped : (props.data.quantumFeasible || []);
    const quantumFeasibleAux = Object.fromEntries(feasibleForAreas.map(step => [step[0], step[1]]));
    const quantumCostAdvantageAux = Object.fromEntries((props.data.quantumCostAdvantage || []).map(step => [step[0], step[1]]));
    const quantumAdvantageAux = Object.fromEntries((props.data.quantumAdvantage || []).map(step => [step[0], step[1]]));

    let adjustedAdvantageArea = data.quantumAdvantageArea;
    let adjustedCostAdvantageArea = data.quantumCostAdvantageArea;

    if (props.showSteps) {
        const raw = (props.data.quantumAdvantage || []).filter(step => step[0] >= data.tStar);
        if (!props.showCost) {
            // Cost is hidden: speed area fills to min(maxY, feasibility)
            adjustedAdvantageArea = raw.map(step => [step[0], step[1],
                Math.min(data.maxY, quantumFeasibleAux[step[0]] ?? data.maxY)]);
        } else {
            // Both visible: use original logic (bounded by cost line or maxY)
            adjustedAdvantageArea = raw.map(step => [step[0], step[1],
                Math.min(data.nStar >= data.nCostStar ? data.maxY : (quantumCostAdvantageAux[step[0]] ?? data.maxY),
                    quantumFeasibleAux[step[0]] ?? data.maxY)]);
        }
    }

    if (props.showCost) {
        const raw = (props.data.quantumCostAdvantage || []).filter(step => step[0] >= data.tCostStar);
        if (!props.showSteps) {
            // Steps is hidden: cost area fills to min(maxY, feasibility)
            adjustedCostAdvantageArea = raw.map(step => [step[0], step[1],
                Math.min(data.maxY, quantumFeasibleAux[step[0]] ?? data.maxY)]);
        } else {
            // Both visible: use original logic (bounded by speed line or maxY)
            adjustedCostAdvantageArea = raw.map(step => [step[0], step[1],
                Math.min(data.nCostStar > data.nStar ? data.maxY : (quantumAdvantageAux[step[0]] ?? data.maxY),
                    quantumFeasibleAux[step[0]] ?? data.maxY)]);
        }
    }

    const series = []

    // Where the label of a QEA year dot goes. With both dots shown, the
    // earlier year's label sits left of its dot and the later one's right, so
    // they don't collide (Highcharts would hide both). The lower dot's label
    // goes below it and the higher one's above, clear of the other line.
    const starLabelSide = kind => {
        if (!(props.showSteps && props.showCost)) return { align: 'right' };
        const speedFirst = data.tStar <= data.tCostStar;
        const left = kind === 'speed' ? speedFirst : !speedFirst;
        const speedHigher = data.nStar >= data.nCostStar;
        const higher = kind === 'speed' ? speedHigher : !speedHigher;
        return {
            ...(left ? { align: 'right', x: -6 } : { align: 'left', x: 6 }),
            ...(higher ? { verticalAlign: 'bottom', y: -4 } : { verticalAlign: 'top', y: 4 }),
        };
    };

    // shaded speed area
    if (props.showSteps) {
        series.push({
            name: 'Quantum Speed Advantage',
            type: 'areasplinerange',
            data: adjustedAdvantageArea,
            showInLegend: false,
            enableMouseTracking: false,
            color: {
                linearGradient: { x1: 0, x2: 0, y1: 0, y2: 1 },
                stops: data.tStar <= data.tCostStar ? [
                    [0, 'rgba(219,234,254,.2)'],
                    [0.7, 'rgba(0,45,157,.3)'],
                    [1, 'rgba(0,45,157,.3)'],
                ] : [
                    [0, 'rgba(24,102,201,.2)'],
                    [0.2, 'rgba(24,102,201,0.5)'],
                    [1, 'rgba(24,102,201,.2)'],
                ]
            },
            marker: {
                enabled: false,
                symbol: 'circle'
            },
        })
    }

    // shaded cost area
    if (props.showCost) {
        series.push({
            name: 'Quantum Cost Advantage',
            type: 'areasplinerange',
            data: adjustedCostAdvantageArea,
            showInLegend: false,
            enableMouseTracking: false,
            color: {
                linearGradient: { x1: 0, x2: 0, y1: 0, y2: 1 },
                stops: data.tStar <= data.tCostStar ? [
                    [0, 'rgba(24,102,201,.2)'],
                    [0.2, 'rgba(24,102,201,0.5)'],
                    [1, 'rgba(24,102,201,0.2)'],
                ] : [
                    [0, 'rgba(219,234,254,.2)'],
                    [0.7, 'rgba(48,158,244,.3)'],
                    [1, 'rgba(48,158,244,.3)'],
                ]
            },
            marker: {
                enabled: false,
                symbol: 'circle'
            },
        })
    }

    // feasibility lines
    if (data.hasTimeCap && data.quantumFeasibleCapped) {
        // With a time cap, show the uncapped line as a thin green line and the
        // capped one as the normal line.
        series.push({
            name: 'Max Qubits',
            data: [...data.quantumFeasible, ({
                dataLabels: {
                    enabled: true,
                    align: 'left',
                    x: 3,
                    verticalAlign: 'middle',
                    overflow: false,
                    crop: false,
                    color: 'green',
                    shadow: false,
                    style: {
                        fontSize: '11px',
                        fontWeight: 'bold',
                        textOutline: 'none'
                    },
                    useHTML: true,
                    formatter: function () {
                        return '<div style="text-align: center;">Max Qubits<br>(no time cap)</div>';
                    }
                },
                x: data.quantumFeasible.at(-1)?.[0],
                y: data.quantumFeasible.at(-1)?.[1],
            })],
            color: UNCAPPED_COLOR,
            lineWidth: 1,
            zoneAxis: 'x',
            zones: roadmapZones(data.roadmap, BOLD_THIN, data.dataPointTypes),
            marker: {
                enabled: false,
                symbol: 'circle'
            }
        })

        series.push({
            name: 'Quantum Feasibility',
            data: [...data.quantumFeasibleCapped, ({
                dataLabels: {
                    enabled: true,
                    align: 'left',
                    x: 3,
                    verticalAlign: 'middle',
                    overflow: false,
                    crop: false,
                    color: 'darkred',
                    shadow: false,
                    style: {
                        fontSize: '12px',
                        fontWeight: 'bold',
                        textOutline: 'none'
                    },
                    useHTML: true,
                    formatter: function () {
                        return '<div style="text-align: center;">Quantum<br>Feasibility<br>(time-capped)</div>';
                    }
                },
                x: data.quantumFeasibleCapped.at(-1)?.[0],
                y: data.quantumFeasibleCapped.at(-1)?.[1],
            })],
            color: FEASIBILITY_COLOR,
            zoneAxis: 'x',
            zones: roadmapZones(data.roadmap, undefined, data.dataPointTypes),
            marker: {
                enabled: false,
                symbol: 'circle'
            }
        })
    } else {
        // No time cap: single feasibility line (original behavior)
        series.push({
            name: 'Quantum Feasibility',
            data: [...data.quantumFeasible, ({
                dataLabels: {
                    enabled: true,
                    align: 'left',
                    x: 3,
                    verticalAlign: 'middle',
                    overflow: false,
                    crop: false,
                    color: 'darkred',
                    shadow: false,
                    style: {
                        fontSize: '12px',
                        fontWeight: 'bold',
                        textOutline: 'none'
                    },
                    useHTML: true,
                    formatter: function () {
                        return '<div style="text-align: center;">Quantum<br>Feasibility</div>';
                    }
                },
                x: data.quantumFeasible.at(-1)?.[0],
                y: data.quantumFeasible.at(-1)?.[1],
            })],
            color: FEASIBILITY_COLOR,
            zoneAxis: 'x',
            zones: roadmapZones(data.roadmap, undefined, data.dataPointTypes),
            marker: {
                enabled: false,
                symbol: 'circle'
            }
        })
    }

    // speed line
    if (props.showSteps) {
        series.push({
            name: 'Quantum Advantage',
            data: [...data.quantumAdvantage, ({
                dataLabels: {
                    enabled: true,
                    align: 'left',
                    x: 3,
                    verticalAlign: 'middle',
                    overflow: true,
                    crop: false,
                    color: 'rgba(0,45,157,1)',
                    shadow: false,
                    style: {
                        fontSize: '12px',
                        fontWeight: 'bold',
                        textOutline: 'none'
                    },
                    useHTML: true,
                    formatter: function () {
                        return '<div style="text-align: cnter;">Speed<br/>Advantage</div>';
                    }
                },
                x: data.quantumAdvantage.at(-1)?.[0],
                y: data.quantumAdvantage.at(-1)?.[1],
            })],
            color: 'rgba(0,45,157,1)',
            marker: {
                enabled: false,
                symbol: 'circle'
            },
        })
    }

    // cost line
    if (props.showCost) {
        series.push({
            name: 'Quantum Cost Advantage',
            data: [...data.quantumCostAdvantage, ({
                dataLabels: {
                    enabled: true,
                    align: 'left',
                    x: 3,
                    verticalAlign: 'middle',
                    overflow: true,
                    crop: false,
                    color: 'rgba(48,158,244,1)',
                    shadow: false,
                    style: {
                        fontSize: '12px',
                        fontWeight: 'bold',
                        textOutline: 'none'
                    },
                    useHTML: true,
                    formatter: function () {
                        return '<div style="text-align: cnter;">Cost<br/>Advantage</div>';
                    }
                },
                x: data.quantumCostAdvantage.at(-1)?.[0],
                y: data.quantumCostAdvantage.at(-1)?.[1],
            })],
            color: 'rgba(48,158,244,1)',
            marker: {
                enabled: false,
                symbol: 'circle'
            },
            dataLabels: {
                enabled: true,
                align: 'right',
                x: 5,
                formatter: function () {
                    if (this.point.index === this.series.data.length - 1) {
                        return 'Quantum Cost Advantage';
                    }
                    return null;
                }
            },
        })

        // cost star point
        series.push({
            name: 'Quantum Cost Advantage',
            data: [[data.tCostStar, data.nCostStar,]],
            color: 'rgba(48,158,244,1)',
            type: 'scatter',
            custom: { qeaStar: true },
            maxPointWidth: 1,
            dataLabels: {
                enabled: true,
                ...starLabelSide('cost'),
                // placeStarLabels moves these clear of each other and the lines.
                allowOverlap: true,
                crop: false,
                overflow: 'allow',
                useHTML: true,
                formatter: function () {
                    return `
                    <p class="text-gray-700 mb-1 font-bold" style="color: ${this.series.color};">${utils.round(this.x, data.maxX - currentYear <= 5 ? 1 : 0)}</p>
                    `
                },
            },
            marker: {
                enabled: true,
                symbol: 'circle'
            },
            showInLegend: false
        })
    }

    // speed star point
    if (props.showSteps) {
        series.push({
            name: 'Quantum Advantage',
            data: [[data.tStar, data.nStar]],
            color: 'rgba(0,45,157,1)',
            type: 'scatter',
            custom: { qeaStar: true },
            maxPointWidth: 1,
            dataLabels: {
                enabled: true,
                ...starLabelSide('speed'),
                // placeStarLabels moves these clear of each other and the lines.
                allowOverlap: true,
                crop: false,
                overflow: 'allow',
                useHTML: true,
                formatter: function () {
                    return `
                    <p class="text-gray-700 mb-1 font-bold" style="color: ${this.series.color};">${utils.round(this.x, data.maxX - currentYear <= 5 ? 1 : 0)}</p>
                    `
                },
            },
            marker: {
                enabled: true,
                symbol: 'circle'
            },
            showInLegend: false
        })
    }

    chartOptions.series = series

    // build annotations only if at least one toggle is on
    if (!props.showSteps && !props.showCost) {
        chartOptions.annotations = [];
        return;
    }

    chartOptions.annotations = [
        {
            allowOverlap: true,
            draggable: "",
            labelrank: props.showCost && data.tStar <= data.tCostStar ? 1 : 0,
            labelOptions: {
                backgroundColor: "transparent",
                borderColor: "transparent",
                color: "black",
                shape: "",
                fontSize: '12px',
                fontColor: 'black',
                rotation: -25
            },
            labels: props.showCost ? [
                {
                    point: { x: data.costAdvantageAreaMid[0], y: data.costAdvantageAreaMid[1], xAxis: 0, yAxis: 0 },
                    color: 'black',
                    x: data.maxX * 0.5,
                    y: data.maxY * 0.1,
                    useHTML: true,
                    text: data.tStar <= data.tCostStar
                        ? '<b class="">Quantum<br>Economic Advantage:</b><br>Faster and Cheaper'
                        : 'Quantum cheaper',
                    style: {
                        color: 'rgba(48,158,244,.9)',
                        fontSize: '12px',
                        fontWeight: '',
                        textAlign: 'center',
                        pointerEvents: 'none'
                    },
                },
            ] : []
        },
        {
            allowOverlap: true,
            draggable: "",
            labelrank: props.showSteps && data.tStar > data.tCostStar ? 1 : 0,
            labelOptions: {
                backgroundColor: "transparent",
                borderColor: "transparent",
                color: "black",
                shape: "",
                fontSize: '12px',
                fontColor: 'black',
            },
            labels: props.showSteps ? [
                {
                    point: { x: data.advantageAreaMid[0], y: data.advantageAreaMid[1], xAxis: 0, yAxis: 0 },
                    x: data.maxX * 0.5,
                    y: data.maxY * 0.1,
                    color: 'black',
                    useHTML: true,
                    text: data.tStar >= data.tCostStar
                        ? '<b class="">Quantum<br>Economic Advantage:</b><br>Faster and Cheaper'
                        : 'Quantum faster',
                    style: {
                        fontSize: '12px',
                        fontWeight: '',
                        textAlign: 'center',
                        color: 'rgba(0,45,157,.9)',
                        pointerEvents: 'none'
                    },
                },
            ] : []
        },
    ].filter(a => a.labels && a.labels.length > 0)
}
</script>

<template>
    <div>
        <Chart :key="key" :options="chartOptions" />
    </div>
</template>
