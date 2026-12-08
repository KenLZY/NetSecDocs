---
layout: default
title: "Guest · 5G Security"
parent: Wireless & 5G
nav_order: 2
---

# Guest Lecture · 5G Security
{: .no_toc }

Guest lecture by Lin Wei. 5G's service scenarios and architecture, how 5G-AKA authenticates, and five security challenges: identity privacy, location privacy, baseband security, core-network security and network slicing.
{: .fs-5 .fw-300 }

{: .exam }
> Guest lectures are examined in the **MCQ section only** (not in short/long answers).

<details markdown="block">
  <summary>Table of contents</summary>
  {: .text-delta }
1. TOC
{:toc}
</details>

{: .objectives }
> - Explain the three 5G service scenarios and how 5G achieves them.
> - Sketch the 5G data path: UE, gNB, core functions, and the **GTP-U** user-plane tunnel.
> - Explain 5G-AKA and why the network must identify a user before authenticating them.
> - Analyse five 5G security challenges and their mitigations.

---

## Understanding 5G

### Three service scenarios

| Scenario | Need | How 5G achieves it |
|:--|:--|:--|
| **eMBB** Enhanced Mobile Broadband | High throughput | More spectrum, higher frequencies, beamforming, massive MIMO |
| **URLLC** Ultra-Reliable Low-Latency Comms | Low latency, reliability | **Edge computing** |
| **mMTC** Massive Machine-Type Comms | Huge numbers of devices | Massive access, signalling optimisations |
| All | Different requirements on shared infrastructure | **Network slicing** |

| Band | Frequency | Range |
|:--|:--|:--|
| Low-band | < 1 GHz | 10–30 km |
| Mid-band | 1–6 GHz | 2–5 km |
| mmWave | 24–40 GHz | 100–300 m (more capacity, easily blocked) |

- **Network slicing:** one physical network carries many logical networks (hospital slice, industrial IoT slice, consumer slice).
- **Edge computing:** user-plane processing moves from a few central data centres to thousands of local sites.

### Architecture and data path

```mermaid
flowchart LR
  UE["UE (Alice)<br/>with USIM"] -- "radio" --> G["gNB<br/>(base station)"]
  G == "GTP-U tunnel (N3)<br/>TEID identifies session" ==> U["UPF<br/>(user plane function)"]
  U -- "N6" --> DN["Data network<br/>(Internet)"]
  G -. "control plane" .-> CORE["Core network functions<br/>(service-based, HTTP/2 APIs)"]
```
<p class="figcap">Between the gNB and the UPF every user packet is wrapped in GTP-U. GTP carries almost no authentication: it assumed a physically isolated "walled garden".</p>

The UPF **decapsulates** the outer GTP header (identified by the **TEID**) and forwards **whatever was inside**. Challenges 4 and 5 attack this tunnel.

### 5G-AKA: who proves what to whom

- A long-term key **K** exists in exactly two places: Alice's **USIM** and her **home network**.
- The network sends a **challenge**; only a USIM holding K computes the right response.
- The network **also proves it knows K**; the USIM checks this before responding.
- Both derive **session keys** for encryption and integrity.

