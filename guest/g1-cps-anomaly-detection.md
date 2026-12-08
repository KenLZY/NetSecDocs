---
layout: default
title: "Guest · CPS Anomaly Detection"
parent: Guest Lectures
nav_order: 1
---

# Guest Lecture · Anomaly Detection for Cyber-Physical Systems
{: .no_toc }

Guest lecture by Gauthama Raman M R (iTrust, SUTD). Why critical infrastructure is at risk, the iTrust testbeds and datasets (used in the course project), and two AI-powered detectors: design-centric **DAD** (invariants) and data-centric **AICrit** (learned prediction + residuals).
{: .fs-5 .fw-300 }

{: .exam }
> Examined in the **MCQ section only**. Also the foundation for the term project on the iTrust datasets.

<details markdown="block">
  <summary>Table of contents</summary>
  {: .text-delta }
1. TOC
{:toc}
</details>

{: .objectives }
> - Distinguish IT, IT/OT convergence and OT, and their downtime tolerance.
> - Name recent ICS incidents and what they show.
> - Describe iTrust's testbeds (SWaT, WaDi, EPIC, IoT) and how to read a dataset tag like `LIT101.Pv`.
> - Compare design-centric and data-centric detection.
> - Derive invariants and alert rules by **state entanglement**.
> - Explain AICrit's pipeline: prediction, residue, UCL/LCL.

---

## Why it matters

**Oldsmar, Florida (Feb 2021):** via remote access, an intruder raised sodium hydroxide in the drinking water to **11,100 ppm**. The goal of this lecture: detect such changes automatically.

- Nine critical sectors share the risk: energy, water, transport, health, finance, telecom, manufacturing, food & agriculture, government.

| Layer | What | Downtime tolerated |
|:--|:--|:--|
| **IT** | Enterprise systems | Hours |
| **IT/OT convergence** | Controlled interface between enterprise and plant networks | — |
| **OT** | Plant-floor systems (PLCs, sensors, actuators) | **None** |

**Rising risk:** industrial ransomware +87 % (2024 vs 2023; groups 50 → 80, Dragos); average healthcare breach $9.77 M (2024); > $1 B ransom paid globally (2023).

| Year | Incident | Lesson |
|:--|:--|:--|
| 2021 | **Colonial Pipeline** | Ransomware halted operations for days |
| 2021 | **Oldsmar water** | Remote access → setpoint pushed to 11,100 ppm |
| 2022 | **Viasat KA-SAT** | Modem wiper: 5,800 wind turbines lost monitoring |
| 2023 | **22 Danish energy firms** | Firewall vulnerability |
| 2024 | **Change Healthcare** | Citrix without **MFA**; $2.87 B cost |
| 2024 | **Muleshoe, TX water** | Setpoint changed, tank overflow |

The **Purdue model** layers the plant from the boardroom (enterprise) down to the valve (physical process). Exercise: with VPN access only to the IT network, attackers look for the IT/OT crossing (jump hosts, historians, engineering workstations, remote-access tools) to reach the process.

## iTrust testbeds and data

| Testbed | Domain |
|:--|:--|
| **SWaT** | Secure Water Treatment |
| **EPIC** | Electric Power and Intelligent Control |
| **WaDi** | Water Distribution |
| **IoT** | IoT devices |

All interconnected. **22 datasets, 7 families**, Dec 2015 → Mar 2026 (SWaT A1–A12, WaDi A1–A3, CISS, EPIC, IoT/BATADAL/Blaq_0), plus invariant rule sets; available on request.

**Format:** one row per second, one column per tag. Decoding **`LIT101.Pv`**: **LIT** = level transmitter, **1** = stage 1, **01** = device number, **.Pv** = process value. Others: FIT flow, AIT analyser, MV motorised valve, P pump; `.Status` columns hold discrete states.

## Two approaches

| | **Design-centric (DAD)** | **Data-centric (AICrit)** |
|:--|:--|:--|
| Built from | Plant design | Plant operational data |
| Relies on | The **physics** of the process | Learned behaviour |
| Detects by | **Invariants** derived from the design | Deviation from learned prediction |
| Scope | Whole plant or each sub-process | Each component or a set of highly correlated components |
| AI used | **LLM reads the design** | **Deep learning** on data patterns |

## DAD: Distributed Anomaly Detection (design-centric)

