// Checks for the error-rate ratio (src/store/qecRatio.js): the surface-code
// overhead of Gundlach et al. 2025 (arXiv 2511.01253, Eq. 2), from Sevilla
// and Riedel 2020. Run with: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { ratioAtErrorRate, codeDistanceForRatio, qecSettings, ratioForYear, errorRate, P_THRESHOLD, P_LOGICAL } from '../src/store/qecRatio.js';
import { PRESETS } from '../src/store/hardwarePresets.js';

const close = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol, `${a} != ${b}`);

test('matches the paper\'s formula written out', () => {
    for (const p of [1e-4, 1e-3, 1.5e-3, 5e-3]) {
        const f = (4 * Math.log10(Math.sqrt(10) * p / 1e-18) / Math.log10(1e-2 / p) + 1) ** 2;
        close(ratioAtErrorRate(p), f, 1e-6);
    }
    assert.equal(P_THRESHOLD, 1e-2);
    assert.equal(P_LOGICAL, 1e-18);
});

test('ratio is (2d - 1)^2 for the d that reaches pL', () => {
    const p = 1e-3;
    const d = codeDistanceForRatio(ratioAtErrorRate(p));
    // pL = sqrt(10) pth (p / pth)^((d+1)/2)
    close(Math.log10(Math.sqrt(10) * P_THRESHOLD) + (d + 1) / 2 * Math.log10(p / P_THRESHOLD), -18, 1e-9);
});

test('hand-worked values: 0.1% gives 63^2 = 3,969', () => {
    close(ratioAtErrorRate(1e-3), 3969, 1e-6);
});

test('at or above threshold there are no logical qubits', () => {
    assert.equal(ratioAtErrorRate(0.01), Infinity);
    assert.equal(ratioAtErrorRate(0.02), Infinity);
    assert.equal(codeDistanceForRatio(Infinity), Infinity);
});

test('lower error rates need fewer physical qubits', () => {
    let last = Infinity;
    for (const p of [9e-3, 5e-3, 1e-3, 1e-4, 1e-6]) {
        const r = ratioAtErrorRate(p);
        assert.ok(r < last);
        last = r;
    }
});

test('a yearly change compounds from this year, with no floor', () => {
    const y = new Date().getFullYear();
    const q = qecSettings({ qec: { twoQubitError: 0.5, errorRateChange: -50 } });
    close(errorRate(q, y), 0.005);
    close(errorRate(q, y + 10), 0.005 * 0.5 ** 10, 1e-15);
    close(ratioForYear(q, y + 10), ratioAtErrorRate(0.005 * 0.5 ** 10), 1e-6);
});

test('every preset has an error rate below threshold', () => {
    for (const h of PRESETS) {
        const r = ratioForYear(qecSettings(h));
        assert.ok(Number.isFinite(r) && r > 25, `${h.hardwareName}: ${r}`);
    }
});
