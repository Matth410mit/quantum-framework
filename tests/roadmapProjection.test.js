// Checks for the roadmap projection (src/store/roadmapProjection.js): past
// its last point a roadmap keeps the growth of its last step, as in the
// published calculator (Mejia et al. 2025). Run with: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { projectRoadmap, interpolationKind } from '../src/store/roadmapProjection.js';
import { PRESETS } from '../src/store/hardwarePresets.js';

const close = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol, `${a} != ${b}`);

test('exponential continues the last step\'s yearly factor', () => {
    // Earlier steps grow 2x a year; the last step is 10x in a year.
    const p = projectRoadmap({ 2020: 10, 2021: 20, 2022: 40, 2023: 400 });
    close(p.growthPerYear, 10);
    close(p.at(2025), Math.log10(400 * 100));
});

test('no cap: a 100x jump keeps growing 100x a year', () => {
    const p = projectRoadmap({ 2026: 100, 2027: 10000 });
    close(p.growthPerYear, 100);
    close(p.at(2030), Math.log10(1e4 * 1e6));
});

test('linear continues the last step in qubits a year', () => {
    const p = projectRoadmap({ 2020: 100, 2022: 300, 2024: 1000 }, 'linear');
    close(p.growthPerYear, 350);
    close(p.at(2026), 1700);
});

test('one point stays flat; gaps between years are handled', () => {
    close(projectRoadmap({ 2025: 50 }).at(2040), Math.log10(50));
    const p = projectRoadmap({ 2019: 53, 2024: 105 });
    close(p.growthPerYear, (105 / 53) ** (1 / 5));
});

test('old "damped" setting is continued exponentially', () => {
    const r = { 2024: 100, 2027: 800 };
    close(projectRoadmap(r, 'damped').at(2030), projectRoadmap(r, 'exponential').at(2030));
    assert.equal(interpolationKind('damped'), 'exponential');
});

test('every preset starts its projection at its last point', () => {
    for (const h of PRESETS) {
        const years = Object.keys(h.roadmap).map(Number);
        const last = Math.max(...years);
        close(projectRoadmap(h.roadmap).at(last), Math.log10(h.roadmap[last]));
    }
});

test('fit uses all points and starts from the last point', () => {
    // 10x a year for three steps, then a flat last step.
    const r = { 2020: 10, 2021: 100, 2022: 1000, 2023: 1000 };
    const last = projectRoadmap(r);
    close(last.growthPerYear, 1);
    const fit = projectRoadmap(r, 'fit');
    assert.equal(fit.method, 'fit');
    // OLS slope of log10 values 1, 2, 3, 3 over years 0..3 is 0.7.
    close(fit.slope, 0.7);
    close(fit.at(2023), 3);
    close(fit.at(2025), 3 + 1.4);
});

test('weighted fit leans toward recent points, halving every 2 years', () => {
    const r = { 2020: 10, 2021: 100, 2022: 1000, 2023: 1000 };
    const fit = projectRoadmap(r, 'fit').slope;
    const weighted = projectRoadmap(r, 'fit-weighted').slope;
    assert.ok(weighted < fit, `${weighted} should be below ${fit}`);
    assert.ok(weighted > 0);
    // Two points: both fits equal the last step. One point: flat.
    close(projectRoadmap({ 2026: 100, 2027: 1000 }, 'fit-weighted').growthPerYear, 10);
    close(projectRoadmap({ 2026: 100 }, 'fit').growthPerYear, 1);
    assert.equal(interpolationKind('fit'), 'exponential');
});
