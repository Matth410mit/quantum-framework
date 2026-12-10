// Built-in hardware presets. This is plain data so the share links and the
// comparison worker can use it too. hardwares.js adds the user's own hardware.

const currentYear = new Date().getFullYear();

function typesByYear(roadmap, demonstratedUpTo = currentYear) {
    const out = {};
    for (const y of Object.keys(roadmap)) {
        out[Number(y)] = Number(y) <= demonstratedUpTo ? 'demonstrated' : 'projected';
    }
    return out;
}

// Superconducting: the framework paper's base case, 10^6 = speed ratio 10^4 x
// 100 gates per logical gate (arXiv 2310.15505, Sec. III-C). The paper takes
// IBM's 555 ns gate (about 2,800 cycles of a 5 GHz CPU) and rounds the ratio
// up to 10^4, so Manual mode (gate time x GHz) gives less than 10^6. See
// docs/model-decisions.md.
//
// The slowdown stays the same every year (quantumImprovementRate: 0).
// Error-correction cycles have not been getting faster: Google's took 921 ns in
// 2023 and 1,100 ns in 2024. Users can still set a yearly change.
const defaultAdvancedSlowdown = {
    superconducting: { gateTime: 555, cpuGHz: 5, speed: 10000, gateOverhead: 100, algorithmConstant: 1 },
    // Trapped ions: a logical gate takes about one error-correction round, so
    // there is no extra gate overhead. Rounds take from a few ms (arXiv
    // 2611.21906) to about 200 ms (Quantinuum H1, arXiv 2107.07505). 60 ms is
    // 3 x 10^8 cycles of a 5 GHz CPU, 10^8.48.
    trappedIon: { gateTime: 60000000, cpuGHz: 5, speed: 300000000, gateOverhead: 1, algorithmConstant: 1 },
    // Neutral atoms: a logical gate takes about one error-correction round
    // (4.45 ms) plus a transversal CNOT (0.655 ms) in Harvard/QuEra's 2025
    // experiment (arXiv 2506.20661). About 5 ms, so 2.5 x 10^7 cycles of a
    // 5 GHz CPU and no extra gate overhead: 10^7.4.
    neutralAtom: { gateTime: 5000000, cpuGHz: 5, speed: 25000000, gateOverhead: 1, algorithmConstant: 1 },
};

// Roadmaps hold the machines each vendor has built, the largest one running
// in 2026 (the year these were checked), and its targets up to 2028. Vendors
// have mostly met their one- and two-year targets and mostly missed longer
// ones, so later targets are left out (listed in the comments). Past the last
// point each roadmap keeps the growth of its last step (roadmapProjection.js),
// as in the published calculator. The targets are used as published, with no
// cap or pace. See docs/model-decisions.md (decisions 9 and 14).
const BUILT_UP_TO = 2026;

// Heron (156 qubits) is still IBM's largest in 2026. Two linked 520-qubit
// Nighthawk r3 chips (1,040) are planned for 2027. Left out: Starling (2029)
// and Blue Jay (2033).
const ibm2025Roadmap = {
    2024: 156,
    2025: 156,
    2026: 156,
    2027: 1040,
};

// Sycamore (2019) and Willow (2024). Google gives no dated qubit targets.
// Willow is still its largest in 2026. A 2026 point repeating 105 would make
// the last step flat, so it is left out and the roadmap continues the
// 2019-2024 step (1.15x a year).
const googleRoadmap = {
    2019: 53,
    2024: 105,
};

// Euro-Q-Exa (54 qubits, Feb 2026). Targets 300 (2027) and 1,000 (2028).
// Left out: 10,000 (2030) and 1,000,000 (2033).
const iqmRoadmap = {
    2024: 20,
    2026: 54,
    2027: 300,
    2028: 1000,
};

// H2 (56, 2024), Helios (98, 2025), Sol (192, 2027). Left out: Apollo (2029).
const quantinuumRoadmap = {
    2024: 56,
    2025: 98,
    2026: 98,
    2027: 192,
};

