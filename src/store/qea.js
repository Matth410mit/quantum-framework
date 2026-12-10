// Quantum economic advantage (QEA) math, used by Models.vue and the hardware
// comparison graph. This was moved here from Models.vue.

import * as math from 'mathjs';
import * as utils from './utils';
import { isErrorRateMode, qecSettings, ratioForYear } from './qecRatio';

const currentYear = new Date().getFullYear();

// returns log_10 of the problem size where qa is reached
// processors only apply if the variable p is used in the classical function
// logScale searches over log10(n) instead of n. It gives the same answer in
// fewer steps, which matters for the hardware comparison since it runs this
// many times.
// slowdown: log10, already worked out for the year (the hardware slowdown for
// speed, the cost factor for cost). processors: log10 of the classical cores.
export function getQuantumAdvantage(logClassicalFunction, logQuantumFunction, logPenaltyFunction, slowdown, processors, { logScale = false } = {}) {
    let adjustmentFactor = Number(slowdown);

    if (slowdown == null || isNaN(adjustmentFactor)) {
        console.log(`Slowdown or cost factor is null or NaN: ${slowdown}`);
        return 0;
    }

    adjustmentFactor = math.max(adjustmentFactor, 0);

    // The comparably priced classical machine is the same size every year.
    const p = Math.pow(10, Number(processors));

    function evaluate(n) {
        let scope = { n: n, p };
        let value = logClassicalFunction(n, scope) - logQuantumFunction(n) - logPenaltyFunction(n) - adjustmentFactor;
        return value;
    }

    let upperBound = 10 ** 100;
    let lowerBound = 2;
    // Start from the first n where both formulas are defined. Some formulas
    // don't work for very small n, which used to make the whole search fail.
    while (lowerBound < 50 && !Number.isFinite(evaluate(lowerBound))) {
        lowerBound += 0.25;
    }
    let lastValue = evaluate(lowerBound);
    while (lowerBound < 50 && lastValue >= 0) {
        lowerBound += 0.25;
        let nextValue = evaluate(lowerBound);

        lastValue = nextValue;
    }
    if (logScale) {
        return firstCrossingLogScale(evaluate, lowerBound, upperBound);
    }

    let result = utils.bisectionMethod(evaluate, lowerBound, upperBound, "QA bisection");

    if (result === null) {
        console.log(`QA bisection returned null; adjustmentFactor was ${adjustmentFactor}`);
        console.log("lowerBound:", lowerBound, "upperBound:", upperBound);
        console.log("f(lowerBound):", evaluate(lowerBound), "f(upperBound):", evaluate(upperBound));
        return null;
    }
    else if (result == 0) {
        return 0;
    }
    else if (result == Infinity) {
        return Infinity;
    }


    // if (lowerBound > 2) {
    //     console.log(`Final lowerBound guess was ${lowerBound}`);
    // }

    return Math.log10(result);
}

// log10 of the smallest n between lowerBound and upperBound where evaluate
// becomes positive. Returns 0, Infinity or null like the search above. It steps
// up by a factor of 10 at a time and then narrows down within that step, which
// avoids precision problems at very large n.
function firstCrossingLogScale(evaluate, lowerBound, upperBound) {
    const f = x => evaluate(10 ** x);
    const lo = Math.log10(lowerBound), hi = Math.log10(upperBound);
    const fLo = evaluate(lowerBound), fHi = f(hi);
    if (fLo == null || fHi == null || isNaN(fLo) || isNaN(fHi)) return null;
    if (fLo >= 0) return 0;
    if (fHi < 0) return Infinity;
    let a = lo;
    for (let b = Math.min(Math.floor(lo) + 1, hi); ; b = Math.min(b + 1, hi)) {
        const fb = f(b);
        if (fb == null || isNaN(fb)) return null;
        if (fb >= 0) {
            const root = utils.bisectionMethod(f, a, b, "QA bisection (log scale)");
            return root === 0 ? a : root;
        }
        if (b >= hi) return Infinity;
        a = b;
    }
}

// Replaces q in a formula with the qubits needed for size n, so the work and
// penalty formulas can use q.
export function convertQubits(model, expression) {
    return utils.replaceVariable(expression, "q", `(${utils.modelQubitsNeeded(model)})`);
}

// log10 of the physical qubits per logical qubit in a given year, worked out
// from the hardware's two-qubit error rate (qecRatio.js). Infinity when the
// error rate is at or above the threshold. 0 for a roadmap in logical qubits.
export function logRatioFunction(model) {
    if (!isErrorRateMode(model)) return () => 0;
    const qec = qecSettings(model);
    return year => Math.log10(ratioForYear(qec, year));
}

// log10 of the logical qubits available in a given year: the roadmap's
// physical qubits divided by the ratio. Fewer than one logical qubit counts
// as one (log 0), as in the published calculator.
export function logicalQubitsFunction(model) {
    const logRatioAt = logRatioFunction(model);
    return year => {
        const logPhysical = utils.getPhysicalQubits(year, model.roadmap, model.extrapolationType);
        const logLogical = logPhysical - logRatioAt(year);
        return Number.isFinite(logLogical) ? Math.max(logLogical, 0) : 0;
    };
}

// log10 of the largest problem size that fits in the logical qubits
// available in a given year: Feas(t) = QPS(R(t) / PLQR(t)) in Mejia et al.
// (2025). With no logical qubit at all (error rate at or above threshold),
// nothing is feasible.
export function feasibilityFunction(model) {
    const logRatioAt = logRatioFunction(model);
    const logicalAt = logicalQubitsFunction(model);
    const qubitsNeeded = utils.modelQubitsNeeded(model);
    return year => Number.isFinite(logRatioAt(year))
        ? utils.problemSizeForQubits(qubitsNeeded, logicalAt(year))
        : 0;
}

