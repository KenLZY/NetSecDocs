---
layout: default
title: "L16 · Anonymous Communication"
parent: Defences & Privacy
nav_order: 3
---

# L16 · Anonymous Communication
{: .no_toc }

Hiding who talks to whom: anonymising proxies, Chaum mixes, onion routing and Tor (circuits, directory servers, hidden services), and the traffic-analysis and routing attacks that still deanonymise users.
{: .fs-5 .fw-300 }

<details markdown="block">
  <summary>Table of contents</summary>
  {: .text-delta }
1. TOC
{:toc}
</details>

{: .objectives }
> - Define anonymity (anonymity set, unlinkability) and why encryption alone doesn't give it.
> - Explain anonymising proxies and their weaknesses.
> - Explain a Chaum mix, anonymous return addresses and mix cascades.
> - Explain onion routing and how Tor makes it low-latency (DH-negotiated symmetric keys, circuits).
> - Explain Tor directory servers and hidden services (introduction and rendezvous points).
> - Explain traffic correlation/confirmation, intersection attacks, RAPTOR routing attacks, malicious exit nodes, and Tor's non-goals.

---

## What anonymity means

- **Anonymity:** not identifiable **within a set of subjects** (the **anonymity set**). You can't be anonymous alone; you hide among others doing similar things.
- **Unlinkability** of action and identity: after observing communication, sender and message are no more related than before.
- Uses: private browsing, whistle-blowers and dissidents, digital cash, e-voting, surveys, censorship-resistant publishing. (Tension with **accountability**.)

**Why the Internet isn't anonymous:** IP headers name source and destination; routers and LAN machines see traffic; routing info is public. **Encryption hides the payload, not the routing information.**

## Anonymising proxy

Client ↔ (secure channel) ↔ **proxy** ↔ destination. The destination sees the proxy's address.

| Concern | Detail |
|:--|:--|
| Honest proxy? | It sees everything: single point of trust and failure |
| **Traffic analysis** | A warden watching both sides (P: Alice→proxy, Q: proxy→ABC clinic) correlates **packet sizes and timing** → Alice talks to the clinic, despite HTTPS |

**Improvement:** a **network** of anonymisers: no single point of failure, packets mixed across many connections; with many users, traffic analysis gets hard.

## Chaum mixes (1981)

Proposed for **anonymous email** (hide the sender). Public-key crypto + a trusted re-mailer (**mix**); public keys serve as persistent pseudonyms. Basic building block of modern systems.

```mermaid
flowchart LR
  A["A"] -- "{r1, {r0, M}pk(B), B}pk(mix)" --> MX(["Mix<br/>decrypt, batch,<br/>reorder"])
  C["C"] -- "{r2, {r3, M'}pk(E), E}pk(mix)" --> MX
  D["D"] -- "{r4, {r5, M''}pk(B), B}pk(mix)" --> MX
  MX -- "{r0, M}pk(B)" --> B["B"]
  MX -- "{r3, M'}pk(E)" --> E["E"]
  MX -- "{r5, M''}pk(B)" --> B
```
<p class="figcap">The adversary sees all senders and all receivers, but can't link an incoming message to an outgoing one. Random values r stop attackers re-encrypting outputs to match inputs.</p>

- **Does the receiver know the sender?** No (unless M says so).
- **Anonymous return address:** A includes $$\{K_1, A\}_{pk(mix)}$$ and a fresh public key $$K_2$$ in M. B replies with $$\{K_1,A\}_{pk(mix)}, \{r_2, M'\}_{K_2}$$; the mix recovers A and $$K_1$$ and forwards $$A, \{\{r_2,M'\}_{K_2}\}_{K_1}$$. Secrecy without authentication.
- **Malicious mix?** Use a **cascade/mixnet**: messages pass through several mixes; **one honest mix is enough** for anonymity.

## Onion routing (Reed, Syverson, Goldschlag 1997)

- Sender picks a **random path** of routers (some may be malicious) and controls its length.
- Message wrapped in layers, one per router, each encrypted with that router's **public key**. Each router peels one layer and learns **only the next hop**.

$$\{R_2, \{R_3, \{R_4, \{B, \{M\}_{pk(B)}\}_{pk(R_4)}\}_{pk(R_3)}\}_{pk(R_2)}\}_{pk(R_1)}$$

**Disadvantage of basic mixnets/onion routing:** public-key operations at every hop are expensive and mixes add delay → **high latency**: fine for email, not for web browsing.

## Tor: second-generation onion routing

Dingledine, Mathewson, Syverson; running since 2003; low-latency; easy client proxy.

- **Circuit setup:** the client extends the circuit **one hop at a time**, negotiating a **symmetric session key** with each onion router via **Diffie–Hellman**. **Unilateral authentication**: Alice authenticates each router, routers don't learn who Alice is.
- **Data:** onions now use only **symmetric** keys $$k_1, k_2, k_3, \ldots$$: fast.

