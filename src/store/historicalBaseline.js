// Historical growth baselines for each technology, from built processors
// (src/data/historicalQpus.js) fitted as in src/store/historicalTrend.js.
// Used when a model picks "historical trend" for its qubit growth after the
// roadmap's last point (roadmapProjection.js) or for its error-rate change
// (qecRatio.js). Both stay optional; the default is unchanged.

import { HISTORICAL_QPUS, LARGEST_AVAILABLE_PER_YEAR, BEST_AVAILABLE_ERROR_PER_YEAR } from '../data/historicalQpus.js';
import { fitModalityTrend, leastSquares } from './historicalTrend.js';

// Technology keys (technology.js) to the dataset's modality names.
const MODALITY_OF = {
    superconducting: 'superconducting',
    trappedIon: 'trapped ion',
    neutralAtom: 'neutral atom',
};

// Machines before this year are few and are left out of the fits; machines
// after the last built year are plans.
export const FROM_YEAR = 2016;
export const TO_YEAR = 2026;

// How each metric is fitted:
//   'frontier': least squares on log10 of the best commercially available
//     machine each year (largest qubit count, lowest error).
//   'quantile': quantile regression over every available machine (Gundlach et al.:
//     90th percentile for qubits, 20th for error).
// The public QIR files list only 43 available machines with both numbers
// (2019 to 2026), too few for a stable 90th percentile of qubits, so qubits
// use the frontier, which goes back to 2016.
export const METHODS = { qubits: 'frontier', twoQubitError: 'quantile' };

// Fewest points (machines or years) for a fit; fewer gives no baseline.
const MIN_POINTS = 5;

// Technologies left without a baseline even though a fit can be computed.
// Neutral atom: its largest available machine per year is 100, 256, 24, 200
// and 100 qubits (2021 to 2026), different products rather than a trend, and
// only 3 machines report a two-qubit error. Gundlach et al. also give no
// neutral-atom trend. Its hardware keeps the last-step projection.
export const NO_BASELINE = new Set(['neutralAtom']);

let records = HISTORICAL_QPUS.filter(r => r.status === 'available');
let perYear = { qubits: LARGEST_AVAILABLE_PER_YEAR, twoQubitError: BEST_AVAILABLE_ERROR_PER_YEAR };
let methods = { ...METHODS };
let cache = null;

// For tests and for trying other data or methods. Pass records (per-machine
// list), perYear ({ qubits, twoQubitError } of { modality: [[year, value]] })
// and methods; anything left out keeps its current value.
export function setHistoricalRecords(next, options = {}) {
    if (next) records = next;
    if (options.perYear) perYear = options.perYear;
    if (options.methods) methods = { ...methods, ...options.methods };
    if (options.reset) {
        records = HISTORICAL_QPUS.filter(r => r.status === 'available');
        perYear = { qubits: LARGEST_AVAILABLE_PER_YEAR, twoQubitError: BEST_AVAILABLE_ERROR_PER_YEAR };
        methods = { ...METHODS };
    }
    cache = null;
}

function frontierFit(modality, metric) {
    const pts = (perYear[metric]?.[modality] || [])
        .filter(([year, v]) => year >= FROM_YEAR && year <= TO_YEAR && v > 0)
        .map(([x, v]) => ({ x, y: Math.log10(v) }));
    if (pts.length < MIN_POINTS) return null;
    const fit = leastSquares(pts);
    const xs = pts.map(p => p.x);
    return {
        modality, metric, method: 'frontier', tau: null, n: pts.length,
        years: [Math.min(...xs), Math.max(...xs)],
        slope: fit.slope, factorPerYear: 10 ** fit.slope, valueAt: year => 10 ** fit.at(year),
    };
}

function fitFor(modality, metric) {
    return methods[metric] === 'frontier'
        ? frontierFit(modality, metric)
        : fitModalityTrend(records, { modality, metric, fromYear: FROM_YEAR, toYear: TO_YEAR, minPoints: MIN_POINTS });
}

function fits() {
    if (cache) return cache;
    cache = {};
    for (const [tech, modality] of Object.entries(MODALITY_OF)) {
        if (NO_BASELINE.has(tech)) { cache[tech] = { qubits: null, twoQubitError: null }; continue; }
        cache[tech] = { qubits: fitFor(modality, 'qubits'), twoQubitError: fitFor(modality, 'twoQubitError') };
    }
    return cache;
}

// The fit for a technology and metric ('qubits' or 'twoQubitError'), or null
// when there is too little data.
export function historicalFit(technology, metric) {
    return fits()[technology]?.[metric] ?? null;
}

// Yearly qubit growth factor (1.5 = 50% more a year), or null.
export function historicalQubitGrowth(technology) {
    const fit = historicalFit(technology, 'qubits');
    return fit ? Math.max(fit.factorPerYear, 1) : null;
}

// Yearly change of the two-qubit error rate in percent (-20 = 20% lower a
// year), the unit of qec.errorRateChange, or null.
export function historicalErrorRateChange(technology) {
    const fit = historicalFit(technology, 'twoQubitError');
    return fit ? (fit.factorPerYear - 1) * 100 : null;
}

export function hasHistoricalBaseline(technology) {
    return historicalQubitGrowth(technology) != null || historicalErrorRateChange(technology) != null;
}

// extrapolationType values look like 'historical-trappedIon'.
export const HISTORICAL_PREFIX = 'historical-';
export function historicalExtrapolationType(technology) {
    return HISTORICAL_PREFIX + technology;
}
export function technologyOfExtrapolation(extrapolationType) {
    return typeof extrapolationType === 'string' && extrapolationType.startsWith(HISTORICAL_PREFIX)
        ? extrapolationType.slice(HISTORICAL_PREFIX.length) : null;
}
