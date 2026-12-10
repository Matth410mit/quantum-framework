// Checks for the historical modality trends (src/store/historicalTrend.js).
// Run with: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { quantileRegression, fitModalityTrend, frontierPoints, trendPoints } from '../src/store/historicalTrend.js';

const close = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol, `${a} != ${b}`);

test('points on a line are fitted exactly at any quantile', () => {
    const pts = [0, 1, 2, 3, 4].map(x => ({ x: 2000 + x, y: 1 + 0.3 * x }));
    for (const tau of [0.1, 0.5, 0.9]) {
        const f = quantileRegression(pts, tau);
        close(f.slope, 0.3);
        close(f.at(2002), 1.6);
    }
});

test('the 90th percentile sits above most points and the 20th below', () => {
    // Ten machines a year for ten years around a 1.5x-a-year trend.
    const pts = [];
    for (let year = 2015; year < 2025; year++)
        for (let k = 0; k < 10; k++)
            pts.push({ x: year, y: Math.log10(1.5) * (year - 2015) + (k - 4.5) * 0.1 });
    const hi = quantileRegression(pts, 0.9), lo = quantileRegression(pts, 0.2);
    close(hi.slope, Math.log10(1.5), 1e-9);
    close(lo.slope, Math.log10(1.5), 1e-9);
    const below = f => pts.filter(p => p.y <= f.at(p.x) + 1e-12).length / pts.length;
    assert.ok(below(hi) >= 0.9 && below(lo) >= 0.2 && below(lo) < 0.5);
});

test('fitModalityTrend filters by modality and reports a yearly factor', () => {
    const recs = [];
    for (let year = 2016; year <= 2024; year++) {
        recs.push({ modality: 'superconducting', year, qubits: 5 * 2 ** (year - 2016), twoQubitError: 0.02 * 0.8 ** (year - 2016) });
        recs.push({ modality: 'trapped ion', year, qubits: 5 * 1.3 ** (year - 2016), twoQubitError: 0.01 * 0.6 ** (year - 2016) });
    }
    const sc = fitModalityTrend(recs, { modality: 'superconducting', metric: 'qubits' });
    close(sc.factorPerYear, 2, 1e-9);
    close(sc.valueAt(2026), 5 * 2 ** 10, 1e-6);
    const ion = fitModalityTrend(recs, { modality: 'trapped ion', metric: 'twoQubitError' });
    close(ion.factorPerYear, 0.6, 1e-9);
    assert.equal(fitModalityTrend(recs, { modality: 'neutral atom' }), null);
});

test('frontier keeps the best value each year', () => {
    const pts = trendPoints([
        { year: 2020, qubits: 10, twoQubitError: 0.01 }, { year: 2020, qubits: 50, twoQubitError: 0.02 },
        { year: 2021, qubits: 20, twoQubitError: 0.005 },
    ], { metric: 'twoQubitError' });
    assert.deepEqual(frontierPoints(pts, 'twoQubitError').map(p => p.x), [2020, 2021]);
    close(10 ** frontierPoints(pts, 'twoQubitError')[0].y, 0.01, 1e-12);
});

// Wiring: the optional historical choices for qubit growth and error rate.
import { setHistoricalRecords, historicalQubitGrowth, historicalErrorRateChange } from '../src/store/historicalBaseline.js';
import { projectRoadmap } from '../src/store/roadmapProjection.js';
import { qecSettings } from '../src/store/qecRatio.js';

function synthetic() {
    const recs = [];
    for (let year = 2016; year <= 2025; year++) {
        recs.push({ modality: 'superconducting', year, qubits: 5 * 1.5 ** (year - 2016), twoQubitError: 0.02 * 0.9 ** (year - 2016) });
        recs.push({ modality: 'trapped ion', year, qubits: 5 * 1.3 ** (year - 2016), twoQubitError: 0.01 * 0.7 ** (year - 2016) });
    }
    return recs;
}

test('historical extrapolation continues the last point at the technology\'s growth', () => {
    setHistoricalRecords(synthetic(), { methods: { qubits: 'quantile', twoQubitError: 'quantile' } });
    close(historicalQubitGrowth('trappedIon'), 1.3, 1e-9);
    const p = projectRoadmap({ 2026: 100, 2027: 10000 }, 'historical-trappedIon');
    assert.equal(p.method, 'historical');
    close(p.growthPerYear, 1.3, 1e-9);
    close(p.at(2029), Math.log10(10000 * 1.3 ** 2), 1e-9);
    // Without a fit (neutral atom) it falls back to the last step.
    const q = projectRoadmap({ 2026: 100, 2027: 10000 }, 'historical-neutralAtom');
    assert.equal(q.method, 'exponential');
    close(q.growthPerYear, 100, 1e-9);
    setHistoricalRecords(null, { reset: true });
});

test('historical error-rate trend replaces the typed yearly change', () => {
    setHistoricalRecords(synthetic(), { methods: { qubits: 'quantile', twoQubitError: 'quantile' } });
    close(historicalErrorRateChange('superconducting'), -10, 1e-9);
    const model = { hardwareName: 'IBM 2025 (Superconducting)', qec: { twoQubitError: 0.15, errorRateChange: 0, errorRateTrend: 'historical' } };
    const q = qecSettings(model);
    close(q.errorRateChange, -10, 1e-9);
    assert.equal(q.errorRateTrend, 'historical');
    // Default is unchanged.
    assert.equal(qecSettings({ ...model, qec: { twoQubitError: 0.15, errorRateChange: 5 } }).errorRateChange, 5);
    setHistoricalRecords(null, { reset: true });
});

test('QIR 2026 data gives baselines for superconducting and trapped ion only', () => {
    setHistoricalRecords(null, { reset: true });
    const sc = historicalQubitGrowth('superconducting'), ion = historicalQubitGrowth('trappedIon');
    assert.ok(sc > 1.1 && sc < 1.4, `superconducting ${sc}`);
    assert.ok(ion > 1.2 && ion < 1.5, `trapped ion ${ion}`);
    assert.ok(historicalErrorRateChange('superconducting') < -10);
    assert.ok(historicalErrorRateChange('trappedIon') < historicalErrorRateChange('superconducting'));
    assert.equal(historicalErrorRateChange('neutralAtom'), null);
    assert.equal(historicalQubitGrowth('neutralAtom'), null);
});