// Aria (25, 2022), Forte (36, 2024), Tempo (100, 2025, still the largest in
// 2026; Superion 256 ships in 2027). Targets 10,000 (2027) and 20,000 (2028).
// Physical qubits, not algorithmic qubits (#AQ). Left out: 200,000 (2029)
// and 2,000,000 (2030).
const ionqRoadmap = {
    2022: 25,
    2024: 36,
    2025: 100,
    2026: 100,
    2027: 10000,
    2028: 20000,
};

// Ankaa-3 (84, 2024), Cepheus-1-108Q (Apr 2026), 300+ by mid-2028. Left out:
// about 1,000 "within three years" (Nov 2026).
const rigettiRoadmap = {
    2018: 19,
    2021: 40,
    2024: 84,
    2026: 108,
    2028: 300,
};

// Aquila (256, 2022) and Gemini at AIST (260, 2025). The June 2026 roadmap
// puts 10,000+ in Libra in 2028. The Jan 2024 roadmap's 3,000 (2025) and
// 10,000 (2026) were not built.
const queraRoadmap = {
    2022: 256,
    2025: 260,
    2026: 260,
    2028: 10000,
};

// Orion Beta (100+, 2024) and a 200-qubit system in Saudi Arabia (H1 2026).
// Targets 1,000 (early 2027) and Centaurus, about 10,000 (2028). Its
// logical-qubit targets are not used.
const pasqalRoadmap = {
    2024: 100,
    2026: 200,
    2027: 1000,
    2028: 10000,
};

// Infleqtion's targets are logical qubits: 30 shown in Sept 2026 (on 80
// atoms) and 100 by 2028, converted at that 80:30, the only physical figure it
// gives. Left out: 1,000 logical (2,667 physical) by 2030.
const infleqtionRoadmap = {
    2026: 80,
    2028: 267,
};

// Two-qubit error rates, which set the physical-logical qubit ratio
// (qecRatio.js, decision 14 in docs/model-decisions.md). Approximate: vendors
// report these differently (median vs best, one chip vs a fleet) and they
// drift with calibration. Each has its source and date. twoQubitError is the
// two-qubit gate error in percent: a median where the vendor gives one,
// otherwise its headline figure. The papers' formula uses the gate error
// only, so measured logical error suppression (lambda) is not used.
// errorRateChange is the yearly change, 0 = held at the published value.
const qecFor = (fields) => ({ errorRateChange: 0, ...fields });
const QEC = {
    // Heron r3 (ibm_pittsburgh), median 2Q error 1.52e-3, public dashboard,
    // July 2025 (postquantum.com/industry-news/ibm-heron-r3-pittsburgh).
    ibm: qecFor({ twoQubitError: 0.15, source: 'Heron r3 median two-qubit error, IBM dashboard', date: '2025-07' }),
    // Willow: mean simultaneous CZ error 0.33% (Willow spec sheet; the chip of
    // Google Quantum AI, Nature 2024, arXiv 2408.13687, which measured
    // Lambda = 2.14).
    google: qecFor({ twoQubitError: 0.33, source: 'Willow mean simultaneous CZ error 0.33%, Willow spec sheet', date: '2024-12' }),
    // Cepheus-1-108Q, 99.5% median 2Q fidelity, Q3 2026 results (Nov 11, 2026).
    rigetti: qecFor({ twoQubitError: 0.5, source: 'Cepheus-1-108Q median two-qubit fidelity 99.5%, Q3 2026 results', date: '2026-11' }),
    // Emerald (54 qubits), 99.5% median CZ fidelity, early characterization
    // (AWS Braket launch blog, July 21, 2025).
    iqm: qecFor({ twoQubitError: 0.5, source: 'Emerald 54-qubit median CZ fidelity 99.5%, AWS Braket launch', date: '2025-07' }),
    // 99.9% 2Q fidelity measured on IonQ's barium development system (Sept
    // 2024), the basis of Tempo; Tempo's own median is not published (its page
    // lists a 99.9% target). The 99.99% of Oct 2025 is a lab prototype.
    ionq: qecFor({ twoQubitError: 0.1, source: 'Barium development system 99.9% two-qubit fidelity (Tempo median not published)', date: '2024-09' }),
    // Helios, 99.92% 2Q fidelity (launch briefing, Nov 5, 2025).
    quantinuum: qecFor({ twoQubitError: 0.08, source: 'Helios two-qubit fidelity 99.92%, launch', date: '2025-11' }),
    // CZ fidelity 99.854(4)% (Evered et al., "High-fidelity entangling gates
    // and nonlocal circuits with neutral atoms", arXiv 2604.25987, Apr 2026),
    // from the Harvard/MIT group that builds QuEra's systems; 99.941% with
    // loss postselection, not used.
    quera: qecFor({ twoQubitError: 0.15, source: 'CZ fidelity 99.85%, Evered et al. 2026 (arXiv 2604.25987)', date: '2026-04' }),
    // 99.4% "peak" 2Q fidelity, paper under review (Pasqal Analyst Day, July
    // 2026). A peak, not a median, so likely optimistic.
    pasqal: qecFor({ twoQubitError: 0.6, source: 'Peak two-qubit fidelity 99.4%, Pasqal 2026 Analyst Day', date: '2026-07' }),
    // 99.73% 2Q fidelity, quoted in its 100-qubit NQCC system announcement
    // (Mar 16, 2026). Its 2024 paper had 99.35% (arXiv 2408.08288). It has not
    // published a logical error rate.
    infleqtion: qecFor({ twoQubitError: 0.27, source: 'Two-qubit fidelity 99.73%, NQCC 100-qubit system announcement', date: '2026-03' }),
};