1. A CPS contains a physical process.
2. The process must obey the **laws of physics**.
3. From the design, derive conditions that hold always, or in a specific state, under normal operation: **invariants**.

{: .key }
> **Invariant:** `if C1(S) then C2(S)`: C1 (the **guard**) and C2 are conditions on the process state S.
> Example: `if FIT101 == No flow then MV101 == Close`.

Five ways to generate invariants: **state entanglement** (focus), state model, State Condition Graphs, component chatter, state bounds and direction.

### State entanglement, step by step

1. **Components:** $$C = \{c_1, \dots, c_n\}$$, e.g. FIT101 (inlet flow), MV101 (inlet valve), T101 (tank), P101 (pump), FIT201 (outlet flow).
2. **State spaces:** continuous ranges (FIT101: L ≤ R ≤ H) or discrete sets (MV101: Open/Close/Transition; P101: On/Off).
3. **Pair two components:** joint space $$V_{i,j} = V_i \times V_j$$.
4. **Physics splits it** into **expected** and **prohibited** pairs.
5. Expected pair → **invariant**; prohibited pair → **alert rule**.

| | MV101 = Open | MV101 = Close |
|:--|:--|:--|
| FIT101 = No flow | Prohibited | **Expected** |
| FIT101 = Flow | **Expected** | Prohibited |

- Invariant: `if FIT101(t) == No flow then MV101(t) == Close`
- Alert: `if FIT101(t) == Flow and MV101(t) == Close then Alert`

{: .example }
> **Your turn (P101 and FIT201):** the pump drives the outlet flow.
> Expected: {On, Flow}, {Off, No flow}. Prohibited: {On, No flow}, {Off, Flow}.
> Invariant: `if P101 == Off then FIT201 == No flow`. Alert: `if P101 == On and FIT201 == No flow then Alert` (and likewise Off with Flow).

## AICrit (data-centric)

1. A CPS monitors and controls physical processes.
2. Interacting components show **spatio-temporal dependencies**.
3. AI learns them from operational data with minimal design knowledge.
4. The model **predicts** each component (or a subset) under normal conditions.
5. A deviation between **actual and predicted** signals an abnormal process.

| Dependency | Example |
|:--|:--|
| Spatial | LIT101 ← {FIT101, FIT201} |
| Temporal | LIT101(t) ← {LIT101(t−1), …, LIT101(t−n)} |
| Spatio-temporal | LIT101(t) ← {LIT101(t−1), FIT101(t), FIT201(t)} |

(2, 4, 6, 8, 10 is a line; 1, 2, 4, 7, 11, 16 is a pattern a model must learn. Sensor streams also add noise and cross-sensor dependencies.)

```mermaid
flowchart LR
  W["Past window<br/>x(t-1) … x(t-L)"] --> M["Physical model<br/>learned by AI"]
  M --> P["Prediction x̂(t)"]
  X["Actual x(t)"] --> R["Residue generator<br/>e(t) = x(t) − x̂(t)"]
  P --> R
  R --> S{"Statistical check<br/>outside UCL / LCL?"}
  S -- "yes" --> AL["Alert"]
```
<p class="figcap">AICrit predicts each sensor and alarms when the residue leaves its learned control limits.</p>

{% include fig.html src="g1-aicrit-residual.svg" caption="Illustrative residue: within the control limits during normal operation, crossing the UCL during a bias attack." %}

**Live demo:** load SWaT normal data → train an MLP for LIT101 → learn UCL/LCL → replay an attack (min-max, surge, bias or geometric) → watch the residue → alert fires.

---

## Flashcards

{% include flashcards.html decks="g1" %}

## Check yourself

<details markdown="block">
<summary>1. Why does an invariant-based detector catch an attacker who spoofs one sensor perfectly?</summary>

Physics links components: if the attacker spoofs FIT101 = No flow while the valve is actually open, the pair (No flow, Open) is prohibited, so the alert fires unless every related component is spoofed consistently.
</details>

<details markdown="block">
<summary>2. What does AICrit compute, and when does it alert?</summary>

It predicts x̂(t) from past values and correlated sensors, computes the residue e(t) = x(t) − x̂(t), and alerts when e(t) leaves the upper/lower control limits learned from normal data.
</details>

<details markdown="block">
<summary>3. Decode AIT202.Pv.</summary>

Analyser transmitter, stage 2, device 02, process value.
</details>
