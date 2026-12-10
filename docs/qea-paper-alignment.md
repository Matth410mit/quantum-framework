# How the calculator follows the FutureTech QEA papers

Written Dec 7, 2026, after the supervisor asked that the calculator follow
how FutureTech papers have calculated quantum economic advantage (QEA), with
none of the growth adjustments we had added. Decision 14 in
`docs/model-decisions.md` lists the code changes.

The papers were read through arXiv's HTML and PDF pages. Short quotes are
exact; equations are written out as printed.

## The papers

| # | Paper | What it contributes to QEA |
|---|---|---|
| 1 | Choi, Moses and Thompson, "The Quantum Tortoise and the Classical Hare", arXiv [2310.15505](https://arxiv.org/abs/2310.15505) (2023); *Proceedings of the IEEE* 113(2), 2025, doi:10.1109/JPROC.2025.3574102 | The framework: the advantage condition, the slowdown, the feasibility idea |
| 2 | Mejia, Gundlach, Lynch, Dukatz, Lucas, Crane, Shukla and Thompson, "Introducing the Quantum Economic Advantage Online Calculator", arXiv [2508.21031](https://arxiv.org/abs/2508.21031) (2025) | The calculator's equations: Feas(t), Adv(t), t*, cost advantage, roadmap extrapolation |
| 3 | Gundlach, Sharkey, Lynch, Hazoglou, Hsu, Dukatz, Crane, Walczyk, Bodziak, Galatsanos-Dueck and Thompson, "Quantum Advantage in Computational Chemistry?", arXiv [2508.20972](https://arxiv.org/abs/2508.20972) (2025) | Applies QEA to chemistry: total overhead ~10^13, IBM roadmap extrapolated exponentially, one-month runtime limit, error-rate-based ratio (method deferred) |
| 4 | Gundlach, Kukina, Lynch and Thompson, "Quantum Deep Learning Still Needs a Quantum Leap", arXiv [2511.01253](https://arxiv.org/abs/2511.01253) (2025) | The only FutureTech paper that writes out the error-rate physical-to-logical ratio (App. C.3-C.4) |
| 5 | Sevilla and Riedel, "Forecasting timelines of quantum computing", arXiv [2009.05045](https://arxiv.org/abs/2009.05045) (2020) | Not FutureTech; the source paper 4 takes its ratio formula from |

## Each paper's QEA calculation

### 1. Quantum Tortoise and the Classical Hare (Choi, Moses, Thompson)

- **Advantage.** Quantum wins at size n* where f(n*) = C g(n*), f the
  classical and g the quantum runtime, with
  C = C_speed x C_gate overhead x C_alg constant.
- **Slowdown.** C_speed ~ 10^4 (IBM's 555 ns gate, 2 MHz, against a 5 GHz
  CPU, rounded up), C_gate overhead ~ 10^2, C_alg = 1: base case 10^6,
  optimistic 10^4, pessimistic 10^8. Held constant over time.
- **Qubits.** "An exponential growth model" fitted to IBM's data and
  roadmap (127 in 2021, 433 in 2022, 1,121 in 2023): about 10^5 physical
  qubits by 2033 and 10^8 by 2049. The IEEE supplement shows IonQ's roadmap
  extrapolated the same way.
- **Ratio.** 1,000 physical per logical, constant: "We see no systematic
  changes over time." It notes 1,000 to 10,000 are needed and that a 0.02%
  error gives "greater than 1,200".
- **Cost.** Classical machines do about 10^6 more operations per dollar.
- **Connectivity.** "Not included here."
- **Year.** Read off where feasibility (problem sizes the logical qubits
  allow) meets the advantage line; no closed form.

### 2. Quantum Economic Advantage Online Calculator (Mejia et al.)

- **Advantage line.** n* = n | C(n) = 10^hws Q(n), and over time
  Adv(t) = n | C(n, 10^p (1 + CIR/100)^(t - t0)), with
  C(n, p) = C_parallelizable(n) / 10^p + C_nonparallelizable(n). t0 is the
  current year.
- **Feasibility.** Feas(t) = QPS( R(t) / (PLQR (1 + RIR/100)^(t - t0)) ),
  R(t) the roadmap's physical qubits, QPS the qubits-to-problem-size map.
- **QEA year.** t* = t | Feas(t) = Adv(t); no QEA if none by 3000.
- **Cost.** n_c* = n | C_w(n) = 10^cf Q_w(n, QPS^-1(n)) P(QPS^-1(n)), and
  t_c* where Feas(t) = Adv_c(t). The cost factor changes at the cost
  improvement rate.
- **Roadmaps.** Vendor presets (IBM, Google, IonQ, Pasqal). The tool
  "interpolates values between existing points exponentially [...] beyond
  the final data points using the same growth rate". In the code this is the
  line through the last two points (`getPhysicalQubits` before Dec 2026).
  No cap.
- **Slowdown over time.** S(t+1) = S(t)(1 + QIR/100), default QIR -10% a year
  as an "illustrative starting point", capped so quantum never beats the
  comparably priced classical machine on raw speed.
- **Ratio.** A fixed PLQR per preset (IBM 264, IonQ 32, QuEra 100) shrinking
  23% a year (RIR), with a floor of 3.
- **Connectivity.** Penalty sqrt(q) by default, 1 for all-to-all hardware.
- **Caveats.** "We suspect that many of the roadmaps we present in the tool
  may be somewhat over-optimistic."

### 3. Quantum Advantage in Computational Chemistry? (Gundlach et al.)

- **Overhead.** About 10^13 on price-comparable hardware: 5 GHz against
  2 MHz, about 10^2 for error correction, the rest from the parallel
  hardware the price buys. Not varied over time.
- **Qubits.** IBM's roadmap, "a somewhat conservative roadmap",
  "exponentially extrapolating the roadmaps of quantum computer providers".
- **Ratio.** From "surface code error correction" and "trends in gate
  fidelity"; the method is deferred to forthcoming work.
- **Classical.** Grows "at the rate of Moore's law of about 40% per year".
- **Feasibility.** Also a one-month runtime limit.
- **Caveat.** "We do not view our predictions as immutable facts but
  instead as a call to action."

### 4. Quantum Deep Learning Still Needs a Quantum Leap (Gundlach et al.)

- **Overhead.** About 10^13, as in paper 3; 10^13 sqrt(x) = x gives the QEA
  point x = 10^26 for a quadratic speedup.
- **Qubits.** A 90th-percentile quantile regression of physical qubit counts
  (data from the MIT Quantum Index Report, Ruane et al. 2025), not vendor
  roadmaps.
- **Ratio (App. C.3, Eq. 2), from Sevilla and Riedel:**

      f_QEC(p) = [ 4 log(sqrt(10) p / p_L) / log(p_th / p) + 1 ]^-2

  with p the two-qubit error rate, p_th ~ 10^-2 and p_L ~ 10^-18. App. C.4
  gives f_QEC = (2d - 1)^2 in terms of the code distance d.
- **Error rates.** A 20th-percentile quantile regression of two-qubit error
  rates, extrapolated exponentially (rate not given in the text).
- **Speed.** Logical gate time grows as sqrt(f_QEC), so logical operations
  per second scale as f_QEC^(-3/2).
- **Feasibility.** One month for subroutines, one year for a training run.

## Where the papers disagree

| Input | Paper 1 | Paper 2 | Papers 3 and 4 | What the calculator now does |
|---|---|---|---|---|
| Qubit growth | Exponential fit to IBM | Each roadmap, last step continued | Exponential (3: roadmaps; 4: industry trend) | Paper 2: roadmap as published, last step continued |
| Physical-logical ratio | 1,000, constant | Fixed per preset, -23%/yr, floor 3 | From error rate (4: Eq. 2) | Paper 4's Eq. 2 from each vendor's two-qubit error |
| Error-rate trend | none | none | Exponential trend (4) | Held at today's value (user can set a yearly change) |
| Slowdown | 10^6 base, constant | Preset values, -10%/yr | ~10^13 total, constant | Presets, constant (10^6 superconducting, 10^7.4 neutral atom, 10^8.48 trapped ion) |
| Classical improvement | Assumed to slow | Processors shrink with CIR | Moore's law 40%/yr (3) | None: classical machine fixed (decision 6) |
| Cost | ~10^6 ops per dollar gap | 10^cf, changing at CIR | Price-based overhead | Computed from slowdown, price and logical qubits (decision 6) |
| Connectivity | not included | sqrt(q) / 1 | not discussed | sqrt(q) / 1, as paper 2 |
| Runtime limit | none | none | one month (3, 4) | Optional (off by default) |

Since decision 15 (Dec 9, 2026) users can also pick paper 4's kind of
qubit and error-rate trend, fitted per modality to Quantum Index Report data
(qubits from the largest machine each year, because the public data is too
thin for its 90th percentile; errors from its 20th percentile). The default
is unchanged.

Paper 2 is the only one that uses vendor roadmaps directly and gives the
calculator's equations, so where the papers disagree on structure the
calculator follows paper 2. The ratio is the exception: the supervisor asked
for the error-rate ratio, and paper 4 is the FutureTech paper that defines
one.

## Things to check with the team

1. **Paper 4's Eq. 2 has the power -2.** That makes it logical qubits per
   physical qubit (Sevilla and Riedel write N_L = N_P f_QEC). The calculator
   uses the inverse, the physical per logical ratio, which matches the paper
   saying f_QEC = (2d - 1)^2 is "the physical-to-logical ratio". Worth
   confirming with Hans Gundlach.
2. **Paper 3's ratio method is "forthcoming".** If that work uses a
   different formula or target logical error, the calculator should switch.
3. **The error-rate trend.** Paper 4 lets error rates fall along a fitted
   trend, but doesn't state the rate. The calculator holds them at today's
   values, which makes the ratio pessimistic for later years.
4. **Slowdown and code distance.** Paper 4 makes logical gates slower as the
   code grows; paper 2 and the presets don't. Not done here.
5. **Cost model and classical improvement.** The calculator's cost factor
   (decision 6) and fixed classical machine differ from paper 2's 10^cf with
   CIR and shrinking processors. These aren't growth caps, so they were kept;
   they could be reverted to paper 2 if the supervisor wants an exact match.
