# Model decisions

Modelling choices that change the calculator's answers, why they were made, and
what to keep in mind if they are revisited. Newest first.

## 17. Optional fits to all roadmap points, side-by-side view, softer note (Dec 10, 2026)

**Decision.** From the supervisor's notes: "side by side view of roadmaps and
data points and regression using all data points instead of just last two",
"exponential weighting to weigh recent points higher", demonstrated or
projected beside the roadmap values, a warning in Edit Roadmap and the
Hardware Comparison description, and Quantum Timelines starting earlier.
The default projection is still the last step (decision 14).

- **Two new Extrapolation Type options** in Edit Roadmap. "Fit to all
  points": past the last point, log10(qubits) grows at the slope of a
  least-squares line through all of the roadmap's points, starting from the
  last point. "Fit, recent points weighted more": the same with weights that
  halve every `FIT_HALF_LIFE` = 2 years before the last point. Two points
  give the last step; one point stays flat. Code: `fitSlope` and
  `projectRoadmap` in `src/store/roadmapProjection.js`.
- **Side-by-side view** on the Hardware Comparison page
  (`src/components/RoadmapProjectionsPanel.vue`): one small chart per
  hardware ticked above, same axes, with the roadmap's built and target
  points and the three projections, plus a growth table.
  Taken off the page on Dec 10, 2026, to be added back later: the component
  is kept and its lines in `HardwareComparisonPage.vue` are commented out.
- **Main-page roadmap table** shows "Demonstrated" or "Projected" beside
  each value.
- **Note** reworded everywhere to "Values after the machines already built
  are projections from vendor roadmaps, not confirmed results." It is at the
  top of Edit Roadmap and in the Hardware Comparison description (no longer
  a separate box there), and still with the calculator's graphs.
- **Quantum Timelines** starts at the roadmap's first point, with a "Today"
  line. Checked against a fixed start year (such as 2019): roadmaps that
  begin later (IBM 2024) would need values before their first point, which
  the calculator would have to invent, while the first point shows only real
  roadmap values. It is never later than today, so roadmaps that begin in
  the future start today as before, and never more than 10 years back
  (`timelineStartYear` in `src/store/roadmapNotation.js`). Before today the
  lines use the roadmap's points and today's error rate (or the yearly
  change, if set); the QEA years are still searched from today.

**Growth a year** (last step / fit / weighted fit): IBM 6.67 / 1.77 / 2.03;
Google 1.15 for all; Rigetti 1.67 / 1.29 / 1.35; IQM 3.33 / 2.68 / 2.97; IonQ
2.00 / 3.29 / 4.58; Quantinuum 1.96 / 1.45 / 1.47; QuEra 6.20 / 1.71 / 2.49;
Pasqal 10.0 / 3.00 / 3.76; Infleqtion 1.83 for all (two points).

**Effect on factoring** (speed / cost QEA):

| Hardware | Last step (default) | Fit to all points | Weighted fit |
|---|---|---|---|
| IBM 2025 | 2031.9 / 2031.6 | 2043.3 / 2042.4 | 2040.1 / 2039.4 |
| Google | 2116.7 / 2113.0 | same | same |
| Rigetti | 2052.6 / 2051.6 | 2076.7 / 2074.8 | 2069.4 / 2067.8 |
| IQM | 2037.4 / 2037.0 | 2039.5 / 2039.0 | 2038.4 / 2038.0 |
| IonQ | 2036.7 / 2036.0 | 2033.0 / 2032.7 | 2032.0 / 2031.6 |
| Quantinuum | 2042.6 / 2041.9 | 2055.3 / 2054.0 | 2054.4 / 2053.2 |
| QuEra | 2031.8 / 2031.6 | 2041.0 / 2040.1 | 2035.6 / 2035.1 |
| Pasqal | 2032.3 / 2032.1 | 2037.0 / 2036.5 | 2035.4 / 2035.1 |
| Infleqtion | 2047.2 / 2046.4 | same | same |

**Keep in mind.**

- The 2-year half-life was chosen for now. Preset roadmaps span 2 to 10
  years, so most of the weight sits on the last two or three points and the
  weighted fit lands between the fit and the last step. With longer
  histories, or roadmaps with points only a few months apart, 2 years may
  need revisiting; it is one constant.
