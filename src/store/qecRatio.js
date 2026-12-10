// Physical qubits per logical qubit worked out from a hardware's two-qubit
// gate error rate. This is the only ratio the calculator uses (decision 14 in
// docs/model-decisions.md; the papers are compared in
// docs/qea-paper-alignment.md).
//
// The formula is the surface-code overhead that FutureTech's "Quantum Deep
// Learning Still Needs a Quantum Leap" (Gundlach, Kukina, Lynch and Thompson,
// arXiv 2511.01253, Appendix C.3, Eq. 2) takes from Sevilla and Riedel,
// "Forecasting timelines of quantum computing" (arXiv 2009.05045):
//
//     ratio(p) = [ 4 log(sqrt(10) p / pL) / log(pth / p) + 1 ]^2
//
// p is the physical two-qubit error rate, pth = 10^-2 the surface-code
// threshold and pL = 10^-18 the logical error rate the computation needs.
// It is (2d - 1)^2 physical qubits per logical qubit (the same paper,
// Appendix C.4, Eq. 3) for the code distance d where
//     pL = sqrt(10) pth (p / pth)^((d+1)/2).
// (The paper prints the bracket with the power -2: that is logical qubits
// per physical qubit, N_L = N_P x f_QEC in Sevilla and Riedel. This file
// returns its inverse.)
//
// The ratio does not depend on the problem: pL is one target for every run.
// At or above the threshold (p >= pth) error correction can't reach pL, so
// there are no logical qubits. As p falls the ratio falls towards 25 (d = 3),
// so it needs no floor.
//
// The error rate stays at the hardware's published value unless the user
// sets a yearly change. A change is applied as published, with no floor.
// Optionally (qec.errorRateTrend = 'historical') the yearly change is the
// historical trend of built machines of the hardware's technology
// (historicalBaseline.js, after Gundlach et al. 2025, App. C and E); with no
// fit for the technology the typed change is used.
//
// Imports only plain modules, so the tests can load it without a bundler.

import { hardwareTechnology } from './technology.js';
import { historicalErrorRateChange } from './historicalBaseline.js';

const currentYear = new Date().getFullYear();

// Surface-code threshold and target logical error rate (Gundlach et al.
// 2025, Appendix C.3; Sevilla and Riedel 2020).
export const P_THRESHOLD = 1e-2;
export const P_LOGICAL = 1e-18;

// Settings for the ratio. twoQubitError is in percent (0.5 means 0.5%).
export const DEFAULT_QEC = {
    // Median two-qubit gate error, percent.
    twoQubitError: 0.5,
    // Yearly change of the error rate, percent (-10 means 10% lower each year).
    errorRateChange: 0,
    // 'manual' uses errorRateChange; 'historical' uses the technology's trend.
    errorRateTrend: 'manual',
};

// Whether the ratio applies. A roadmap in logical qubits is used as it is.
export function isErrorRateMode(model) {
    return model?.roadmapUnit !== 'logical';
}

const num = (value, fallback) => {
    const x = Number(value);
    return value === null || value === undefined || value === '' || !Number.isFinite(x) ? fallback : x;
};

// The model's settings with defaults filled in and numbers as numbers.
export function qecSettings(model) {
    const q = { ...DEFAULT_QEC, ...(model?.qec || {}) };
    const historical = q.errorRateTrend === 'historical'
        ? historicalErrorRateChange(hardwareTechnology(model)) : null;
    return {
        twoQubitError: Math.max(num(q.twoQubitError, DEFAULT_QEC.twoQubitError), 1e-9),
        errorRateChange: Math.min(Math.max(historical ?? num(q.errorRateChange, 0), -99), 1000),
        errorRateTrend: historical != null ? 'historical' : 'manual',
    };
}

// The two-qubit error rate in a given year, as a fraction (0.005 for 0.5%).
export function errorRate(qec, year = currentYear) {
    const p = qec.twoQubitError / 100;
    if (year === currentYear || !qec.errorRateChange) return p;
    return p * (1 + qec.errorRateChange / 100) ** (year - currentYear);
}

// Physical qubits per logical qubit at error rate p (a fraction). Infinity
// at or above the threshold.
export function ratioAtErrorRate(p) {
    if (!(p > 0) || p >= P_THRESHOLD) return Infinity;
    const bracket = 4 * Math.log10(Math.sqrt(10) * p / P_LOGICAL) / Math.log10(P_THRESHOLD / p) + 1;
    return bracket * bracket;
}

// The code distance that ratio stands for: (2d - 1)^2 = ratio. Not rounded
// to a whole or odd number, as in the paper.
export function codeDistanceForRatio(ratio) {
    return Number.isFinite(ratio) ? (Math.sqrt(ratio) + 1) / 2 : Infinity;
}

// Physical qubits per logical qubit for a model's hardware in a given year.
export function ratioForYear(qec, year = currentYear) {
    return ratioAtErrorRate(errorRate(qec, year));
}