// log10 of the hardware slowdown in a given year. It changes by
// quantumImprovementRate percent a year and never goes below 0.
export function slowdownFunction(model) {
    const slowdown = Number(model.hardwareSlowdown);
    const rate = Math.log10(utils.percentageToFraction(Number(model.quantumImprovementRate)));
    return year => Math.max(slowdown + (year === currentYear ? 0 : (year - currentYear) * rate), 0);
}

// null (or an empty input) means the cost factor is computed; a number is
// one the user set.
export function isComputedCostFactor(costFactor) {
    return costFactor == null || costFactor === '';
}

// log10 of what one logical operation costs, in classical operations, in a
// given year. The computed value is the machine's price for one logical step
// (it costs as much as 10^processors classical cores) shared by its logical
// qubits. A value the user set changes by costImprovementRate percent a year.
export function costFactorFunction(model) {
    if (!isComputedCostFactor(model.costFactor)) {
        const costFactor = Number(model.costFactor);
        const rate = Math.log10(utils.percentageToFraction(Number(model.costImprovementRate)));
        return year => costFactor + (year === currentYear ? 0 : (year - currentYear) * rate);
    }
    const slowdownAt = slowdownFunction(model);
    const processors = Number(model.processors);
    const logicalAt = logicalQubitsFunction(model);
    return year => slowdownAt(year) + processors - logicalAt(year);
}

// The feasibility and advantage curves for a model, and the QEA years where
// they cross: tStar for speed and tCostStar for cost. A year of 0 means QEA
// was already reached, Infinity means not before 3000, and null means the
// calculation failed.
// fast trades a little precision for speed. The hardware comparison uses it
// because it runs dozens of models at once.
export function quantumEconomicAdvantage(model, { fast = false } = {}) {
    const search = { logScale: fast };
    const yearTolerance = fast ? 1e-3 : 1e-7;

    const qubitsNeeded = utils.modelQubitsNeeded(model);
    const penaltyInput = convertQubits(model, model.penaltyInput);

    //lcf = logged classical function
    const lcf = utils.createLoggedFunction(model.classicalRuntimeInput);
    const lqf = utils.createLoggedFunction(model.quantumRuntimeInput);
    const lpf = utils.createLoggedFunction(penaltyInput);

    //lcfc = logged classical function cost
    const lcfc = utils.createLoggedFunction(model.classicalWork);
    const lqfc = utils.createLoggedFunction(convertQubits(model, model.quantumWork));

    const slowdownAt = slowdownFunction(model);
    const costFactorAt = costFactorFunction(model);
    const processors = Number(model.processors);
    const logRatioAt = logRatioFunction(model);

    // Largest feasible problem size each year (cached: the speed and cost
    // searches ask for the same years).
    const feasibleRaw = feasibilityFunction(model);
    const feasibleCache = new Map();
    const quantumFeasible = year => {
        if (!feasibleCache.has(year)) {
            if (feasibleCache.size > 5000) feasibleCache.clear();
            feasibleCache.set(year, feasibleRaw(year));
        }
        return feasibleCache.get(year);
    };

    // slowdownOf(year) gives the log10 slowdown, or cost factor, for that year
    function qa(logClassicalFunction, logQuantumFunction, logPenaltyFunction, slowdownOf) {
        return year => getQuantumAdvantage(logClassicalFunction, logQuantumFunction, logPenaltyFunction, slowdownOf(year), processors, search)
    }

    const hasTimeCap = model.maxComputeTimeLog != null;

    // If there is a max compute time, also limit feasibility by it.
    function capped(feasible) {
        if (!hasTimeCap) return feasible;
        return function(year) {
            const qubitFeasible = feasible(year);
            // Largest problem size that fits in the time limit this year.
            const timeFeasible = utils.findTimeFeasibleProblemSize(lqf, lpf, model.maxComputeTimeLog, slowdownAt(year));
            return Math.min(qubitFeasible, timeFeasible);
        };
    }

    // Use the time-limited feasibility so the QEA year takes the limit into
    // account. Bad values are replaced with -1 so they don't break the search.
    // A null advantage means the formulas couldn't be evaluated, so it counts
    // as no advantage that year.
    function qeaYear(feasible, advantageOf, description) {
        return utils.bisectionMethod(year => {
            const advantage = advantageOf(year);
            const val = advantage === null ? NaN : feasible(year) - advantage;
            return Number.isFinite(val) ? val : -1;
        }, currentYear, 3000, description, yearTolerance);
    }

    const cappedFeasible = capped(quantumFeasible);
    const quantumAdvantage = qa(lcf, lqf, lpf, slowdownAt);
    const quantumCostAdvantage = qa(lcfc, lqfc, lpf, costFactorAt);

    const tStar = qeaYear(cappedFeasible, quantumAdvantage, "tStar in QEA");
    const tCostStar = qeaYear(cappedFeasible, quantumCostAdvantage, "tCostStar in QEA");

    return {
        tStar,
        tCostStar,
        quantumFeasible,
        cappedFeasible,
        hasTimeCap,
        quantumAdvantage,
        quantumCostAdvantage,
        qubitsNeeded,
        roadmapUnit: model.roadmapUnit,
        // year => physical qubits per logical qubit (1 for a logical roadmap).
        ratioAt: year => 10 ** logRatioAt(year),
        roadmap: model.roadmap,
        dataPointTypes: model.dataPointTypes,
    };
}