- The fits use every roadmap point, built and targeted alike, so a single
  big target (IonQ's 10,000 in 2027) still pulls the slope up: IonQ's fit
  (3.29x) is faster than its last step (2.00x).
- Removed in decision 14, the log-linear fit of decision 11 is back only as
  an option, without its 80% band or caps.

## 16. Data fixes: Google's flat 2026 point, QuEra's error rate (Dec 9, 2026)

- **Google.** The 2026 point (105 qubits, added in decision 10 as "built
  today") is removed. It repeated Willow's 2024 count, so the last step was
  flat and Google never grew or reached QEA. The roadmap is now Sycamore 53
  (2019) and Willow 105 (2024), continued at that step, 1.15x a year.
- **QuEra.** Two-qubit error 0.5% to 0.15%: CZ fidelity 99.854(4)% in
  Evered et al., "High-fidelity entangling gates and nonlocal circuits with
  neutral atoms", arXiv 2604.25987 (Apr 2026), the Harvard/MIT group whose
  2023 result (0.5%) it replaces. 99.941% with loss postselection is not
  used. Ratio 46,763 to 5,945 physical per logical (d 108.6 to 39.1).

**Effect on factoring** (calculator default, speed / cost QEA): Google never
/ never to 2116.7 / 2113.0; QuEra 2033.0 / 2032.7 to 2031.8 / 2031.6.

## 15. Optional historical growth baseline by modality (Dec 9, 2026)

**Decision.** The calculator can continue a roadmap, and lower its two-qubit
error rate, at the pace that built machines of the same modality have shown,
instead of the roadmap's last step. Both are options; the default is still
decision 14 (last step, error rate held). Asked for by the supervisor: "a
historically achieved baseline and demonstrated growth rate per modality".

- **Qubits.** In the roadmap editor, "Historical superconducting trend
  (1.21x a year)" or "Historical trapped ion trend (1.35x a year)": past the
  roadmap's last point, log10(qubits) grows at the fitted rate. Stored as
  `extrapolationType: 'historical-<technology>'`, so it travels in share
  links like the other types.
- **Error rate.** Under the ratio inputs, "Use the historical trend" sets the
  yearly change of the two-qubit error from the fit (superconducting -21.2%,
  trapped ion -34.7% a year) instead of the typed value. Stored as
  `qec.errorRateTrend: 'historical'`.
- **Neutral atom** has no baseline (see below); its hardware keeps the last
  step, and the editor says so.

**Method.** After Gundlach, Kukina, Lynch and Thompson, "Quantum Deep
Learning Still Needs a Quantum Leap" (arXiv 2511.01253, App. C and E), the
FutureTech paper with a historical trend analysis. It fits superconducting
and trapped-ion hardware separately on MIT Quantum Index Report data: a
90th-percentile quantile regression of log qubits ("reflective of mainstream
providers like IBM") and a 20th-percentile one of log two-qubit error
("progress in state-of-the-art chips"). It finds ion qubit counts growing
like superconducting ones and ion errors falling faster, and gives no
neutral-atom trend. It doesn't print its fitted rates.

The full QIR database (288 records) isn't public. The downloadable QIR 2026
Chapter 10 files are chart data: yearly maximum and minimum tables plus a
list of 43 commercially available QPUs (and 33 prototyped or planned) that
report both qubits and two-qubit error, all from 2019 on. So:

- **Error rate: paper 4's method.** 20th-percentile quantile regression of
  log10(error) over the available QPUs, 2016 to 2026 (25 superconducting
  2019 to 2026, 14 trapped ion 2019 to 2025).
- **Qubits: largest available machine each year.** Least squares on
  log10(qubits) of each year's largest commercially available QPU
  (superconducting 11 years, 2016 to 2026; trapped ion 7, 2019 to 2025). The
  90th percentile of the 25 superconducting QPUs gives 1.05x a year, because
  the list starts in 2019 and is mostly 127-qubit Eagles in 2022 and smaller
  chips after; it doesn't reach the IBM-like growth the paper describes.

Code: `scripts/buildHistoricalQpus.mjs` turns `data/qir-2026/` into
`src/data/historicalQpus.js`; `src/store/historicalTrend.js` has the
quantile and least-squares fits; `src/store/historicalBaseline.js` picks the
method per metric (`METHODS`), the window (`FROM_YEAR`, `TO_YEAR`) and the
excluded modalities (`NO_BASELINE`). Swapping in the full QIR table later
only needs a new data file and `METHODS.qubits = 'quantile'`.

**Fits** (QIR 2026, growth a year):

| | Qubits, largest per year | Qubits, 90th pct | Error, 20th pct | Error, 10th / 50th pct | Error, best per year |
|---|---|---|---|---|---|
| Superconducting | 1.21x | 1.05x | -21.2% | -26.5% / -16.8% | -17.1% |
| Trapped ion | 1.35x | 1.31x | -34.7% | -39.0% / -35.9% | -35.8% |
| Neutral atom | 0.99x (5 years) | 3 QPUs | 3 QPUs | | |

**Sensitivity to the window** (superconducting qubits, largest per year):
2016 to 2026 1.21x, 2016 to 2025 1.27x, 2016 to 2022 1.56x, 2018 to 2026
1.10x, 2019 to 2026 1.09x. The largest available machine went 433 (Osprey,
2022) to 133 to 156 (Heron), so where the window ends matters. Trapped ion
stays at 1.35x for every window.

**Backtest** (largest per year, fit to 2021, predict 2022 to 2026; error in
orders of magnitude): superconducting trend -0.43, +0.24, +0.32, +0.58,
+0.77 against last step -0.24, +0.56, +0.78, +1.19, +1.52; trapped ion trend
within 0.21 against last step up to 1.08. Few points, but the same direction
as the backtests in decisions 1 and 11.

**Effect on factoring** (calculator default, Shor 2019 against GNFS, speed /
cost QEA; Google after decision 16):

| Hardware | Last step | Default | Historical qubits | Historical error | Both |
|---|---|---|---|---|---|
| IBM 2025 | 6.67x | 2031.9 / 2031.6 | 2075.2 / 2072.5 | 2031.3 / 2031.1 | 2057.0 / 2055.0 |
| Google | 1.15x | 2116.7 / 2113.0 | 2089.8 / 2087.2 | 2076.5 / 2073.8 | 2064.6 / 2062.5 |
| Rigetti | 1.67x | 2052.6 / 2051.6 | 2093.3 / 2090.7 | 2044.5 / 2043.6 | 2063.9 / 2061.9 |
| IQM | 3.33x | 2037.4 / 2037.0 | 2087.1 / 2084.5 | 2035.0 / 2034.7 | 2059.2 / 2057.2 |
| IonQ | 2.00x | 2036.7 / 2036.0 | 2048.2 / 2046.7 | 2033.9 / 2033.3 | 2039.1 / 2038.0 |
| Quantinuum | 1.96x | 2042.6 / 2041.9 | 2062.2 / 2060.6 | 2038.8 / 2038.2 | 2049.8 / 2048.6 |
| QuEra, Pasqal, Infleqtion | | unchanged | no baseline | no baseline | unchanged |

**Keep in mind.**

- Roadmap targets still apply up to their last point; only the growth after
  it changes. IBM's 1,040 in 2027 is kept and then grows 1.21x a year.
- Historical qubit growth makes QEA decades later for superconducting
  hardware; the historical error trend alone makes it a few years earlier.
  Together, trapped ion reaches factoring QEA first (IonQ 2039).
- The error rate keeps falling at the fitted pace with no floor, so the
  ratio tends to 25 (decision 14's formula).
- QIR's per-QPU list only has machines that report both numbers, and error
  rates are reported in different ways (median, mean, best pair).
- Straight lines in log space: nothing slows or speeds up the trend.
- Neutral atom: re-check when more machines report error rates.
- The hardware comparison page uses each hardware's saved setting; presets
  stay on the last step.

## 14. Follow the FutureTech papers: roadmaps as published, error-rate ratio only (Dec 7, 2026)

**Decision.** At the supervisor's request, the calculator follows how the
FutureTech papers calculate QEA and drops the growth adjustments we had
added. The papers and their formulas are compared in
`docs/qea-paper-alignment.md`.

- **Roadmap projection.** Past its last point, a roadmap keeps the growth of
  its last step, as the published calculator does (Mejia et al. 2025, arXiv
  2508.21031: "beyond the final data points using the same growth rate").
  The log-linear fit, the damped trend and the 80% band of decision 11 are
  gone. Linear roadmaps continue their last step in qubits a year. Saved
  models set to "damped" are continued exponentially.
- **Vendor targets as published.** The credible pace of decision 13 is gone
  (`roadmapPace.js` and its test were deleted), from the calculator, the
  comparison page and share links.
- **Ratio from the error rate only.** The fixed ratio (decision 3) and its
  yearly change are gone from the calculator, the comparison page, the
  presets and share links. The ratio is the surface-code overhead of
  Gundlach et al. 2025 (arXiv 2511.01253, App. C.3, Eq. 2), from Sevilla and
  Riedel 2020:
  ratio(p) = [4 log(sqrt(10) p / pL) / log(pth / p) + 1]^2 = (2d - 1)^2,
  pth = 10^-2, pL = 10^-18, p the two-qubit error rate. This replaces the
  run-dependent model of decision 12 (target failure over the whole run,
  overhead x 2d^2, measured Lambda, largest d of 51, error-rate floor of
  0.01%), which no paper uses. The ratio no longer depends on the problem.
  The error rate stays at the preset's published value unless the user sets
  a yearly change, which has no floor; the formula itself tends to 25 as p
  falls. The calculator has inputs for the error rate and its yearly change
  and shows this year's ratio and code distance.
- **Disclaimer.** A note above the calculator's graphs and the comparison
  graph says they show roadmap data, not predictions, and could be wrong.
- **Kept.** The 2028 cutoff and the 2026 "built today" points (decisions 9
  and 10; Matthew chose to keep the cutoff), the slowdowns (decisions 2, 5,
  7, 8), the computed cost factor and fixed classical machine (decision 6),
  and the sqrt(q) penalty. Papers disagree on these, and none is a growth
  cap; see the comparison doc.

**Ratios** (presets, today's error rates):

| Hardware | Two-qubit error | Physical per logical | d |
|---|---|---|---|
| Quantinuum | 0.08% | 3,268 | 29.1 |
| IonQ | 0.10% | 3,969 | 32.0 |
| IBM 2025 | 0.15% | 5,945 | 39.1 |
| Infleqtion | 0.27% | 12,784 | 57.0 |
| Google | 0.33% | 17,976 | 67.5 |
| Rigetti, IQM, QuEra | 0.50% | 46,763 | 108.6 |
| Pasqal | 0.60% | 86,730 | 147.7 |

These are much larger than the fixed 1,000, because pL = 10^-18 is strict.

**Effect on factoring** (calculator default, Shor 2019 against GNFS, speed /
cost QEA; before = decision 13 defaults: fixed ratio 1,000, fit, credible
pace):

| Hardware | Last step growth | Before | After |
|---|---|---|---|
| IBM 2025 | 6.67x (156 to 1,040 in 2027) | 2048.4 / 2047.1 | 2031.9 / 2031.6 |
| Pasqal | 10.0x (1,000 to 10,000 in 2028) | 2042.6 / 2041.7 | 2032.3 / 2032.1 |
| QuEra | 6.20x (260 in 2026 to 10,000 in 2028) | 2045.5 / 2044.2 | 2033.0 / 2032.7 |
| IonQ | 2.00x (10,000 to 20,000) | 2043.7 / 2042.8 | 2036.7 / 2036.0 |
| IQM | 3.33x (300 to 1,000) | 2044.3 / 2043.4 | 2037.4 / 2037.0 |
| Quantinuum | 1.96x (98 to 192) | 2053.2 / 2051.9 | 2042.6 / 2041.9 |
| Infleqtion | 1.83x (80 to 267) | 2043.5 / 2042.7 | 2047.2 / 2046.4 |
| Rigetti | 1.67x (108 to 300) | 2061.8 / 2059.9 | 2052.6 / 2051.6 |
| Google | 1.00x (105 in 2024 and 2026) | 2119.0 / 2114.2 | never / never |

**All problems** (9 presets x 21 problems with default algorithms, 189
pairs, speed / cost): QEA reached 103 / 72 before, 96 / 64 after; by 2041,
23 / 23 before, 43 / 41 after. First place on speed moves from IonQ 9,
Pasqal 5, others 3 to QuEra 9, IBM 7, Pasqal 1.

**Keep in mind.**

- The last step now sets the pace for decades, which is what decision 1 was
  first made to avoid. That is intended: a bold roadmap shows up as a bold
  result. IBM's 2027 target (6.7x in a year) and Pasqal's 2028 one (10x)
  dominate.
- Google never reaches QEA because its last two points (105 in 2024 and
  2026, the latter added in decision 10) are flat, so its roadmap never
  grows. Removing the 2026 point would give 53 to 105 (1.15x a year).
- Error rates are held at today's values, so the ratio doesn't shrink over
  time. Paper 4 lets error rates fall along a trend whose rate it doesn't
  state.
- QuEra's 0.5% is from 2023; a 99.85% figure (arXiv 2604.25987) would give
  it a ratio of about 6,000.
- Paper 4's Eq. 2 is printed with the power -2 (logical per physical); the
  code uses the inverse. See the comparison doc's open questions.
- Decisions 11, 12 and 13 below describe the removed code and are kept for
  the record.

**Where.** `src/store/qecRatio.js` (the formula), `src/store/roadmapProjection.js`
(last-step projection), `getPhysicalQubits` in `src/store/utils.js`,
`logRatioFunction`, `logicalQubitsFunction`, `feasibilityFunction` and
`quantumEconomicAdvantage` in `src/store/qea.js`, the presets' `qec` in
`src/store/hardwarePresets.js`, the ratio inputs in `src/components/Form.vue`,
`src/components/RoadmapDisclaimer.vue`, `docs/qea-paper-alignment.md`, and
tests in `tests/qecRatio.test.js` and `tests/roadmapProjection.test.js`.

## 13. Vendor targets moved to a credible pace (Dec 2, 2026)

*Removed by decision 14: targets are used as published.*

**Decision.** A vendor target that would need the qubit count to grow faster
than 1.8x a year is moved later, to the year that growth at 1.8x a year would
reach it. Built machines never move, and qubit counts never change, only the
year of a target. The rule is on by default. The calculator (under the
roadmap) and the Hardware Comparison page (above the graph) have "Credible
pace" and "As published" buttons, and the calculator has a box for the pace.
Code: `src/store/roadmapPace.js`, used by `src/store/qea.js` before the fit of
decision 11.

- A target's new year is the latest of its published year and, for every
  point before it, that point's year + log(qubits / its qubits) / log(1.8),
  rounded up to a hundredth of a year. "Points before it" are the built
  machines before it and the targets published before it, after any move. So
  a late target pushes back the targets after it, and targets keep their
  order.
- A point marked demonstrated counts as built. A point without a type counts
  as built up to the current year.
- The setting belongs to the model, like the ratio choice (decision 12):
  switching it or changing the pace doesn't make an edited copy of a preset.
  On the comparison page it applies to every line. Share links keep it (key
  `t`, left out at the default; 0 means as published).
- A roadmap in logical qubits is used as published, because the pace comes
  from physical qubit counts.
- The graphs show the targets at their new years (hollow dots). The Edit
  roadmap window and the roadmap table show the roadmap as published, and the
  calculator lists each moved target under the roadmap.

**Why.** The fit of decision 11 lets the vendors' near-term targets set
long-run growth. IonQ's 10,000 (2027) and 20,000 (2028) after 100 built in
2026 fit at 3.29x a year, so IonQ came first on every problem: 17 of 17 on
speed and 8 of 8 on cost on the comparison page. Pasqal (3.00x) and IQM
(2.68x) were next for the same reason. The rankings measured how bold each
roadmap is more than how far along each vendor is. Taking out IonQ's 2027
and 2028 targets alone moves its factoring QEA from 2030 to 2047, while its
connectivity and slowdown change it by less than half a year each.

**Why 1.8x a year.** It's the top of the long-run growth of vendors' largest
machines, 1.2x to 1.8x a year (decision 11). The fastest multi-year run, IBM's
chips from 2016 to 2023 (5 to 1,121 qubits), was about 2.2x a year. Two
rough checks against past slips:

- QuEra's January 2024 roadmap had 10,000 qubits in 2026 after 256 in 2022.
  The rule moves it to 2028.2. QuEra's current plan has it in 2028.
- Pasqal's 1,000 qubits for 2025, after 100 in 2024, moves to 2027.9. Its
  current plan says early 2027.

**Moved targets** (presets, 1.8x a year):

| Hardware | Target | Moved to | Fitted growth after the roadmap, before / after |
|---|---|---|---|
| IonQ | 10,000 (2027), 20,000 (2028) | 2033.84, 2035.02 | 3.29x / 1.71x |
| Pasqal | 1,000 (2027), 10,000 (2028) | 2028.74, 2032.66 | 3.00x / 1.72x |
| IQM | 300 (2027), 1,000 (2028) | 2028.92, 2030.97 | 2.68x / 1.76x |
| QuEra | 10,000 (2028) | 2032.21 | 1.71x / 1.48x |
| IBM 2025 | 1,040 (2027) | 2029.23 | 1.77x / 1.48x |
| Quantinuum | 192 (2027) | 2027.15 | 1.45x / 1.43x |
| Infleqtion | 267 (2028) | 2028.06 | 1.83x / 1.80x |
| Rigetti | none | | 1.29x |
| Google | none (no dated targets) | | 1.11x |

Every fitted growth rate is now inside the historical 1.1x to 1.8x range.

**Effect on factoring** (calculator, Shor 2019 against GNFS, speed / cost
QEA, fixed ratio):

| Hardware | As published | Credible pace | 80% range (speed), pace |
|---|---|---|---|
| Pasqal | 2032.9 / 2032.5 | 2042.6 / 2041.7 | 2040.9 to 2044.7 |
| Infleqtion | 2043.0 / 2042.2 | 2043.5 / 2042.7 | no band (2 points) |
| IonQ | 2031.9 / 2031.5 | 2043.7 / 2042.8 | 2042.2 to 2045.4 |
| IQM | 2035.6 / 2035.1 | 2044.3 / 2043.4 | 2043.5 to 2045.1 |
| QuEra | 2037.7 / 2036.7 | 2045.5 / 2044.2 | 2037.5 to 2071.8 |
| IBM 2025 | 2040.2 / 2039.3 | 2048.4 / 2047.1 | 2040.6 to 2072.4 |
| Quantinuum | 2052.1 / 2050.8 | 2053.2 / 2051.9 | 2044.9 to 2073.8 |
| Rigetti | 2061.8 / 2059.9 | 2061.8 / 2059.9 | 2056.2 to 2069.7 |
| Google | 2119.0 / 2114.2 | 2119.0 / 2114.2 | 2073.7 to 2884.1 |

On the comparison page (recommended algorithm, Brenner et al. 2025) the
factoring speed QEA goes from IonQ 2030.3, Pasqal 2031.1, IQM 2033.6, QuEra
2034.1, IBM 2036.7 to Pasqal 2039.0, IonQ 2040.1, Infleqtion 2040.2, QuEra
2040.5, IQM 2040.8, IBM 2043.3. The top five are now within 2 years of each
other instead of 6.

**Effect on all problems** (comparison page, 9 presets x 21 problems, fixed
ratio):

- First place, speed: IonQ on all 17 problems with a QEA before. With the
  pace: IonQ 9, Pasqal 5, QuEra, Infleqtion and IQM 1 each. IonQ's 9 all have
  QEA years after 2100, which only the three machines without a connectivity
  penalty (IonQ, QuEra, Quantinuum) reach, and where the year depends on the
  long-run trend.
- First place, cost: IonQ on all 8 before. With the pace: Pasqal 5.5, IonQ 1,
  Infleqtion 1, QuEra 0.5 (ties shared).
- Of the 8 problems with a QEA before 2060, IonQ came first on speed on all
  8. With the pace it comes first on none, and Pasqal on 5.
- No hardware gains or loses a QEA (103 / 72 speed / cost pairs, as before).
  QEA by 2041 goes from 39 / 36 pairs to 28 / 28. The median QEA year moves
  7.0 / 5.7 years later. The order of the rest is mostly kept (Kendall tau
  0.87 / 0.76 against before).

**Sensitivity.** Factoring speed QEA on the comparison page:

| Pace | First five |
|---|---|
| As published | IonQ 2030.3, Pasqal 2031.1, IQM 2033.6, QuEra 2034.1, IBM 2036.7 |
| 1.5x | Pasqal 2044.3, QuEra 2045.5, Infleqtion 2046.5, IonQ 2046.7, IQM 2047.6 |
| **1.8x** | Pasqal 2039.0, IonQ 2040.1, Infleqtion 2040.2, QuEra 2040.5, IQM 2040.8 |
| 2.2x | Pasqal 2036.1, IonQ 2036.9, IQM 2037.7, QuEra 2037.9, Infleqtion 2039.7 |
| 3x | Pasqal 2033.7, IonQ 2034.2, IQM 2035.2, QuEra 2035.8, IBM 2038.5 |

Pasqal is first at every pace, and the first five stay within 2 to 5 years
of each other. The order inside that group changes with the pace, so it
shouldn't be read as a ranking. QEA by 2041 (speed / cost pairs of 189): 6 / 5
at 1.5x, 28 / 28 at 1.8x, 31 / 31 at 2.2x, 37 / 34 at 3x. With the error-rate
ratio (decision 12), IonQ stays first on all 7 problems that have a speed QEA
there, and its factoring QEA moves from 2029.7 to 2038.8 (Infleqtion is next
at 2041.4).

**Checks.** With the pace off, all 378 comparison results match the earlier
results exactly. 11 unit tests in `tests/roadmapPace.test.js`, including 500
random roadmaps where no target ends up growing faster than the pace from
any earlier point. Share links and comparison links keep the setting, and
switching it doesn't edit the hardware.

**Keep in mind.**

- Pasqal now comes first mostly because its built machine is the largest of
  the fast growers (200 qubits in 2026 against IonQ's 100). That 200-qubit
  system is marked built for 2026; if it slips, Pasqal drops back.
- The 80% bands of IonQ, Pasqal and IQM are narrow (about 3 years) because
  the moved targets sit on a 1.8x line by construction, so the points fit a
  line well. They understate the uncertainty for those vendors.
- The pace caps targets, not the trend after the roadmap. The fitted growth
  stays at or below the pace unless the built machines themselves grew faster.
- Google has no targets, so it stays at 1.1x a year and is unaffected.
- Old share links and saved setups without the setting open with the pace on.
- The rule treats every vendor the same. A vendor that has kept to its
  roadmap (IBM, Quantinuum) is moved by the same rule as one that hasn't.
- Making "As published" the default is a small change: the default setting
  in `roadmapPace.js`, `models.js`, `comparison.js` and the share-link code
  (`urlState.js`).

## 12. Optional ratio worked out from each hardware's error rate (Dec 2, 2026)

*Replaced by decision 14: the ratio always comes from the error rate, with the papers' formula.*

**Update (Dec 2, 2026).** The choice was taken out of the calculator, which
always uses the fixed ratio again. It stays on the Hardware Comparison page.
Calculator share links no longer carry it (older links with it open with the
fixed ratio), and the error rates can't be edited in the app for now; the
comparison uses the presets' values below. The code (`src/store/qecRatio.js`)
is unchanged.

**Decision.** The calculator (next to the physical-logical qubit ratio) and
the Hardware Comparison page (above the graph) get a choice between "Fixed
ratio" and "From error rate". Fixed stays the default (1,000 for every preset,
decision 3) until the supervisor and the team have reviewed this. "From error
rate" works out the code distance d and the ratio for each hardware, year and
problem size:

- d is the smallest odd d of at least 3 where N x S x r x pL(d) is at most 1%:
  the chance that any logical qubit fails during the whole run. N is the
  logical qubits needed, S the logical steps (quantum runtime times the
  connectivity penalty) and r the error-correction rounds per step: d for
  superconducting hardware (lattice-surgery gates) and 1 for trapped ions and
  neutral atoms (transversal gates, as their slowdowns assume, decisions 5
  and 8).
- pL(d) = A / Lambda^((d+1)/2) is the logical error per qubit per round.
  Lambda = 1% / p and A = 0.1 for a two-qubit gate error p (the usual rule of
  thumb, pL = 0.1 (p / 1%)^((d+1)/2)). Google and QuEra have measured Lambda,
  so their measured Lambda and logical error are used instead.
- ratio = overhead x 2d^2 for a surface code (d^2 data qubits and about as
  many measurement qubits), with an overhead of 2 for magic-state factories
  and routing. It never goes below 25. A qLDPC code (overhead x d^2/6, from
  IBM's gross code: 288 physical for 12 logical at d = 12) is an option, but
  no preset uses it.
- A run that needs d above 51, or hardware at or above threshold (Lambda of
  1 or less), can't run at all.
- Error rates stay at today's values unless the user sets a yearly change. A
  decline stops at 0.01% (the best two-qubit gate shown so far, 99.99%).
- The ratio depends on the problem's size, so the calculator searches for the
  largest size where qubits needed x ratio still fits in the machine. The
  computed cost factor (decision 6) uses the machine's logical qubits at the
  ratio of that largest problem.

The choice belongs to the model, not the hardware, so switching it doesn't
make an edited copy of a preset, and on the comparison page it applies to
every line. Share links keep it. The error rates belong to the hardware:
editing one makes an edited copy, as any other hardware setting does.

**Error rates** (approximate; vendors report them differently and they
drift with calibration):

| Hardware | Used | Lambda | Source |
|---|---|---|---|
| IBM | 0.15% | 6.67 | Heron r3 median two-qubit error 1.52e-3, IBM dashboard (Jul 2025) |
| Google | measured | 2.14 | Willow, Lambda 2.14 and 0.143% per round at d = 7 (Nature 2024, arXiv 2408.13687). CZ 0.33% |
| Rigetti | 0.5% | 2.00 | Cepheus-1-108Q median 99.5% (Q3 2026 results, Nov 2026) |
| IQM | 0.5% | 2.00 | Emerald 54-qubit median CZ 99.5% (AWS Braket launch, Jul 2025) |
| IonQ | 0.1% | 10.0 | 99.9% on its barium development system (Sep 2024). Tempo's median isn't published; 99.99% (Oct 2025) is a lab prototype |
| Quantinuum | 0.08% | 12.5 | Helios 99.92% (launch, Nov 2025) |
| QuEra | measured | 2.14 | Harvard/QuEra surface code, Lambda 2.14 from d = 3 to 5 and 0.62% per round at d = 5, four rounds (arXiv 2506.20661). CZ about 0.5% then |
| Pasqal | 0.6% | 1.67 | "Peak" 99.4%, paper under review (Analyst Day, Jul 2026) |
| Infleqtion | 0.27% | 3.70 | 99.73% (NQCC 100-qubit system announcement, Mar 2026). Its 2024 paper had 99.35% |

IonQ's and Pasqal's are the weakest: one is from a development system, the
other a peak rather than a median.

**Why these choices.**

- *Measured Lambda where there is one:* it includes every error source
  (measurement, leakage, atom loss); a gate error doesn't. Google's 0.33% CZ
  error would predict Lambda 3.0 and QuEra's 0.5% would predict 2.0. Both
  measured 2.14.
- *Slowdown not scaled with d:* the presets' slowdowns already price one
  logical step (decisions 2, 5 and 8). Scaling Google's by the d it needs
  adds 0.37 orders of magnitude and moves its factoring QEA from 2120.0 to
  2120.6, which is small next to the effect on qubits. Scaling it would also
  count the gate overhead twice for superconducting hardware.
- *Check against a published estimate:* at 0.1% gate error, an RSA-2048-sized
  run (1,400 logical qubits, about 4 x 10^11 rounds) gets d = 31 and 3,844
  physical per logical. Gidney and Ekera (2019) used d = 27 and about 3,200;
  Gidney (2025) gets about 700 with newer techniques (yoked surface codes,
  magic-state cultivation). So this is a plain-surface-code estimate, on the
  pessimistic side.

**Effect.** Integer Factorization speed QEA on the Hardware Comparison page
(recommended algorithm; error rates at today's values, or falling 10% a
year), and with the calculator's default Shor's algorithm (d and ratio at its
QEA year):

| Hardware | Fixed | From error rate | Falling 10%/yr | Shor, fixed | Shor, from error rate |
|---|---|---|---|---|---|
| IonQ | 2030.3 | 2029.7 | 2029.4 | 2031.9 | 2032.7 (d 25, 2,500) |
| Pasqal | 2031.1 | never | 2032.1 | 2032.9 | never |
| IQM | 2033.6 | never | 2034.4 | 2035.6 | never |
| QuEra | 2034.1 | 2036.6 | 2033.9 | 2037.7 | never |
| IBM 2025 | 2036.7 | 2037.3 | 2035.4 | 2040.2 | 2043.3 (d 39, 6,084) |
| Infleqtion | 2039.7 | 2041.0 | 2038.5 | 2043.0 | 2046.8 (d 51, 10,404) |
| Quantinuum | 2047.0 | 2043.9 | 2040.8 | 2052.1 | 2054.1 (d 23, 2,116) |
| Rigetti | 2054.1 | never | 2051.3 | 2061.8 | never |
| Google | 2100.1 | 2120.0 | 2084.6 | 2119.0 | never |

Over the 9 presets and 21 problems (189 pairs):

| Variant | Speed / cost QEA reached | By 2041 | Order of the hardware that still reach QEA (Kendall tau vs fixed, speed) |
|---|---|---|---|
| Fixed (default) | 103 / 72 | 39 / 36 | 1 |
| From error rate | 27 / 58 | 16 / 17 | 1.00 |
| Error rates falling 10%/yr | 75 / 72 | 34 / 32 | 0.97 |
| Largest d 101 instead of 51 | 56 / 67 | 24 / 25 | 0.94 |
| Failure target 10% | 30 / 60 | 18 / 18 | 0.99 |
| Overhead 1.5 / 3 | 27 / 58 (both) | 16 / 17, 14 / 14 | 1.00 |
| Gate errors 1.5x worse | 24 / 48 | 13 / 13 | 1.00 |
| Gate error for everyone (no measured Lambda) | 26 / 58 | 15 / 16 | 1.00 |
| IBM on a qLDPC code | 27 / 58 | 16 / 17 | 0.89 (IBM factoring 2037.3 to 2032.9) |
| Control: fixed ratio, 1-year compute cap | 77 / 70 | 29 / 26 | 1.00 |

**Assessment.** The ratio does what it was built for: it now depends on the
error rate and on how big and long the run is. At the QEA years it ranges
from about 300 physical per logical (Quantinuum, factoring on the comparison
page, d = 9) to about 10,000 (QuEra on quantum chemistry, d = 49; Infleqtion on
Shor's algorithm at the d = 51 limit). Its effect on the rankings is narrow:

- It mostly decides who can run at all. At d = 51, each hardware can protect
  a run of about 10^5 logical qubit-steps at 0.5% to 0.6% error (Rigetti,
  IQM, Pasqal), 10^6 to 10^8 with Google's and QuEra's measured Lambda, 10^14
  for Infleqtion and 10^19 to 10^28 at 0.15% or better (IBM, IonQ,
  Quantinuum). Hardware near threshold drops out
  wherever the QEA run is long. That matches the theory (fault tolerance
  needs errors well below threshold), but with error rates frozen it says
  "never" for vendors whose error rates will most likely improve.
- It doesn't reorder the hardware that still reach QEA (tau 1.00 at today's
  error rates, 0.97 with falling ones). The ratio varies by about 1.5 orders
  of magnitude, while roadmaps differ by many orders by 2040:
  IonQ is first on every problem in both versions because of its 10,000-qubit
  2027 target, and Google is last because its roadmap grows 1.1x a year.
- With error rates falling 10% a year, the results are close to the fixed
  ratio's, a few years earlier or later.
- It removes QEA results that needed absurdly long runs (10^15 to 10^57
  logical steps for Traveling Salesman, Clique and similar). A 1-year compute
  cap on the fixed ratio removes 26 speed pairs; this removes 76, so most of
  the effect is from error rates, not run length.
- It favours vendors without a measured Lambda. No one has measured Lambda
  above about 2.2, yet gate errors give IBM 6.7, IonQ 10 and Quantinuum 12.5,
  so Google and QuEra, the two with below-threshold surface codes, come out
  worse than vendors that haven't shown one. Making gate errors 1.5x worse
  moves results by about a year, but this is the weakest part of the method.

So it's useful as a feasibility check and a sensitivity option, but it isn't
a better ranking. The roadmap growth (decision 11) still sets the order, and
it's the bigger lever if the rankings are to mean more. Fixed stays the
default.

**Keep in mind.**

- The step counts come from the sheet's runtime formulas, which drop
  constant factors. On the comparison page, factoring uses Brenner et al.'s
  (log n)^2 (see docs/hardware-comparison.md, Known limitations), so its runs
  look tiny and need small codes. With the calculator's Shor's algorithm,
  only IBM, IonQ, Quantinuum and Infleqtion reach QEA.
- A machine runs at the d of the largest problem it can run, and the
  computed cost factor uses that ratio, not the ratio of the problem being
  priced.
- Hardware imported from a roadmap file, or saved before this change and not
  based on a preset, uses the defaults (0.5%, surface code, d rounds per
  step) until the user sets its error rate. Edited presets take their
  preset's error rates.
- Hardware in logical qubits ignores the choice, as it ignores the fixed
  ratio.
- Speed: the comparison page takes 5% to 10% longer over all 21 problems
  (about 20% with a yearly error-rate change). The calculator's QEA search is
  no slower (0.1 to 0.35 s per hardware either way).

**Where.** `src/store/qecRatio.js` (the formulas and defaults);
`errorRateFeasibility` and the error-rate branch of `costFactorFunction` in
`src/store/qea.js`; `largestSizeWhere` in `src/store/utils.js`; the error
rates (`QEC`) in `src/store/hardwarePresets.js`; `qecMode` in
`src/store/models.js` and `src/store/comparison.js`; `qec` in
`HARDWARE_MODEL_FIELDS` and the `r` key of share links in
`src/store/urlState.js`; the controls in `src/components/Form.vue` and
`src/components/HardwareComparisonPage.vue`; tests in
`tests/qecRatio.test.js`.

## 11. Roadmaps projected from a fit to all their points; growth caps removed (Dec 1, 2026)

*Replaced by decision 14: roadmaps continue their last step, as in the published calculator.*

**Decision.** Past its last point, each roadmap follows a straight line fitted
by least squares to log10(qubits) against year over all of its points
(log-linear regression), starting from the last point. The fitted slope is the
roadmap's own yearly growth. The 3.4x cap on preset steps (decision 10) and
the shared 1.6x after the last point (decision 1) are removed, and the
presets use the vendors' targets as published. Users can pick a damped trend
(Holt's method on log10(qubits), alpha 0.8, beta 0.2, phi 0.98) or a linear
fit instead. Roadmaps with three or more points get an 80% prediction band,
drawn on the QEA and roadmap graphs, with the QEA years at its top and
bottom. Code: `src/store/roadmapProjection.js`, used by
`getPhysicalQubits` in `src/store/utils.js`.

**Before.** Every exponential roadmap grew 1.6x a year after its last point,
and preset steps faster than 3.4x a year were lowered. Every projection ran
parallel, so the roadmaps differed only in where they ended.

**Why a fit to all points.** It is the supervisor's suggestion, and a single
step no longer sets the pace (the problem decision 1 fixed). The line starts
from the last point, so there is no jump where the roadmap ends. A backtest
on vendor history (below) found starting from the last point as accurate as
using the fitted line itself.

**Fitted growth** (vendor numbers, no cap):

| Hardware | Points | Growth a year | Residual (orders) |
|---|---|---|---|
| IonQ | 6 | 3.29x | 0.68 |
| Pasqal | 4 | 3.00x | 0.43 |
| IQM | 4 | 2.68x | 0.24 |
| Infleqtion | 2 | 1.83x | none (2 points) |
| IBM 2025 | 4 | 1.77x | 0.32 |
| QuEra | 4 | 1.71x | 0.66 |
| Quantinuum | 4 | 1.45x | 0.09 |
| Rigetti | 5 | 1.29x | 0.09 |
| Google | 3 | 1.11x | 0.07 |

**Backtest.** Largest machine built by each of 8 vendors per year (IBM,
Google, Rigetti, IonQ, Quantinuum, Atom Computing, USTC, IQM; reconstructed
from announcements, approximate), 85 predictions of later years from earlier
ones. Errors in orders of magnitude, median / mean / worst:

| Rule | 2 points known | 3 points | 4 or more |
|---|---|---|---|
| Last two points | 0.52 / 0.95 / 3.67 | 0.17 / 0.28 / 1.93 | 0.24 / 0.42 / 1.72 |
| Shared 1.6x (before) | 0.20 / 0.31 / 1.47 | 0.14 / 0.30 / 1.26 | 0.20 / 0.25 / 0.62 |
| **Log-linear fit, from last point** | 0.52 / 0.95 / 3.67 | 0.24 / 0.35 / 1.54 | 0.23 / 0.27 / 0.91 |
| Log-linear fit, fitted line | 0.52 / 0.95 / 3.67 | 0.23 / 0.39 / 1.64 | 0.20 / 0.26 / 0.75 |
| Damped trend (fixed, phi 0.98) | 0.52 / 0.85 / 3.07 | 0.40 / 0.54 / 1.67 | 0.25 / 0.33 / 1.04 |
| Damped trend (fixed, phi 0.90) | 0.43 / 0.53 / 1.28 | 0.28 / 0.28 / 0.76 | 0.21 / 0.23 / 0.65 |

With four or more points the fit is about as accurate as the shared rate.
With two points it is the last step again. The 80% band covered 78% of the
later values (43 of 55 with three or more points known), so it is about
right.

**Damped trend settings.** Fitting alpha, beta and phi to each roadmap (least
squares on one-step errors, phi from 0.8 to 0.98) gave either alpha = beta = 1
(copy the last step: IonQ 12.9x a year) or alpha = beta = 0.05 (flat: IBM at
174 qubits forever), so the settings are fixed. phi 0.90 was best in the
backtest, which only reaches 8 years ahead; it stops IBM at about 7,000
qubits by 2045. 0.98 keeps growth for decades (it halves after 34 years).

**Effect.** Factoring speed / cost QEA, before (decision 10) and after:

| Hardware | Before | After | 80% range (speed) | Damped trend |
|---|---|---|---|---|
| IonQ | 2043.9 / 2042.9 | 2031.9 / 2031.5 | 2029.2 to 2037.4 | 2032.7 / 2032.2 |
| Pasqal | 2042.6 / 2041.6 | 2032.9 / 2032.5 | 2030.0 to 2042.5 | 2034.9 / 2034.2 |
| IQM | 2045.0 / 2043.9 | 2035.6 / 2035.1 | 2032.9 to 2041.1 | 2038.8 / 2038.0 |
| QuEra | 2041.6 / 2040.6 | 2037.7 / 2036.7 | 2029.6 to after 3000 | 2037.8 / 2036.7 |
| IBM 2025 | 2044.4 / 2043.3 | 2040.2 / 2039.3 | 2032.3 to after 3000 | 2061.7 / 2058.4 |
| Infleqtion | 2047.2 / 2046.2 | 2043.0 / 2042.2 | no band (2 points) | 2046.7 / 2045.6 |
| Quantinuum | 2046.7 / 2045.7 | 2052.1 / 2050.8 | 2043.7 to 2074.3 | 2053.0 / 2051.3 |
| Rigetti | 2046.6 / 2045.5 | 2061.8 / 2059.9 | 2056.2 to 2069.7 | 2076.3 / 2071.7 |
| Google | 2046.8 / 2045.7 | 2119.0 / 2114.2 | 2073.7 to 2884.1 | after 3000 |

The spread of factoring QEA years grows from 5.6 years to 87. Over the 9
presets and 21 problems, speed / cost QEA by 2041 goes from 120 / 84 pairs to
118 / 84 (73 / 72 with the damped trend), out of 189. An "after 3000" end
means the bottom of the band gives too few logical qubits to ever win.

**Keep in mind.**

- The vendors' near-term targets now set long-run growth. IonQ (10,000 in
  2027, 100x in a year), Pasqal and IQM grow 2.7x to 3.3x a year and pass
  10^12 qubits by about 2045. Historically, vendors' largest machines grew
  1.2x to 1.8x a year. Decision 13 moves such targets to a credible pace.
- Google has no dated targets, so it fits at 1.1x a year from 53 (2019) and
  105 (2024, 2026).
- A roadmap with two points has no band and grows at its one step, like the
  old last-two-points rule (Infleqtion). A roadmap with one point stays flat.
- The bottom of the band never goes below the largest machine on the roadmap
  up to the current year (IonQ's would otherwise reach 73 qubits in 2040
  against 100 built).
- The fitted growth is never below zero: a roadmap doesn't shrink after its
  last point.
- Bands are wide for roadmaps whose targets jump (IBM, IonQ, QuEra, Pasqal)
  because the points don't follow one line.
- The hardware comparison page uses the central line only.

## 10. Roadmaps start from what is built today; growth capped at 3.4x a year (Nov 19, 2026)

*The 3.4x cap was removed by decision 11. The 2026 points stay.*

**Decision.** Every preset roadmap has a 2026 point with the largest machine
the vendor has running now, and no step may grow faster than 3.4x a year. A
target above that is lowered to it, counting from the point before
(`capGrowth` and `MAX_GROWTH_PER_YEAR` in `src/store/hardwarePresets.js`). The
vendors' own numbers stay in the data, so the cap is visible in one place.

**Why the 2026 point.** Without it the calculator drew a line from the last
built machine to the next target and treated the middle as built. QuEra went
from 256 (2022) to 10,000 (2028), so the model gave it about 2,900 qubits in
2026 against the 260 it has, and put it first. The same gap gave IBM 403
instead of 156, Pasqal 464 instead of 200, IonQ 256 instead of 100 and IQM 150
instead of 54.

**Why 3.4x.** It is about the fastest any vendor has grown its largest machine
(the list used in decision 1's backtest): IBM went from 127 to 433 qubits in
2022, and Atom Computing from 100 to 1,180 between 2021 and 2023, 3.4x a year.
No vendor with 100 or more qubits has grown faster. IonQ's 10,000 for 2027
would have been 100x in a year.

**Built today** (largest machine running in 2026): IBM 156 (Heron), Google 105
(Willow), Rigetti 108, IQM 54 (Euro-Q-Exa, Feb 2026), IonQ 100 (Tempo;
Superion 256 ships in 2027), Quantinuum 98 (Helios), QuEra 260 (Gemini at
AIST), Pasqal 200 (Saudi Arabia, H1 2026), Infleqtion 80.

**Capped targets:**

| Hardware | Vendor target | Capped |
|---|---|---|
| IBM 2025 | 1,040 (2027) | 530 |
| IQM | 300 (2027), 1,000 (2028) | 184, 626 |
| IonQ | 10,000 (2027), 20,000 (2028) | 340, 1,156 |
| QuEra | 10,000 (2028) | 3,006 |
| Pasqal | 1,000 (2027), 10,000 (2028) | 680, 2,312 |

Rigetti, Quantinuum, Infleqtion and Google are under the cap.

**Effect.** Factoring speed / cost QEA, before (decision 9) and after:

| Hardware | Before | After |
|---|---|---|
| QuEra | 2039.1 / 2038.0 | 2041.6 / 2040.6 |
| Pasqal | 2039.5 / 2038.5 | 2042.6 / 2041.6 |
| IonQ | 2037.9 / 2036.9 | 2043.9 / 2042.9 |
| IBM 2025 | 2042.9 / 2041.9 | 2044.4 / 2043.3 |
| IQM | 2044.0 / 2042.9 | 2045.0 / 2043.9 |
| Rigetti | 2046.6 / 2045.5 | 2046.6 / 2045.5 |
| Quantinuum | 2046.7 / 2045.8 | 2046.7 / 2045.8 |
| Google | 2044.8 / 2043.7 | 2046.8 / 2045.7 |
| Infleqtion | 2047.2 / 2046.2 | 2047.2 / 2046.2 |

Speed QEA by 2041 goes from 35 pairs to 31 and cost QEA from 35 to 32.
Neutral atoms lead, which fits: they run the largest arrays (QuEra has run
3,000 atoms in the lab), and the lead is about a year.

**Keep in mind.**

- The built-today counts come from announcements and were checked in Nov 2026.
  IQM expected a 150-qubit system by the end of 2026. When the roadmaps are
  next updated, move `BUILT_UP_TO` and the today points to that year.
- The graphs show the capped numbers, not the vendors' own. The comments in
  `hardwarePresets.js` and the table above list both.
- Google moves about two years later because it has shown nothing larger
  than Willow since 2024.
- The cap applies only to the presets. Hardware the user makes or imports
  keeps every point it is given.
- The starting model in `src/store/models.js` holds the capped IBM roadmap and
  must match the preset.

## 9. Roadmaps: built machines plus targets up to 2028 (Nov 19, 2026)

**Decision.** Every preset roadmap holds the machines the vendor has built plus
its published targets up to 2028. Later targets are left out, and past the
last point every roadmap grows 1.6x a year (decision 1). The same rule applies
to every vendor. Hardware the user makes or imports keeps every point it is
given.

**Why.** Vendors have mostly met their one- and two-year targets and mostly
missed longer ones. IBM shipped its 127, 433 and 1,121-qubit chips in the years
its 2020 roadmap gave (2021 to 2023), but its 2022 promise of a 4,000-qubit
chip in 2025 became a 120-qubit chip. Rigetti promised 128 qubits within a year
in 2018 and delivered 108 in April 2026. Keeping every target ranked vendors by
how bold their roadmap was: IQM led only because of its 1,000,000 qubits in
2033, and IonQ's 2,000,000 in 2030 would have put it first by four years. Using
built machines only would throw away near-term plans that usually happen.

**Changes** (`src/store/hardwarePresets.js`, sources in its comments; decision
10 later added a 2026 point and capped the fastest steps):

| Hardware | Now | Left out |
|---|---|---|
| IBM 2025 | 156 (2024, 2025), 1,040 (2027) | 10,000 (2029), 100,000 (2033) |
| IQM | 20 (2024) to 1,000 (2028) | 10,000 (2030), 1,000,000 (2033) |
| Quantinuum | 56, 98, 192 (2027) | 1,000 (2029) |
| IonQ | 25, 36, 100 (2025), 256, 10,000, 20,000 (2028) | 200,000 (2029), 2,000,000 (2030) |
| Rigetti | adds 108 (2026) and 300 (2028) | about 1,000 (2029) |
| QuEra | 256 (2022), 10,000 (2028) | |
| Pasqal | 100 (2024), 1,000 (2027), 10,000 (2028) | |
| Infleqtion | 80 (2026), 267 (2028) | 2,667 (2030) |
| Google | unchanged (53, 105) | no dated targets |

Other corrections found while checking: IonQ's points were algorithmic qubits
(#AQ) entered as physical qubits; IBM skipped the 360 qubits planned for 2026
and now plans two linked 520-qubit chips in 2027; QuEra's 3,000 (2025) and
10,000 (2026) were not built and its June 2026 roadmap moves 10,000 to 2028;
Pasqal's 1,000 for 2025 moved to early 2027. The starting model in
`src/store/models.js` follows the IBM preset.

**Effect.** With decision 7, factoring speed / cost QEA:

| Hardware | Before | After |
|---|---|---|
| IBM 2025 | 2039.1 / 2038.0 | 2042.9 / 2041.9 |
| Google | 2044.6 / 2043.5 | 2044.8 / 2043.7 |
| Rigetti | 2045.1 / 2043.9 | 2046.6 / 2045.5 |
| IQM | 2034.2 / 2033.1 | 2044.0 / 2042.9 |
| IonQ | 2044.0 / 2043.0 | 2037.9 / 2036.9 |
| Quantinuum | 2045.0 / 2044.0 | 2046.7 / 2045.8 |
| QuEra | 2036.9 / 2035.9 | 2039.1 / 2038.0 |
| Pasqal | 2039.3 / 2038.3 | 2039.5 / 2038.5 |
| Infleqtion | 2044.1 / 2043.1 | 2047.2 / 2046.2 |

Over the 9 presets and 21 problems, speed QEA by 2041 goes from 44 pairs to 35
and cost QEA from 41 to 35.

**Keep in mind.**

- The cutoff is a fixed year in the data, not a rule in the code. When the
  roadmaps are next updated, move it to two years past that date.
- IonQ led because of its 10,000 qubits in 2027, a 40x step in one year.
  Decision 10 caps such steps at 3.4x a year and adds what each vendor has
  built today.
- The backtest in decision 1 favours 1.45x over 1.6x. With the 2028 cutoff and
  1.45x, every date moves 3 to 6 years later (IonQ 2040.5, IBM 2048.1). 1.6x
  was kept to match the paper.

## 8. Trapped-ion slowdown based on an error-correction round (Nov 19, 2026)

**Decision.** IonQ and Quantinuum keep 10^8.48, now explained as one
error-correction round of 60 ms per logical gate (3 x 10^8 cycles of a 5 GHz
CPU) with no extra gate overhead, the same method as neutral atoms (decision
5).

**Before.** The same value from a 0.6 ms physical gate x 100 physical gates per
logical gate.

**Why.** Trapped-ion rounds take from a few ms (arXiv 2611.21906: "a few to
tens of milliseconds") to about 200 ms (Quantinuum H1, arXiv 2107.07505: under
200 ms per cycle; about 200 ms has been reported for Helios, though
Quantinuum's paper gives no time). That is 10^7.2 to 10^9. 60 ms is inside the
range; using 200 ms (10^9) would move IonQ and Quantinuum about 0.1 years.

**Where.** `defaultAdvancedSlowdown.trappedIon` in
`src/store/hardwarePresets.js` (`gateTime: 60000000`, `speed: 300000000`,
`gateOverhead: 1`).

## 7. Hardware slowdown no longer shrinks each year (Nov 19, 2026)

**Decision.** Every preset and the starting model use a quantum improvement
rate of 0%, so the slowdown stays the same every year. It is still an input
("% change per year" next to the speed advantage slider).

**Before.** -10% a year, which cut the slowdown about 5x over 15 years and fed
into the computed cost factor (decision 6).

**Why.** The calculator paper (arXiv 2508.21031) chose 10% as an "illustrative
starting point"; the framework paper (arXiv 2310.15505) keeps the slowdown
constant. A logical step is paced by error-correction cycles, and these have
not been getting faster: Google's took 921 ns in 2023 and 1,100 ns in 2024, of
which measurement and reset are about 70%. Physical gates did get
faster (IBM's from about 555 ns to about 68 ns), but they are not the limit.

**Effect.** On its own, most results move about 0.1 years later; problems with
a small speedup move up to 5 years (Time Dependent Hartree-Fock, cost). The
computed cost factor now falls only as logical qubits are added.

**Keep in mind.** Hardware saved in the browser before this change keeps -10%.

## 6. Cost factor computed from the hardware; classical machine fixed (Nov 19, 2026)

**Decision.** The cost factor is computed for each hardware and year unless the
user sets one with the slider. In log10:

    cf(t) = hws(t) + p - log10 L(t)

`hws(t)` is the hardware slowdown that year, `p` the processors setting and
`L(t)` the logical qubits available that year (at least 1). One logical step
costs the whole machine's price for that step, and its logical qubits share it.
The machine's price is `p`: it costs as much as 10^p classical cores. A value
the user sets works as before, changing by the cost improvement rate each year.

The comparably priced classical machine (10^p processors) is now the same size
every year. The cost improvement rate used to shrink it too, by 10% a year, in
both the speed and cost comparisons.

**Before.** 10^8 for every preset, falling 10% a year. It had no source. It
started as 1,000 in June 2024, became 10^8 in July 2024 when the input moved to
powers of ten, and was kept when the cost comparison moved from machine steps
to logical-qubit steps in Nov 2024.

**Why.** IBM's list price was $1.60 a second in April 2022 for a 27-qubit
machine and is still $1.60 a second ($96 a minute) in 2026 for 156 qubits.
- The machine's price hasn't moved, so the classical machine priced like it
  shouldn't shrink. $1.60 a second buys about 130,000 cloud vCPUs at $0.0446
  per vCPU-hour (AWS c7i), which matches the default of 10^5.
- The price per qubit fell about 30% a year as machines grew, which the
  formula follows through `L(t)`. A fixed 10% a year did not.

**Where.** `costFactorFunction` and `slowdownFunction` in `src/store/qea.js`.
`costFactor: null` in the presets and the starting model means computed. The
cost slider in `Form.vue` shows this year's computed value without saving it.
Moving the slider or typing a value saves it (an edit to the hardware).
Changing the yearly change also saves it, starting from this year's computed
value. Reset goes back to the computed value and the preset's yearly change.

**Values.** Computed cost factor in 2026 / 2033 / 2041: IBM 11.0 / 8.7 / 6.7,
IonQ 13.5 / 12.1 / 10.1, QuEra 11.4 / 9.7 / 7.7. After decisions 7 and 9: IBM
11.0 / 9.8 / 8.1, IonQ 13.5 / 11.2 / 9.5, QuEra 11.9 / 10.4 / 8.7.

**Effect.** With decisions 3 to 5, factoring speed / cost QEA:

| Hardware | Before | After |
|---|---|---|
| IBM 2025 | 2032.6 / 2032.1 | 2039.1 / 2038.0 |
| Google | 2041.1 / 2040.3 | 2044.6 / 2043.5 |
| Rigetti | 2041.4 / 2040.7 | 2045.1 / 2043.9 |
| IQM | 2031.0 / 2030.7 | 2034.2 / 2033.1 |
| IonQ | 2032.9 / 2031.7 | 2044.0 / 2042.9 |
| Quantinuum | 2033.5 / 2032.4 | 2045.0 / 2044.0 |
| QuEra | 2029.5 / 2028.9 | 2036.9 / 2035.9 |
| Pasqal | 2034.3 / 2033.6 | 2039.3 / 2038.3 |
| Infleqtion | 2031.0 / 2030.2 | 2044.1 / 2043.1 |

Over the 9 presets and 21 problems with recommended algorithms, speed QEA by
2041 goes from 58 pairs to 44 and cost QEA from 52 to 41. Speed QEA before 3000
goes from 117 to 105: with the classical machine no longer shrinking, problems
with a small speedup (Nearest Neighbor Search on superconducting, Sorting on
IonQ) no longer reach it.

**Keep in mind.**

- Speed and cost QEA now land close together for most problems. When quantum
  work is runtime x qubits, a problem that fills the machine costs the
  machine's price for its runtime, just like the classical machine. They differ
  where the work formulas differ (Time Dependent Hartree-Fock: cost much later).
- A machine with fewer logical qubits than 1 counts as 1, so until the roadmap
  passes 1,000 physical qubits (IBM: about 2028) the cost factor falls only
  with the slowdown.
- The price evidence is IBM's list price from 2022 to 2026. Every vendor uses
  the same 10^5 for now; the others price per shot or per gate.
- Hardware saved before this change keeps its typed cost factor (8) until
  Reset is pressed.
- **The machine's price is flat as it grows** (checked Nov 19, kept for now).
  IBM charged the same for 27 and 156 qubits, but a million-qubit machine will
  likely cost more. The one large-machine figure is PsiQuantum's AUD 940
  million (about US$620 million) Brisbane deal, about $4 a second over five
  years, a few times today's $1.60. A price growing with physical qubits^0.2
  (about 6x at a million qubits) would match it. That leaves most QEA years
  unchanged and moves problems with a small speedup up to 4.5 years.

## 5. Neutral-atom hardware slowdown: 10^7.4 (Nov 19, 2026)

**Decision.** QuEra, Pasqal and Infleqtion use 10^7.4 instead of 10^5.1.

**Why.** An error-corrected computer is paced by its correction rounds, not a
single laser pulse. Harvard and QuEra's 2025 experiment (arXiv 2506.20661)
measured 4.45 ms per round and 0.655 ms per transversal CNOT. A logical gate is
about one round plus one CNOT, 5 ms, which is 2.5 x 10^7 cycles of a 5 GHz CPU.
Transversal gates need about one round each, so there is no extra gate
overhead. The authors estimate their logical steps are 10 to 20 times slower
than a superconducting chip's, which gives 10^7.0 to 10^7.3 next to 10^6, so
the two estimates agree.

**Before.** A 250 ns gate times 100 gates of overhead, 10^5.1, which made
neutral atoms look faster than superconducting hardware.

**Where.** `hardwareSlowdown: 7.4` and `defaultAdvancedSlowdown.neutralAtom`
(`gateTime: 5000000`, `speed: 25000000`, `gateOverhead: 1`) in
`src/store/hardwarePresets.js`. Simple and Manual mode in the slowdown dialog
both give 7.4.

**Effect.** Factoring moves about 0.6 years. Problems with a small speedup move
more (QuEra, Time Dependent Hartree-Fock: about 5 years).

**Keep in mind.** It rests on one experiment. Faster atom moves and readout
would lower it.

The slowdown dialog's speed-ratio slider now moves in powers of ten (0 to 9),
so the trapped-ion (3,000,000) and neutral-atom (25,000,000) ratios are
reachable. The box still holds the exact ratio and the saved format is
unchanged.

## 4. Pasqal and Infleqtion counted in physical qubits (Nov 19, 2026)

**Decision.** Both roadmaps are now physical-qubit roadmaps and get the same
ratio as everyone else.

**Why.** Their published "logical qubits" use very small codes. Infleqtion's 30
logical qubits used 80 atoms, under 3 each, too few to correct errors through a
long algorithm. Counting them as logical qubits made these two the most
optimistic presets once everyone else moved to 1,000:1.

**Where.** `src/store/hardwarePresets.js`.
- Infleqtion: its logical targets converted at its 80:30, giving 80 (2026),
  267 (2028) and 2,667 (2030) physical qubits. Decision 9 left out 2030.
- Pasqal: its roadmap's physical targets, 1,000 in 2025 and 10,000 in 2028.
  Decision 9 added the 100 built in 2024 and moved the 1,000 to 2027.

**Effect.** Factoring speed QEA moves from 2034.3 to 2039.3 for Pasqal and from
2031.0 to 2044.1 for Infleqtion, together with decisions 3, 5 and 6.

**Keep in mind.** Infleqtion's only physical figure is that one demo; if it
moves to stronger codes it will need more atoms per logical qubit, so the 2028
and 2030 counts are estimates. Pasqal's roadmap contradicts itself (140 qubits
in 2025 and "200+" in 2027 elsewhere). Users can still switch either roadmap
back to logical qubits.

## 3. Physical-to-logical qubit ratio: 1,000, fixed (Nov 19, 2026)

*Replaced by decision 14: the ratio comes from each hardware's error rate.*

**Decision.** Every preset uses 1,000 physical qubits per logical qubit with no
yearly change, as in the framework paper (arXiv 2310.15505, "no systematic
changes over time"). The floor a user-set decline can reach is now 25 instead
of 3.

**Before.** Ratios from 32 to 1,000 with no source, shrinking 10% to 23% a year
down to 3. By 2041 most presets were at the floor of 3.

**Why 1,000.** Published RSA-2048 estimates range from about 700 physical per
logical (Gidney 2025: 1,399 logical in under a million physical) to about 3,200
(Gidney and Ekera 2019: 20 million physical), and a surface code at 0.1% error
needs about 1,000 to 1,500 for large algorithms. **Why 25.** IBM's gross code,
one of the most efficient codes proposed, is 288 physical for 12 logical
(24:1); the smallest code that corrects any error needs 5.

**Where.** `physicalLogicalQubitsRatio: 1000, ratioImprovementRate: 0` in the
presets and `src/store/models.js`; `MINIMUM_PLQR` in `src/store/utils.js`,
used by `getLogicalQubits` (`qea.js`) and the ratio inputs in `Form.vue`.
`getAdjustedPLQR` (`roadmapSchema.js`) has the same 25 written out, since that
file has no imports.

**Effect.** On its own, factoring speed QEA moves from 2032.6 to 2038.9 for
IBM, 2032.9 to 2043.8 for IonQ and 2029.5 to 2036.2 for QuEra.

**Keep in mind.**

- One ratio for every modality. It is pessimistic for small problems and for
  vendors with more efficient codes, and optimistic for the largest ones.
  Working it out from each vendor's error rate and the problem's length would
  be better, and is a bigger change. (Now an option: decision 12.)
- A machine with fewer than 1,000 physical qubits counts as 1 logical qubit.
- Hardware saved before this change keeps its ratio and yearly change, now
  with the floor of 25. Roadmap files in format 1.0 still bring their own
  ratio, also floored at 25.

## 2. Superconducting hardware slowdown: 10^6 (Nov 17, 2026)

**Decision.** The superconducting presets (IBM 2025, Google, Rigetti, IQM) and
the calculator's starting model use a hardware slowdown of 10^6, the paper's
base case: a speed ratio of 10^4 times 100 physical gates per logical gate
(Sec. III-C). The paper takes IBM's 555 ns gate, about 2,800 cycles of a 5 GHz
CPU, and rounds the ratio up to 10^4.

**Before.** 10^3.78: a 12 ns gate (Google's 2019 Sycamore gate) at 5 GHz is a
ratio of 60, times 100.

**Where.** `hardwareSlowdown: 6` in `src/store/hardwarePresets.js` and
`src/store/models.js`; `defaultAdvancedSlowdown.superconducting` is
`{ gateTime: 555, cpuGHz: 5, speed: 10000, gateOverhead: 100 }`. The model
template must stay identical to the IBM 2025 preset, or the starting model
shows as an "(edited)" copy.

**Effect.** Small for most problems because the qubit roadmap decides QEA, but
not everywhere (IBM, with the 1.6x growth of decision 1):

| Problem | 10^3.78 | 10^6 |
|---|---|---|
| Integer Factorization | 2032.3 | 2032.6 |
| Database Search | 2028.9 | 2029.0 |
| Traveling Salesman | 2029.7 | 2030.0 |
| Subset Sum | 2029.1 | 2029.4 |
| Clique | 2035.6 | 2036.2 |
| Hartree-Fock (Quantum Chemistry) | 2030.3 | 2034.2 |
| Maximum Cut | 2043.7 | 2045.8 |
| Nearest Neighbor Search | 2135.3 | 2157.1 |
| Maximum Flow | 2126.3 | 2143.1 |

Problems with a small quantum speedup (Hartree-Fock, Maximum Cut, the
polynomial ones at the bottom) are the ones that move.

**Keep in mind.**

- **Manual mode disagrees.** In the slowdown dialog, Simple mode uses the
  10^4 ratio and gives 10^6. Manual mode multiplies gate time by CPU speed,
  555 ns x 5 GHz = 2,775, and gives 10^5.44. Someone switching to Manual will
  see the slowdown drop. Rounding up is the paper's choice; we kept the real
  gate time rather than invent one that multiplies out to 10^4.
- **It is conservative for today's machines.** IBM Heron r2 two-qubit gates
  are about 68 ns and Google's about 32 ns. Using error-correction cycles
  instead (Willow's 1.1 µs surface-code cycle) gives about 10^5 to 10^6. If the
  paper's number is later dropped, a gate-time estimate for 2025 hardware
  lands near 10^4.5 to 10^5.
- **It no longer shrinks.** `quantumImprovementRate` was -10% a year until
  decision 7 set it to 0.
- **The other modalities.** Trapped ions use 10^8.48 (decision 8). Neutral
  atoms used 250 ns (10^5.1) and looked better than they should; decision 5
  moved them to their error-correction round.
- **Cost.** `costFactor` was not changed here. Decision 6 now computes it
  from the slowdown, so it follows the 10^6.
- **Saved and shared hardware.** Hardware the user saved or edited before the
  change keeps 10^3.78 in the browser. Share links name presets, so an old
  link opens with 10^6; a link carrying the user's own hardware keeps its
  values.
- **Dead code.** `freeInput.js`, `newAnalysis.js`, `toy.js`,
  `problemAnalysis.js`, `analysis.js` and `graph.js` in `src/store` still say
  3.78. Nothing imports them.

## 1. Roadmap growth after the last point: 1.6x a year (Nov 17, 2026)

*Replaced by decision 11 (a fit to each roadmap's points).*

**Decision.** Past a roadmap's last point, every exponential roadmap grows by
the same 1.6x a year (`ROADMAP_GROWTH_PER_YEAR` in `src/store/utils.js`).
Between points nothing changed: exponential roadmaps interpolate in log space.
Linear roadmaps still continue their last step.

**Before.** Each roadmap continued the growth of its last two points. The last
step varied from 1.15x a year (Google) to 4.6x (IQM), and that one step set the
hardware's pace for decades, so the comparison ranked vendors by how their
roadmap happened to end.

**Why 1.6.** It is the paper's IBM projection (10^5 qubits in 2033 and 10^8 in
2049, 1.54x to 1.74x a year), and close to the largest machine's growth from
2016 to 2026 (1.73x a year).

**Backtest.** From each vendor's largest machine per year (Wikipedia list of
quantum processors, 6 vendors with 3 or more years, 55 predictions), each rule
predicted later years from the years before. Errors in orders of magnitude:

| Rule | Median error | Mean error | Bias | Worst |
|---|---|---|---|---|
| Last two points (before) | 0.48 | 0.79 | +0.36 | 4.64 |
| Fit through all points | 0.27 | 0.67 | +0.36 | 4.64 |
| Shared 1.3x | 0.19 | 0.30 | +0.03 | 1.31 |
| Shared 1.45x | 0.28 | 0.36 | +0.19 | 1.45 |
| **Shared 1.6x (chosen)** | 0.34 | 0.45 | +0.34 | 1.58 |
| Shared 2.0x | 0.51 | 0.70 | +0.67 | 1.93 |

A shared rate beats the last step at every rate up to 2x, mostly by never
making the 4.6-order mistakes. History alone favours a slightly lower rate
(1.3x to 1.45x), because qubit counts stalled from 2023 to 2026 while vendors
worked on error rates. 1.6x was kept because it matches the paper and the
longer frontier trend; it overpredicts the last few years by about a third of
an order of magnitude.

**Effect on factoring QEA** (Shor's vs GNFS, calculator defaults, slowdown
10^6):

| Hardware | Last step (before) | 1.3x | 1.45x | **1.6x** | 2.0x |
|---|---|---|---|---|---|
| IBM 2025 | 2032.6 | 2032.6 | 2032.6 | 2032.6 | 2032.6 |
| Google | 2063.4 | 2050.4 | 2044.5 | 2041.1 | 2036.4 |
| Rigetti | 2052.1 | 2051.0 | 2045.0 | 2041.4 | 2036.6 |
| IQM | 2031.0 | 2031.0 | 2031.0 | 2031.0 | 2031.0 |
| IonQ | 2031.2 | 2034.8 | 2033.6 | 2032.9 | 2031.8 |
| Quantinuum | 2032.1 | 2035.5 | 2034.2 | 2033.5 | 2032.5 |
| QuEra | 2027.8 | 2030.8 | 2030.0 | 2029.5 | 2028.7 |
| Pasqal | 2032.9 | 2037.5 | 2035.4 | 2034.3 | 2032.9 |
| Infleqtion | 2030.4 | 2031.7 | 2031.2 | 2031.0 | 2030.7 |

IBM and IQM reach QEA inside their roadmaps, so the rate doesn't matter for
them. Over all 9 presets and the 21 problems with recommended algorithms,
58 problem-hardware pairs reach QEA by 2041 with 1.6x, against 54 before, 46
with 1.3x, 56 with 1.45x and 65 with 2.0x.

**Keep in mind.**

- One rate for every vendor and modality. A vendor whose own roadmap grows
  faster or slower is pulled to 1.6x after its last point.
- The rate starts at each roadmap's last year. Since decision 9 every preset
  ends by 2028, so they all switch to 1.6x at about the same time.
- If qubit counts keep stalling, lower the rate (1.45x is the backtest's best
  rate that is still close to the paper).
- Users can't change the rate in the calculator. Adding a point far in the
  future is the way to give one roadmap its own growth.