**Improved over 4G:** mutual authentication is **mandatory** (a fake base station can't complete it); **user-plane integrity protection** is available, but optional in practice.

### What changed from 4G to 5G, and why it matters

| Change | Why | Security consequence |
|:--|:--|:--|
| **Service-Based Architecture** | Cloud deployment, elastic scaling, web tech reuse | Core = web microservices → **web vulnerabilities apply to the phone network** |
| **Network slicing** | Many tenants on shared infrastructure | Multi-tenancy: failed isolation lets one tenant reach another |
| **Edge & small cells** | Low latency, dense mmWave | Weaker physical perimeter; equipment in hard-to-protect places |
| **IP transport, virtualised core** | Flexibility | GTP assumed a walled garden; now an **unauthenticated tunnelling protocol is reachable** |

## Five challenges

### 1. Identity privacy: can attackers learn who Alice is?

**Chicken-and-egg:** the network needs Alice's identity (to look up her key) **before** it can authenticate; Alice wants to authenticate the network **before** revealing who she is.

- **SUPI** = Subscription Permanent Identifier (the IMSI): must reach the operator, hidden from everyone else.
- **Attack: IMSI catcher** (fake base station): stronger signal, phones attach, it asks for the permanent identity, which **4G sends in the clear** → track/profile the subscriber.
- **Mitigation: SUCI** (Subscription Concealed Identifier): SUPI **encrypted with the home network's public key** on the phone; a fake base station sees only fresh ciphertext.
- **Why IMSI catchers survive:** **Non-Standalone** 5G (5G radio, 4G core: IMSI in clear); 3GPP allows a **null scheme** (SUCI off); **downgrade** to 2G/3G/4G.

### 2. Location privacy: can someone find where Alice is?

The network must **page** idle devices to deliver calls/data, so something must be broadcast.

| Attack | How |
|:--|:--|
| **ToRPEDO** | 4G paging occasion was computed from the **permanent identity**; observing when a phone wakes leaks who it is |
| **PIERCER** | Under some conditions the core puts the **permanent identity** directly in a paging message |

**Mitigations:** temporary identifiers, refreshed periodically; paging based on temporary IDs. **Still open:** no clean solution, only degrees of difficulty.

### 3. Baseband security: can someone hack Alice's phone over the air?

The baseband processes untrusted radio messages with complex protocol logic. **Rogue base stations** send crafted messages that exploit implementation bugs. **5GBaseChecker** reconstructs baseband state machines and found logic flaws in commercial devices.

**Mitigations:** fuzzing; formal verification; sandboxing/isolating the baseband from the application processor; secure engineering and an update path that reaches devices. **Root cause: complexity**, and basebands are rarely updated.

### 4. Core-network security: can attackers reach the network serving Alice?

The **walled-garden assumption** is weakened by SBA (HTTP/2 APIs), edge sites, and virtualised network functions on shared infrastructure.

**"Invade the Walled Garden" (IEEE S&P 2025):** ~**749,000 GTP hosts** reachable from the Internet, **1,176 providers**, **162 countries**; **38 GTP message types** misusable for DoS and session hijacking; remote hijacking confirmed on open-source cores; exposed hosts usable as **reflective DDoS** amplifiers. One foothold → lateral movement through the service graph.

| Plane | Mitigations |
|:--|:--|
| **Control plane** (SBA / HTTP) | **Mutual TLS** between network functions; **OAuth 2.0 tokens from the NRF** (not just IP addresses); fine-grained access control; monitoring; zero trust |
| **User plane** (GTP / N3 / backhaul) | **IPsec on N3** (specified but optional, often disabled for performance); **GTP-aware firewalls**; GTP interfaces **never reachable from the Internet** |

### 5. Network slicing: can another slice affect Alice's?

Three cross-slice paths: **resource abuse** (noisy neighbour starves CPU/bandwidth), **information leakage** (shared state), **path bridging** (packet forwarded into the wrong slice).

**"Uncovering Hidden Paths in 5G" (ACM CCS 2025):** with **one phone and a valid SIM**, the UE sends packets with a **nested GTP-U header** in its own traffic; the UPF strips the outer header and **forwards the inner packet into the core**, reaching internal elements. Tested on six 5G cores incl. commercial. Logical slicing alone can't stop cross-slice tunnelling on shared resources.

**Mitigations:** isolation policies (a slice reaches only its assigned resources); resource caps; **inner-header validation at the UPF**; continuous validation and monitoring. Isolation is only as strong as the weakest shared component; **control-plane separation ≠ user-plane separation**.

## Key takeaways

| Challenge | Takeaway |
|:--|:--|
| Identity | SUCI helps, but NSA, null scheme and downgrade keep IMSI catchers alive |
| Location | Protecting identity ≠ protecting location; paging must expose something |
| Baseband | Complex code on rarely updated processors |
| Core | Walled garden is gone; replace implicit trust with explicit, verifiable trust |
| Slicing | Logical isolation ≠ forwarding-plane isolation |

---

## Flashcards

{% include flashcards.html decks="g3" %}

## Check yourself

<details markdown="block">
<summary>1. Why must the network learn a user's identity before authenticating them, and how does SUCI resolve the tension?</summary>

The home network needs the identity to look up the user's long-term key K. SUCI sends the SUPI encrypted under the home network's public key, so only the home network learns it; a fake base station sees random ciphertext.
</details>

<details markdown="block">
<summary>2. Why are GTP-U weaknesses suddenly dangerous in 5G?</summary>

GTP has almost no authentication because the core was assumed physically isolated. IP transport, edge sites and virtualisation make GTP interfaces reachable (749K exposed hosts), so forged GTP messages can hijack sessions or cause DoS.
</details>

<details markdown="block">
<summary>3. In the CCS 2025 slicing attack, what mistake does the UPF make?</summary>

It decapsulates the outer GTP header and forwards the inner packet without validating it, so a UE-crafted nested GTP-U packet is delivered into the core.
</details>
