// How a roadmap is continued past its last point: at the growth of its last
// step, as the published calculator does ("interpolates values between
// existing points exponentially [...] beyond the final data points using
// the same growth rate", Mejia et al. 2025, arXiv 2508.21031, Sec. III-A).
// See decision 14 in docs/model-decisions.md and docs/qea-paper-alignment.md.
//
//   exponential: log10(qubits) continues the straight line through the last
//     two points, so the qubit count keeps the last step's yearly factor.
//   linear: qubits continue the straight line through the last two points.
//
//   historical-<technology>: optional. log10(qubits) continues from the last
//     point at the historical growth of built machines of that technology
//     (historicalBaseline.js, after Gundlach et al. 2025). Falls back to
//     exponential when there is no fit for the technology.
//
//   fit: optional. log10(qubits) continues from the last point at the slope
//     of a least-squares line through all of the roadmap's points
//     (log-linear regression), so one step doesn't set the pace.
//   fit-weighted: optional. The same, but a point's weight halves for every
//     FIT_HALF_LIFE years before the roadmap's last point, so recent points
//     count more (exponential weighting).
//
// The default (exponential) is not fitted, capped or smoothed: a roadmap
// that ends with a big jump keeps growing at that pace. A roadmap with one
// point stays flat under every method; with two points the fits equal the
// last step.

import { historicalQubitGrowth, technologyOfExtrapolation } from './historicalBaseline.js';

export const PROJECTION_METHODS = ['exponential', 'linear', 'fit', 'fit-weighted'];

// Labels for the roadmap editor and the comparison page.
export const PROJECTION_LABELS = {
    exponential: 'Exponential (continues the last step)',
    linear: 'Linear (continues the last step)',
    fit: 'Fit to all points (log-linear regression)',
    'fit-weighted': 'Fit to all points, recent points weighted more',
};

// Years for a point's weight to halve in the weighted fit. With roadmaps
// that span only a few years, 2 years puts most of the weight on the last
// two or three points; revisit if roadmaps get longer histories.
export const FIT_HALF_LIFE = 2;

// The method a model uses. Older saved models may say 'damped', which no
// longer exists; they are continued exponentially. A historical type without
// a fit for its technology is also continued exponentially.
export function projectionMethod(extrapolationType) {
    if (extrapolationType === 'linear' || extrapolationType === 'fit' || extrapolationType === 'fit-weighted') return extrapolationType;
    const tech = technologyOfExtrapolation(extrapolationType);
    if (tech && historicalQubitGrowth(tech) != null) return 'historical';
    return 'exponential';
}

// Interpolation kind used between roadmap points for each method. Historical
// roadmaps interpolate exponentially between their points.
export function interpolationKind(extrapolationType) {
    return projectionMethod(extrapolationType) === 'linear' ? 'linear' : 'exponential';
}

// The roadmap's points, sorted by year, with y = log10(qubits) (or qubits
// for linear). Points that are not positive numbers are skipped.
export function roadmapPoints(roadmap, extrapolationType = 'exponential') {
    const log = projectionMethod(extrapolationType) !== 'linear';
    return Object.entries(roadmap || {})
        .map(([year, qubits]) => [Number(year), Number(qubits)])
        .filter(([x, q]) => Number.isFinite(x) && Number.isFinite(q) && q > 0)
        .sort((a, b) => a[0] - b[0])
        .map(([x, q]) => ({ x, y: log ? Math.log10(q) : q }));
}

// Slope (orders of magnitude a year) of a weighted least-squares line
// through the points. weighted: weights halve every FIT_HALF_LIFE years
// before the last point. 0 with fewer than two distinct years.
export function fitSlope(points, weighted = false) {
    if (points.length < 2) return 0;
    const lastX = points.at(-1).x;
    const w = points.map(p => weighted ? 0.5 ** ((lastX - p.x) / FIT_HALF_LIFE) : 1);
    const sw = w.reduce((a, b) => a + b, 0);
    const mx = points.reduce((a, p, i) => a + w[i] * p.x, 0) / sw;
    const my = points.reduce((a, p, i) => a + w[i] * p.y, 0) / sw;
    let sxx = 0, sxy = 0;
    points.forEach((p, i) => { sxx += w[i] * (p.x - mx) ** 2; sxy += w[i] * (p.x - mx) * (p.y - my); });
    return sxx > 0 ? sxy / sxx : 0;
}

const cache = new Map();

// The projection of a roadmap. at(year) gives the projected value for a year
// after the last point: log10(qubits), or qubits for linear. slope is the
// last step's change a year in those units. growthPerYear is the yearly
// factor (exponential) or qubits a year (linear).
export function projectRoadmap(roadmap, extrapolationType = 'exponential') {
    const method = projectionMethod(extrapolationType);
    const tech = technologyOfExtrapolation(extrapolationType);
    const historicalSlope = method === 'historical' ? Math.log10(historicalQubitGrowth(tech)) : null;
    const key = method + (tech || '') + historicalSlope + JSON.stringify(roadmap);
    if (cache.has(key)) return cache.get(key);

    const points = roadmapPoints(roadmap, method);
    let projection;
    if (!points.length) {
        projection = { method, points, lastYear: null, slope: null, growthPerYear: null, at: () => NaN };
    } else {
        const last = points.at(-1);
        const before = points.length > 1 ? points.at(-2) : last;
        const slope = method === 'historical' ? historicalSlope
            : method === 'fit' || method === 'fit-weighted' ? fitSlope(points, method === 'fit-weighted')
            : last.x > before.x ? (last.y - before.y) / (last.x - before.x) : 0;
        projection = {
            method, points, lastYear: last.x, slope,
            growthPerYear: method === 'linear' ? slope : 10 ** slope,
            at: year => last.y + slope * (year - last.x),
        };
    }
    if (cache.size > 500) cache.clear();
    cache.set(key, projection);
    return projection;
}
