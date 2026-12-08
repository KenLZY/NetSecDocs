---
layout: default
title: "L17 · Blockchain Security"
parent: Routing & Blockchain
nav_order: 2
---

# L17 · Blockchain Network Security
{: .no_toc }

Blockchains depend on the peer-to-peer network underneath them. This lecture covers the blockchain model, the network-layer threats, and three partitioning attacks on Bitcoin: Eclipse, BGP hijacking, and Erebus.
{: .fs-5 .fw-300 }

<details markdown="block">
  <summary>Table of contents</summary>
  {: .text-delta }
1. TOC
{:toc}
</details>

{: .objectives }
> - Explain cryptocurrency (digital currency + cryptography + decentralisation), blockchain structure and consensus.
> - Explain why blockchain security depends on the P2P network layer.
> - List threats in block propagation, transaction propagation and P2P topology.
> - Explain why attackers partition Bitcoin (double spending, 51 % with < 50 % power).
> - Explain the **Eclipse** attack (addrman, vulnerabilities, countermeasures).
> - Explain **Bitcoin hijacking** via BGP.
> - Explain the **Erebus** attack (shadow IPs) and why it is hard to mitigate.
> - Compare the three attacks.

---

## Blockchain overview

**Cryptocurrency** = digital currency (coins, online transactions) + **cryptography** (proof of ownership and transfer, **no double-spending**) + **decentralisation** (no central authority; global transaction database available to everyone).

**Blockchain:** a linked list of blocks. Each header holds the **hash of the previous header** and the **Merkle root** of its transactions, so changing any old transaction changes every later hash.

```mermaid
flowchart LR
  B1["Block N<br/>prev hash · Merkle root<br/>transactions"] --> B2["Block N+1<br/>hash(N header) · Merkle root<br/>transactions"] --> B3["Block N+2<br/>hash(N+1 header) · Merkle root<br/>transactions"]
```
<p class="figcap">Hash pointers chain the blocks; the Merkle root commits to every transaction in a block.</p>

**Consensus:**
- Any node creates transactions: **unconfirmed** (not in a block) → **confirmed** (in a block).
- **Miners** build blocks from unconfirmed transactions; need power: computation (**PoW**) or stake (**PoS**). Reward: new coins + fees.
- Rules: store only valid blocks/transactions (valid block contains proof of work); only one block per height (Bitcoin: **longest chain**) → one chain eventually remains.

**P2P network:** nodes gossip new transactions/blocks, **verifying before forwarding**.

### Why the network layer matters

Three layers: **transactions/scripts → consensus/mining → P2P network**. Each relies on the one below:
- A valid transaction can be rejected if malicious miners **censor** it.
- If the network **splits in two**, the blockchain forks into two versions.

## Network-layer threats

| Area | Challenges |
|:--|:--|
| **Block propagation** | Delays cause **forks** (large blocks, latency, churn; or MITM delaying deliberately). **Selfish mining**: withhold new blocks to gain an edge on the next. No incentive for non-miners to relay → network centralises |
| **Transaction propagation** | **DoS**: flood cheap transactions that every node relays. **Censorship**: miners exclude transactions they dislike or don't relay high-fee ones |
| **P2P topology** | **Peer discovery** (Bitcoin bootstrap nodes run by developers; Ethereum DHT) not fully decentralised. **Mapping the topology** reveals which nodes to target. **Partitioning attacks** split the network: no consensus, users can't transact |

## Partitioning attacks on Bitcoin

Isolate one or more nodes so the attacker can drop, delay, modify or insert any message they see.

**Why:**
- **Double spending:** isolate a merchant. Pay the merchant `A→B: 10`; at the same time pay yourself `A→C: 10` on the main network and get it confirmed. When the partition ends, the main chain wins and the merchant's payment disappears.
- **51 % attack with less:** split 30 % + 30 % of mining power from each other; an attacker with 40 % outpaces each half and its chain becomes the longest.
- Also selfish mining, transaction censorship, …

**Two strategies:**
1. Make the victim connect **only to attacker-controlled peers** (Eclipse, Erebus).
2. Put the attacker **on the path of all the victim's connections** (Bitcoin hijacking).

### How Bitcoin nodes connect

- **8 outgoing** connections chosen from the internal peer database **addrman**; up to **117 incoming** (only full nodes with public IPs). ~8K reachable full nodes.
- **Address propagation:** bootstrap from DNS seeds / hard-coded IPs; **GETADDR → ADDR** (solicited); unsolicited **ADDR** relays; up to **1,000 IPs per ADDR**.
- **addrman:** **New** table (IPs heard in ADDR messages) and **Tried** table (IPs successfully peered), each IP with a timestamp. Bucket chosen from the **/16 group** (→ 4 buckets) and the rest of the IP. **Full bucket:** pick 4 random entries, evict the **oldest**.

## Eclipse attack (Heilman et al., USENIX Security 2015)

**Threat model:** botnet of ~**3,000 IPs**; goal: all the victim's connections go to bots. Assumes Bitcoin ≤ 0.9.3 and a victim with a public IP.

**Steps:**
1. **Fill Tried**: connect to the victim from the botnet.
2. **Fill New**: flood unsolicited ADDR messages (1,000 bot/trash IPs each).
3. **Wait for/cause a victim restart.**
4. **Occupy all 117 incoming slots.**
5. The victim's 8 outgoing peers are picked from New/Tried, which are now full of attacker IPs.

