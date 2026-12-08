---
layout: default
title: "L14 · Internet Routing (BGP)"
parent: Routing & Blockchain
nav_order: 1
---

# L14 · Internet Routing Security (BGP)
{: .no_toc }

How packets cross autonomous systems with BGP, why BGP has no security at all, prefix hijacking and interception, RPKI and BGPsec and their limits, and SCION's clean-slate redesign.
{: .fs-5 .fw-300 }

<details markdown="block">
  <summary>Table of contents</summary>
  {: .text-delta }
1. TOC
{:toc}
</details>

{: .objectives }
> - Explain ASes, ASNs and BGP as a path-vector, policy-based protocol.
> - Explain customer/provider/peer relationships, route selection, and import/export rules.
> - Explain anycast.
> - Explain prefix hijacking, one-hop (next-AS) hijacking and interception, with the 2008 YouTube and 2022 Twitter incidents.
> - Explain how **RPKI** and **BGPsec** work, what each prevents, and why partial deployment limits them.
> - Explain SCION's goals (isolation, balanced path control, explicit trust) and mechanisms (trust domains, PCBs, packet-carried forwarding state).

---

## Autonomous systems and BGP

- **AS:** one or more IP prefixes under one administrative domain, run by one or more operators. Inside: interior routers (IGP). At the edge: **BGP routers**.
- **ASN:** 16-bit (64512–65535 reserved/private); ~60,000 in use. SingTel 7473, NUS 7472, **SUTD 55919**, Google 15169.
- **BGP** is the de facto inter-domain protocol: **path-vector**, **policy-based**. Simple protocol, but complex **manual configuration**; the **whole world sees** announcements, so errors break traffic globally; policies follow **economics**, not shortest paths.

### Path-vector propagation

```mermaid
flowchart RL
  D["AS D<br/>origin of 69.63.176.0/24"] -- "D" --> A2828["AS 2828"]
  A2828 -- "2828, D" --> A4323["AS 4323"]
  A4323 -- "4323, 2828, D" --> ST["SingTel"]
  ST -- "ST, 4323, 2828, D" --> A["AS A"]
```
<p class="figcap">Each AS prepends itself to the AS path and re-advertises the prefix.</p>

### Business relationships

| Relationship | Money | Implication |
|:--|:--|:--|
| Customer → provider | **Customer pays** provider | Provider carries customer traffic anywhere |
| Peer ↔ peer | No payment | Peer 2 has **no incentive** to carry traffic between peer 1 and peer 3 |

Tier-1 ISPs (AT&T, CenturyLink, Level 3, Verizon, Sprint, …) peer with each other in a full mesh.

### Route selection (one best route per prefix)

1. **Highest local preference**: enforce business relationships (prefer customer > peer > provider routes).
2. **Shortest AS path**: traffic engineering.
3. **Lowest IGP cost to the BGP egress** (hot-potato).
4. **Lowest router ID**: break ties.

### Import and export (valley-free) rules

| Route learned from | Export to customers | Export to peers | Export to providers |
|:--|:--|:--|:--|
| **Customer** | ✓ | ✓ | ✓ |
| Peer | ✓ | ✗ | ✗ |
| Provider | ✓ | ✗ | ✗ |

Customers get **all** routes; peers and providers get only **customer (and own) routes**.

### Anycast

Several servers in different places announce the **same prefix**; each AS routes to the nearest. Used by **root DNS** against DoS (L7). Note: anycast is, technically, a "benign hijack".

## BGP has no security

Confidentiality? Integrity? Availability? **None.** Any AS can announce anything. Three attacks: **prefix theft**, **AS-path truncation**, **AS-path alteration**.

### Normal routing

Google (G) announces its prefix; B learns `[G]`, C learns `[B G]`, M learns `[C B G]`, D learns `[B G]`.

### 1. Prefix hijack (invalid origin)

M announces **Google's prefix as its own** (`[M]`). Neighbours that prefer the shorter path (or a **more specific** prefix) send Google-bound traffic to M.
- Creates a **Multiple Origin AS (MOAS) anomaly** (two origins for one prefix) → **detectable**.