```mermaid
sequenceDiagram
  participant A as Alice (Tor client)
  participant R1 as Guard R1
  participant R2 as Middle R2
  participant R3 as Exit R3
  participant B as Bob (server)
  A->>R1: DH → k1
  A->>R2: via R1: DH → k2
  A->>R3: via R1, R2: DH → k3
  A->>R1: E_k1(E_k2(E_k3(data)))
  R1->>R2: E_k2(E_k3(data))
  R2->>R3: E_k3(data)
  R3->>B: data (plaintext unless TLS)
```
<p class="figcap">Each relay knows only its predecessor and successor; the exit sees the destination but not Alice.</p>

**Features:** many TCP streams share one circuit; **SOCKS** proxy interface (no app changes); relays need **no root or kernel changes**, so anyone can run one. **More participants = bigger anonymity set for everyone.**

### Directory servers

- First-generation OR flooded status in-band: expensive, and open to **partitioning attacks**.
- Tor uses **nine directory servers** listing active routers, addresses, current keys; they control joining to resist **Sybil attacks** (one attacker creating many routers). Their keys ship with Tor.
- Disadvantage: the directory servers become an attack target.

### Hidden services (.onion): responder anonymity

```mermaid
sequenceDiagram
  participant Bob as Hidden server Bob
  participant IP as Introduction point
  participant Dir as Directory server
  participant RP as Rendezvous point
  participant Alice as Client Alice
  Bob->>IP: circuit, ask to be my introduction point
  Bob->>Dir: publish bob.onion + introduction points
  Alice->>Dir: look up bob.onion
  Alice->>RP: circuit, set up rendezvous point
  Alice->>IP: via circuit: "meet me at RP"
  IP->>Bob: forward message
  Bob->>RP: circuit to RP
  Note over Alice,Bob: Alice and Bob talk through RP, each over their own circuit
```
<p class="figcap">All steps run over onion circuits.</p>

**Who knows what:**
- Directory server and introduction points **don't know Bob's IP**; Bob knows the introduction points' IPs.
- Client and Bob both know the IPs of the introduction point and rendezvous point.
- Introduction and rendezvous points **don't know** the IPs of Alice or Bob.

Example: **Silk Road** (darknet market). **Operation Onymous** (FBI + Europol): hundreds of hidden services incl. Silk Road 2.0 shut down; method not announced (possibly replicating CMU research).

## Attacks on Tor

| Attack | How |
|:--|:--|
| **Traffic correlation** (passive) | Watch cells entering the guard and leaving the exit; match timing/volume to pair client and server |
| **Traffic confirmation** (active) | **Mark** a flow (e.g. delays) at one end and look for it at the other |
| Same ISP controls entry and exit | Alice in "Repressistan" posts to a blog hosted there: the state ISP sees both hops → fingerprint and correlate |
| **Intersection** | Even with 50,000 daily users: ISP logs show who was online when "AnoniBob" posted at T1, T2, T3; intersect the sets |
| **RAPTOR** (USENIX Sec 2015) | An AS on both the client→guard and exit→server paths correlates; or **BGP-hijack** the guard's/destination's prefix (more specific /24) to put itself on the path |
| **Malicious exit nodes** | Exits see destination and, without TLS, content; app protocols (BitTorrent) leak the source. 2015 honeypot: fake Bitcoin wallet logins over HTTP through all 1,400 exits; 16 exits tried to log in within a month |

{% include fig.html src="l16-intersection.svg" caption="Intersection attack: only Bob was online at all three posting times." %}

Known countermeasures: **mixing, padding, traffic shaping**. Design trade-off: **anonymity vs latency**.

{: .key }
> **Is Tor broken?** Its stated **non-goals** include side channels, traffic analysis by a global observer, compromised directory servers, malicious relays, hiding **that** you use Tor, and small anonymity sets. Always ask: anonymous **against which attacker**?

---

## Flashcards

{% include flashcards.html decks="l16" %}

## Check yourself

<details markdown="block">
<summary>1. Why doesn't HTTPS to an anonymising proxy stop a warden from learning Alice visits the clinic?</summary>

HTTPS hides content, not timing and size. A warden seeing both the Alice→proxy and proxy→clinic links can correlate the two flows.
</details>

<details markdown="block">
<summary>2. Why does a cascade of mixes tolerate some malicious mixes?</summary>

A single honest mix in the path unlinks its inputs from its outputs; the attacker controlling the other mixes still can't connect sender to receiver.
</details>

<details markdown="block">
<summary>3. Why is Tor much faster than classic onion routing?</summary>

Public-key crypto is used only once per hop to set up a circuit (DH key agreement); data cells use only symmetric encryption, and there is no batching delay as in mixes.
</details>

<details markdown="block">
<summary>4. In a hidden-service connection, which parties know Bob's IP address?</summary>

None: the directory server, introduction point, rendezvous point and client all only see circuits. Bob knows the introduction point's (and rendezvous point's) IP.
</details>

<details markdown="block">
<summary>5. How can an AS that is on neither path still deanonymise a Tor user (RAPTOR)?</summary>

By BGP-hijacking (or intercepting) the prefix of the guard or destination, putting itself on the path, then correlating traffic at both ends.
</details>
