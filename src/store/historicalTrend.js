// Historical growth baselines by hardware modality (superconducting, trapped
// ion, neutral atom), fitted to machines that were actually built, not to
// vendor roadmaps. Follows Gundlach, Kukina, Lynch and Thompson, "Quantum
// Deep Learning Still Needs a Quantum Leap" (arXiv 2511.01253, App. C and E),
// which uses MIT Quantum Index Report data (Ruane et al.):
//
//   qubits: a 90th-percentile quantile regression of log10(physical qubits)
//     against year, "reflective of mainstream providers like IBM", rather
//     than the largest machine each year.
//   two-qubit error: a 20th-percentile quantile regression of
//     log10(two-qubit error) against year, "progress in state-of-the-art
//     chips", extrapolated exponentially.
//
// The paper doesn't print its fitted rates, so they are refitted here.
// historicalBaseline.js picks which fit each metric uses.

export const MODALITIES = ['superconducting', 'trapped ion', 'neutral atom'];

// Default quantile for each metric (Gundlach et al. 2025).
export const DEFAULT_QUANTILE = { qubits: 0.9, twoQubitError: 0.2 };

// Pinball (check) loss of a line on points, for quantile tau.
function pinballLoss(points, intercept, slope, tau) {
    let loss = 0;
    for (const { x, y } of points) {
        const r = y - (intercept + slope * x);
        loss += r >= 0 ? tau * r : (tau - 1) * r;
    }
    return loss;
}

// Linear quantile regression y = intercept + slope * x (Koenker and Bassett).
// The loss is piecewise linear, so an optimal line passes through two data
// points; every pair is tried, which is exact and fast for a few hundred
// points. x is centred on its mean for numerical stability.
export function quantileRegression(points, tau = 0.5) {
    const pts = points.filter(p => Number.isFinite(p.x) && Number.isFinite(p.y));
    if (!(tau > 0 && tau < 1)) throw new RangeError('tau must be between 0 and 1');
    if (pts.length === 0) return null;
    const xMean = pts.reduce((s, p) => s + p.x, 0) / pts.length;
    const c = pts.map(p => ({ x: p.x - xMean, y: p.y }));

    // Flat line at the tau quantile of y: the answer when every x is equal.
    const ys = c.map(p => p.y).sort((a, b) => a - b);
    let best = { intercept: ys[Math.min(ys.length - 1, Math.floor(tau * ys.length))], slope: 0 };
    best.loss = pinballLoss(c, best.intercept, 0, tau);

    for (let i = 0; i < c.length; i++) {
        for (let j = i + 1; j < c.length; j++) {
            const dx = c[j].x - c[i].x;
            if (dx === 0) continue;
            const slope = (c[j].y - c[i].y) / dx;
            const intercept = c[i].y - slope * c[i].x;
            const loss = pinballLoss(c, intercept, slope, tau);
            if (loss < best.loss - 1e-12) best = { intercept, slope, loss };
        }
    }
    const intercept = best.intercept - best.slope * xMean;
    return {
        intercept, slope: best.slope, tau, n: pts.length,
        at: x => intercept + best.slope * x,
    };
}

// Ordinary least squares, for the "best machine each year" alternative.
export function leastSquares(points) {
    const pts = points.filter(p => Number.isFinite(p.x) && Number.isFinite(p.y));
    if (pts.length < 2) return null;
    const n = pts.length;
    const mx = pts.reduce((s, p) => s + p.x, 0) / n;
    const my = pts.reduce((s, p) => s + p.y, 0) / n;
    let sxx = 0, sxy = 0;
    for (const { x, y } of pts) { sxx += (x - mx) ** 2; sxy += (x - mx) * (y - my); }
    const slope = sxx ? sxy / sxx : 0;
    const intercept = my - slope * mx;
    return { intercept, slope, n, at: x => intercept + slope * x };
}

const METRIC_FIELD = { qubits: 'qubits', twoQubitError: 'twoQubitError' };

// Points (year, log10 value) for one modality and metric. Records look like
// { name, vendor, modality, year, qubits, twoQubitError }.
export function trendPoints(records, { modality, metric = 'qubits', fromYear = -Infinity, toYear = Infinity } = {}) {
    const field = METRIC_FIELD[metric];
    if (!field) throw new Error(`unknown metric ${metric}`);
    return (records || [])
        .filter(r => !modality || r.modality === modality)
        .map(r => ({ x: Number(r.year), v: Number(r[field]) }))
        .filter(({ x, v }) => Number.isFinite(x) && x >= fromYear && x <= toYear && Number.isFinite(v) && v > 0)
        .map(({ x, v }) => ({ x, y: Math.log10(v) }));
}

// Best value each year (most qubits, lowest error), for the frontier fit.
export function frontierPoints(points, metric = 'qubits') {
    const byYear = new Map();
    const better = metric === 'qubits' ? (a, b) => a > b : (a, b) => a < b;
    for (const p of points) {
        if (!byYear.has(p.x) || better(p.y, byYear.get(p.x))) byYear.set(p.x, p.y);
    }
    return [...byYear].sort((a, b) => a[0] - b[0]).map(([x, y]) => ({ x, y }));
}

// The historical trend of one modality and metric.
//   method 'quantile' (Gundlach et al. 2025) or 'frontier' (least squares
//   on each year's best).
// Returns { modality, metric, method, tau, n, years: [first, last], slope
// (orders of magnitude a year), factorPerYear (10^slope: >1 grows, <1
// falls), valueAt(year) in natural units } or null with too little data.
export function fitModalityTrend(records, {
    modality, metric = 'qubits', method = 'quantile', tau = DEFAULT_QUANTILE[metric],
    fromYear, toYear, minPoints = 5,
} = {}) {
    const points = trendPoints(records, { modality, metric, fromYear, toYear });
    const years = new Set(points.map(p => p.x));
    if (points.length < minPoints || years.size < 2) return null;
    const fit = method === 'frontier'
        ? leastSquares(frontierPoints(points, metric))
        : quantileRegression(points, tau);
    if (!fit) return null;
    const xs = points.map(p => p.x);
    return {
        modality, metric, method, tau: method === 'frontier' ? null : tau,
        n: points.length, years: [Math.min(...xs), Math.max(...xs)],
        slope: fit.slope, factorPerYear: 10 ** fit.slope,
        valueAt: year => 10 ** fit.at(year),
    };
}

// Every modality and metric at once, for graphs and the docs table.
export function fitAllTrends(records, options = {}) {
    const out = {};
    for (const modality of MODALITIES) {
        out[modality] = {
            qubits: fitModalityTrend(records, { ...options, modality, metric: 'qubits', tau: options.qubitQuantile ?? DEFAULT_QUANTILE.qubits }),
            twoQubitError: fitModalityTrend(records, { ...options, modality, metric: 'twoQubitError', tau: options.errorQuantile ?? DEFAULT_QUANTILE.twoQubitError }),
        };
    }
    return out;
}