### 2. One-hop hijack (invalid next hop)

M announces `[M G]`: "I connect directly to Google." The origin is still G (no MOAS), but the path is fake and **shorter** than the real `[C B G]`. Harder to detect.

### Interception = hijack + forwarding

To stay stealthy, M **forwards** captured traffic to the real destination instead of dropping it (blackholing), reading/modifying it on the way.

{: .key }
> **Interception success condition:** none of the ASes on M's **own** route to prefix p may switch to M's bogus route (otherwise M's forwarded packets loop back to M).

### Incidents

| Incident | What happened |
|:--|:--|
| **Pakistan / YouTube (2008)** | Pakistan Telecom announced YouTube's prefix to block it domestically; PCCW propagated it (`PCCW, P` → `NTT, PCCW, P` → `ST, NTT, PCCW, P`) → global YouTube outage |
| **Russia / Twitter (2022)** | Russian ISP announced a Twitter prefix; because of **RPKI** filtering, it **didn't propagate much** |

```mermaid
flowchart RL
  P["Pakistan Telecom<br/>announces YouTube prefix"] -- "P" --> PCCW["PCCW"]
  PCCW -- "PCCW, P" --> NTT["NTT"]
  NTT -- "NTT, PCCW, P" --> ST["SingTel"]
  ST -- "ST, NTT, PCCW, P" --> A["Your AS"]
```
<p class="figcap">A more-specific bogus announcement spread worldwide.</p>

## RPKI and BGPsec

| | **RPKI** (Resource PKI) | **BGPsec** |
|:--|:--|:--|
| Proves | **Origin**: this AS may originate this prefix (Route Origin Authorisation, signed certificates binding prefixes to ASes) | **AS-path integrity**: each AS signs the path it forwards, including the next AS |
| Prevents | **Prefix hijacks** (invalid origin): SingTel checks A is not authorised for 69.63.176.0/24 → "RPKI invalid" | **Path manipulation**, e.g. one-hop hijack `[M G]`: G never signed a path towards M |
| Doesn't prevent | Next-AS / path forgery with the right origin | — (if fully deployed) |

```mermaid
flowchart RL
  D["D signs: (2828, D, prefix)"] --> A2828["2828 signs: (4323, 2828, D, prefix)"]
  A2828 --> A4323["4323 signs: (ST, 4323, 2828, D, prefix)"]
  A4323 --> ST["SingTel verifies<br/>whole signature chain"]
  ATT["A claims (A, D, prefix)"] -. "no signature by D<br/>naming A → invalid" .-> ST
```
<p class="figcap">BGPsec: every hop signs the path including its intended next AS, so a forged adjacency has no valid signature.</p>

### Partial deployment

- BGP, RPKI and BGPsec **coexist**; most security benefit comes from RPKI.
- **BGPsec in partial adoption gives meagre benefits** (Lychev et al., SIGCOMM'13): if any AS on a path is legacy, the route falls back to unsigned BGP. Example: AS 666 launches a **next-AS attack** on AS 1 (`[666 1]` for 1.2/16) and a legacy neighbour accepts it; BGPsec doesn't prevent it. Security-aware ASes may also prefer a shorter insecure route.
- Practical issues → **not widely deployed** (RPKI is increasingly deployed; BGPsec hardly).

## SCION: a clean-slate approach

### Limitations of today's Internet

- **Too little path control** for end points: the **destination has no control over inbound paths**.
- **No routing isolation**: a failure or attack has **global** effects.
- Global visibility of paths doesn't scale → **huge routing/forwarding tables**.

### Wish list

| Wish | Meaning |
|:--|:--|
| **Isolation** | Localise attacks (bad routes) to their region; mutually distrusting domains, **no single root of trust** |
| **Balanced control** | Source, destination and transit ISPs all have path control (e.g. hide a peering link); rich policies and DDoS defences |
| **Explicit trust** | Know whom you must trust to forward ("through X and Z, not Y"); enforceable accountability |

### Architecture

- **Trust domains (TDs):** isolation and scalability; ADs under a common legal framework. **TD core** = interconnected tier-1 ADs. Route computation is isolated per TD.
- **Path construction:** the TD core periodically sends **Path Construction Beacons (PCBs)** downwards. Each AD collects PCBs, chooses **k** to forward to each neighbour, and adds its own **cryptographic info**: interfaces, an **opaque field** = ingress/egress + **MAC with a key only that AD knows**, expiry, and a **signature**. Endpoint ADs receive up to k PCBs per upstream and pick **j up-paths and down-paths**.
- **Path resolution:** the destination registers its down-paths at a path server; the source fetches them and **joins** an up-path with a down-path (shortcuts allowed).
- **Forwarding:** the packet carries the full path (opaque fields); each AD checks its own MAC and forwards from ingress to egress with internal routing. **No inter-domain routing/forwarding tables.**

```mermaid
flowchart TB
  CORE["TD core<br/>(tier-1 ADs)"] -- "PCB" --> A["AD A"]
  A -- "PCB + A's opaque field + sig" --> B["AD B"]
  B -- "PCB + B's opaque field + sig" --> S["Source AD"]
  CORE -- "PCB" --> C["AD C"]
  C -- "PCB + C's info" --> DST["Destination AD"]
  S -. "up-path" .-> CORE
  CORE -. "down-path (chosen by destination)" .-> DST
```
<p class="figcap">PCBs flow down from the core; the source joins its up-path with a down-path the destination published.</p>

### SCION vs BGPsec

| | BGPsec etc. | SCION |
|:--|:--|:--|
| Isolation | None (global) | Per trust domain |
| Scalability, freshness | Poor | Good |
| Path replay / collusion attacks | Possible | Prevented |
| Root of trust | Single | None single (per TD) |
| Trusted computing base | Whole Internet | TD core + on-path ADs |
| Source path control | Only first hop | **End-to-end** |
| Destination control | **None** | Inbound paths |
| DDoS | Open | Can avoid ADs/paths under attack |

**Performance:** routing updates scoped to the TD; transit ISPs embed policies in opaque fields; no inter-domain forwarding table (table explosion avoided); symmetric MAC checks → simple, cheap, energy-efficient routers. SCION is **increasingly deployed**, coexisting with today's Internet.

---

## Flashcards

{% include flashcards.html decks="l14" %}

## Check yourself

<details markdown="block">
<summary>1. AS X learns a route from its provider. May it advertise that route to its peer? To its customer?</summary>

Not to its peer (it would carry traffic between its provider and peer for free). Yes to its customer: customers get all routes.
</details>

<details markdown="block">
<summary>2. Contrast a prefix hijack and a one-hop hijack. Which does RPKI stop?</summary>

Prefix hijack: M claims to originate the prefix (`[M]`), creating a MOAS anomaly; RPKI stops it because M has no ROA. One-hop hijack: M claims a direct link to the real origin (`[M G]`), so the origin is valid; RPKI doesn't stop it, BGPsec would.
</details>

<details markdown="block">
<summary>3. When can a hijacker intercept (forward) rather than just blackhole traffic?</summary>

When none of the ASes on its own route to the prefix adopt its bogus route; otherwise forwarded packets come straight back to it.
</details>

<details markdown="block">
<summary>4. Why did the 2022 Twitter hijack spread less than the 2008 YouTube one?</summary>

By 2022 many ASes filtered announcements with RPKI, so the invalid-origin route was rejected. In 2008 there was no such validation.
</details>

<details markdown="block">
<summary>5. Why does BGPsec give little benefit in partial deployment?</summary>

A route crossing any legacy AS can't carry a full signature chain, so it must be accepted as plain BGP; attackers (e.g. next-AS attacks) exploit legacy ASes, and adopters may still prefer shorter unsigned routes.
</details>

<details markdown="block">
<summary>6. How does SCION forward without forwarding tables?</summary>

The packet header carries the chosen path as a sequence of opaque fields (ingress/egress per AD, each with a MAC by that AD). Each AD verifies its own MAC and forwards to the stated egress using internal routing.
</details>