| Vulnerability | Exploit |
|:--|:--|
| **Selection bias** | Peer choice favours **fresher** timestamps; keep refreshing attacker IPs |
| **Try-try-again** | If an attacker IP evicts another attacker IP, resend it until it evicts an honest one |
| **Eviction bias** | Recent timestamps keep attacker IPs from being evicted |
| IP diversity | Only ~3,000 IPs give enough /16 diversity |

**Countermeasures (all adopted in Bitcoin Core, so Eclipse no longer works):** random eviction; **test-before-evict** (keep a reachable old IP); **feeler connections** (periodically test a New IP, move it to Tried if reachable); tables 4× larger (64 → 256 buckets); no direct insertion into Tried, only IPs the node connected to itself.

## Bitcoin hijacking (Apostolaki et al., IEEE S&P 2017)

**Threat model:** a **network attacker (AS/ISP)** that can launch **BGP hijacks**; victim IPs in hijack-able prefixes (shorter than /24, so a more specific /24 wins).

```mermaid
flowchart LR
  subgraph L["Left side"]
    N1["Bitcoin nodes"]
  end
  subgraph R["Right side"]
    N2["Bitcoin nodes"]
  end
  N1 -- "traffic to right side's prefixes" --> ATT["Attacker AS<br/>(BGP hijack of<br/>more specific prefixes)"]
  ATT -. "drops Bitcoin traffic" .-x N2
```
<p class="figcap">Traffic between the halves now crosses the attacker, who drops it, creating a partition.</p>

- Some connections can't be intercepted: nodes in the same AS; miners in the same mining pool.
- **Effectiveness:** 93 % of Bitcoin node IPs are in prefixes shorter than /24; hijacking **< 100 prefixes** isolates up to **47 % of mining power**. Large ISPs can do it. Real hijacks happen, **but are quickly detected** (visible BGP anomaly).

## Erebus attack (Tran et al., IEEE S&P 2020)

**Threat model:** network attacker (ISP) aiming, like Eclipse, to own all victim connections; victim has a public IP and runs the **latest Bitcoin with Eclipse countermeasures**.

{: .key }
> **Shadow IPs:** valid IP addresses whose **victim → IP route passes through the attacker AS**. The attacker can **spoof whole TCP connections** with the victim on their behalf, so it virtually controls them. **No BGP hijack, nothing visible in routing.**

- Millions of shadow IPs are available (when attackers are top-100 ASes), **geographically spread** → look normal even to cautious nodes.
- **Dominate New:** advertise shadow IPs at high rate (e.g. 10× the normal insert rate) so they replace legitimate ones (IPs unheard for 30 days are deleted). Shadow IPs dominate reachable IPs after ~30 days.
- **Dominate Tried:** wait for **trickle-down**: feeler connections move one IP New → Tried every ~2 min; reachable honest IPs can't be evicted (test-before-evict), so it is slow.
- Low-rate (≈ **520 bit/s**, 2 IP/s) for **5–6 weeks**; all 8 outgoing connections occupied after ~40 days.

**Who can do it:** all **Tier-1** networks (AT&T, CenturyLink, NTT: any node), many large **Tier-2** (SingTel, China Telecom: most nodes), **nation states** controlling their ISPs.

**Impact:** works on Bitcoin Core 0.18.1; any public node is a target. **No bug is exploited, only Internet routing**, so complete mitigation is hard; proposed deterrents don't fully solve it. 34 of the top-100 cryptocurrencies are potentially vulnerable.

## Comparing the three attacks

| | **Eclipse** | **Bitcoin hijacking** | **Erebus** |
|:--|:--|:--|:--|
| Attacker | Botnet (~3K IPs) | AS/ISP with BGP hijack | AS/ISP on the victim's paths |
| Strategy | Victim connects only to attacker peers | Attacker on path of all connections | Victim connects only to (shadow) attacker peers |
| Exploits | addrman bugs | BGP insecurity | Routing paths, no bug |
| Detectable? | Patched | **Yes**, visible BGP anomaly | **Hard**: no routing anomaly |
| Speed | Fills tables, then needs a victim restart | Immediate | 5–6 weeks |
| Status | Fixed in Bitcoin Core | Works, but quickly detected | Hard to mitigate (deterrence only) |

---

## Flashcards

{% include flashcards.html decks="l17" %}

## Check yourself

<details markdown="block">
<summary>1. Explain how partitioning a merchant enables double spending.</summary>

The isolated merchant sees only the attacker's view: it accepts A→B while the rest of the network confirms a conflicting A→C. When the partition ends, the main chain (with A→C) is longer, so the merchant's transaction is discarded after goods were delivered.
</details>

<details markdown="block">
<summary>2. Why does a 40 % miner beat the network if it is split 30/30?</summary>

Each partition builds its own chain with 30 % of the hash power; the attacker's 40 % produces blocks faster than either, so its chain becomes the longest.
</details>

<details markdown="block">
<summary>3. Name three Eclipse countermeasures and the vulnerability each fixes.</summary>

Random eviction (eviction bias); test-before-evict (try-try-again replacing honest IPs); feeler connections / no direct Tried insertion (Tried filled by unverified incoming peers). Larger tables also raise the cost.
</details>

<details markdown="block">
<summary>4. Why is Erebus stealthier than Bitcoin hijacking?</summary>

Bitcoin hijacking needs BGP announcements that change routes and are visible. Erebus uses IPs whose routes already pass through the attacker, so it only spoofs connections on existing paths; nothing changes in global routing.
</details>

<details markdown="block">
<summary>5. Why does Erebus take weeks?</summary>

Test-before-evict and feeler connections mean shadow IPs move from New to Tried only slowly (about one IP every two minutes), and reachable honest Tried entries can't be evicted, so the attacker must wait for honest IPs to age out.
</details>