// provenance is who published the roadmap numbers (see PROVENANCES in roadmapSchema.js).
export const PRESETS = [
    {
        hardwareName: "IBM 2025 (Superconducting)",
        penaltyInput: "sqrt(q)",
        processors: 5,
        hardwareSlowdown: 6,
        costFactor: null,
        quantumImprovementRate: 0,
        costImprovementRate: -10,
        qec: QEC.ibm,
        roadmap: ibm2025Roadmap,
        dataPointTypes: typesByYear(ibm2025Roadmap, BUILT_UP_TO),
        roadmapUnit: "physical",
        extrapolationType: "exponential",
        advancedSlowdown: defaultAdvancedSlowdown.superconducting,
        reference: "https://www.ibm.com/quantum/hardware#roadmap",
        provenance: "vendor-published",
    },
    {
        hardwareName: "Google (Superconducting)",
        penaltyInput: "sqrt(q)",
        processors: 5,
        hardwareSlowdown: 6,
        costFactor: null,
        quantumImprovementRate: 0,
        costImprovementRate: -10,
        qec: QEC.google,
        roadmap: googleRoadmap,
        dataPointTypes: typesByYear(googleRoadmap, BUILT_UP_TO),
        roadmapUnit: "physical",
        extrapolationType: "exponential",
        advancedSlowdown: defaultAdvancedSlowdown.superconducting,
        reference: "Sycamore (2019) and Willow (2024).",
        provenance: "vendor-published",
    },
    {
        hardwareName: "Rigetti (Superconducting)",
        penaltyInput: "sqrt(q)",
        processors: 5,
        hardwareSlowdown: 6,
        costFactor: null,
        quantumImprovementRate: 0,
        costImprovementRate: -10,
        qec: QEC.rigetti,
        roadmap: rigettiRoadmap,
        dataPointTypes: typesByYear(rigettiRoadmap, BUILT_UP_TO),
        roadmapUnit: "physical",
        extrapolationType: "exponential",
        advancedSlowdown: defaultAdvancedSlowdown.superconducting,
        reference: "https://thequantuminsider.com/2026/11/11/rigetti-q3-2026-results-quantum-computing-roadmap/",
        provenance: "vendor-published",
    },
    {
        hardwareName: "IQM (Superconducting)",
        penaltyInput: "sqrt(q)",
        processors: 5,
        hardwareSlowdown: 6,
        costFactor: null,
        quantumImprovementRate: 0,
        costImprovementRate: -10,
        qec: QEC.iqm,
        roadmap: iqmRoadmap,
        dataPointTypes: typesByYear(iqmRoadmap, BUILT_UP_TO),
        roadmapUnit: "physical",
        extrapolationType: "exponential",
        advancedSlowdown: defaultAdvancedSlowdown.superconducting,
        reference: "https://iqm.tech/technology/roadmap/",
        provenance: "vendor-published",
    },
    {
        hardwareName: "IonQ (Trapped Ion)",
        penaltyInput: "1",
        processors: 5,
        hardwareSlowdown: 8.48,
        costFactor: null,
        quantumImprovementRate: 0,
        costImprovementRate: -10,
        qec: QEC.ionq,
        roadmap: ionqRoadmap,
        dataPointTypes: typesByYear(ionqRoadmap, BUILT_UP_TO),
        roadmapUnit: "physical",
        extrapolationType: "exponential",
        advancedSlowdown: defaultAdvancedSlowdown.trappedIon,
        reference: "https://www.ionq.com/roadmap",
        provenance: "vendor-published",
    },
    {
        hardwareName: "Quantinuum (Trapped Ion)",
        penaltyInput: "1",
        processors: 5,
        hardwareSlowdown: 8.48,
        costFactor: null,
        quantumImprovementRate: 0,
        costImprovementRate: -10,
        qec: QEC.quantinuum,
        roadmap: quantinuumRoadmap,
        dataPointTypes: typesByYear(quantinuumRoadmap, BUILT_UP_TO),
        roadmapUnit: "physical",
        extrapolationType: "exponential",
        advancedSlowdown: defaultAdvancedSlowdown.trappedIon,
        reference: "https://www.quantinuum.com/press-releases/quantinuum-unveils-accelerated-roadmap-to-achieve-universal-fault-tolerant-quantum-computing-by-2030",
        provenance: "vendor-published",
    },
    {
        hardwareName: "QuEra (Neutral Atom)",
        penaltyInput: "1",
        processors: 5,
        hardwareSlowdown: 7.4,
        costFactor: null,
        quantumImprovementRate: 0,
        costImprovementRate: -10,
        qec: QEC.quera,
        roadmap: queraRoadmap,
        dataPointTypes: typesByYear(queraRoadmap, BUILT_UP_TO),
        roadmapUnit: "physical",
        extrapolationType: "exponential",
        advancedSlowdown: defaultAdvancedSlowdown.neutralAtom,
        reference: "https://quantumcomputingreport.com/quera-updates-neutral-atom-quantum-roadmap-with-2028-fault-tolerant-launch-on-amazon-braket/",
        provenance: "vendor-published",
    },
    {
        hardwareName: "Pasqal (Neutral Atom)",
        penaltyInput: "sqrt(q)",
        processors: 5,
        hardwareSlowdown: 7.4,
        costFactor: null,
        quantumImprovementRate: 0,
        costImprovementRate: -10,
        qec: QEC.pasqal,
        roadmap: pasqalRoadmap,
        dataPointTypes: typesByYear(pasqalRoadmap, BUILT_UP_TO),
        roadmapUnit: "physical",
        extrapolationType: "exponential",
        advancedSlowdown: defaultAdvancedSlowdown.neutralAtom,
        reference: "https://www.pasqal.com/newsroom/pasqal-releases-2025-roadmap/",
        provenance: "vendor-published",
    },
    {
        hardwareName: "Infleqtion (Neutral Atom)",
        penaltyInput: "sqrt(q)",
        processors: 5,
        hardwareSlowdown: 7.4,
        costFactor: null,
        quantumImprovementRate: 0,
        costImprovementRate: -10,
        qec: QEC.infleqtion,
        roadmap: infleqtionRoadmap,
        dataPointTypes: typesByYear(infleqtionRoadmap, BUILT_UP_TO),
        roadmapUnit: "physical",
        extrapolationType: "exponential",
        advancedSlowdown: defaultAdvancedSlowdown.neutralAtom,
        reference: "https://thequantuminsider.com/2026/09/24/infleqtion-achieves-30-entangled-logical-qubits-on-its-sqale-quantum-computer/",
        provenance: "third-party",
    },
];

export const PRESET_NAMES = new Set(PRESETS.map(h => h.hardwareName));
