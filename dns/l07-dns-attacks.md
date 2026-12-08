---
layout: default
title: "L7 · DNS Attacks"
parent: DNS Security
nav_order: 1
---

# L7 · DNS Hierarchy & Attacks
{: .no_toc }

How names are resolved, then the two attack families: making DNS unavailable (DDoS) and making it lie (spoofing and cache poisoning).
{: .fs-5 .fw-300 }

<details markdown="block">
  <summary>Table of contents</summary>
  {: .text-delta }
1. TOC
{:toc}
</details>

{: .objectives }
> - Describe the DNS hierarchy (root, TLDs, second-level domains), zones vs domains, and authoritative servers.
> - Walk through an iterative query and the DNS message sections.
> - Explain DoS attacks on root, TLD and domain name servers, and why anycast helps.
> - List the attack surfaces for DNS spoofing.
> - Explain local cache poisoning (sniff and race) and remote poisoning (flood replies), with the success probability.

---

## The DNS hierarchy

DNS translates names to IP addresses; it is usually the **first** network service any connection uses.

| Level | Example | Notes |
|:--|:--|:--|
| **Root** `.` | 13 root servers A–M | Know all TLD name servers; start of every resolution |
| **TLD** | `.com`, `.sg`, `.edu` | Types below |
| Second-level | `example.com` | Assigned to organisations |
| Subdomains | `mail.example.com` | |

**TLD types:** infrastructure (`.arpa`), generic gTLD (`.com`, `.net`), sponsored sTLD with eligibility rules (`.edu`, `.gov`, `.mil`, `.travel`, `.jobs`), country-code ccTLD (`.sg`, `.fr`), reserved (`.example`, `.test`, `.localhost`, `.invalid`).

### Zones vs domains

- A **zone** groups contiguous parts of the domain tree under one **management authority**.
- If a domain has no delegated subdomains, zone = domain. Subdomains may be put in the same zone **or** delegated to their own zones.
- Example: `usa.example.com` has subdomains `boston`, `chicago`, `nyc`; one zone holds usa + boston + chicago, another holds nyc.

**Authoritative name server:** publishes a zone's records and gives the original, definitive answers. **Master** (primary) holds the master copy; **slaves** (secondaries) replicate it automatically.

## Resolution

**Local files:**
- `/etc/hosts`: static name → IP entries, checked **before** asking DNS.
- `/etc/resolv.conf`: address of the **local DNS server** (often set by DHCP).

```mermaid
sequenceDiagram
  participant U as User machine
  participant L as Local DNS server
  participant R as Root server
  participant T as .net TLD server
  participant A as example.net NS
  U->>L: www.example.net?
  L->>R: www.example.net?
  R-->>L: ask .net servers (referral)
  L->>T: www.example.net?
  T-->>L: ask example.net NS (referral)
  L->>A: www.example.net?
  A-->>L: answer: IP address
  L-->>U: IP address (and cache it)
```
<p class="figcap">The local DNS server resolves iteratively from the root down, then caches each answer for its TTL.</p>

### DNS message

| Section | Contents |
|:--|:--|
| Header (12 bytes) | **16-bit transaction ID**, flags, counts |
| Question | The name/type asked |
| Answer | Records answering the question |
| Authority | Records pointing to **authoritative name servers** |
| Additional | Extra helpful records (e.g. the NS's IP address) |

A reply is accepted only if its **ID matches** the query's ID (and, after 2008, the UDP port matches). Answers are **cached** with a **TTL**.

## DNS attacks: overview

| Family | Goal |
|:--|:--|
| **DoS** | Local DNS or authoritative servers don't answer → no IP addresses → no communication |
| **Spoofing** | Give the victim a **fraudulent IP** (e.g. the attacker's server instead of the bank's) |

### DoS on the hierarchy

| Target | Difficulty | Why / incidents |
|:--|:--|:--|
| **Root servers** | Hard | 13 highly distributed server farms; TLD NS records cached (~48 h), so an attack must last long |
| **TLD servers** | Easier for small ccTLDs | `.com`/`.gov` are resilient; small ccTLDs can take a country offline |
| **A domain's provider** | Practical | **UltraDNS** 2009 (Amazon, Walmart, 1 h outage); **Dyn** 2016 (IoT botnet; CNN, BBC, PayPal down); **DNSPod** 2009 (aimed at Baofeng; buggy player clients re-queried rapidly after cache expiry and congested China Telecom across 20 provinces) |

**Defences:** **over-provisioning** and **anycast**: the same IP prefix announced via BGP from many locations; each client reaches the nearest instance (used by root DNS).

### DNS spoofing attack surfaces

```mermaid
flowchart LR
  ATT0["Malware with root"] -. "1: edit hosts /<br/>resolv.conf" .-> U["User machine"]
  U -- "query" --> L["Local DNS server<br/>(cache)"]
  L -- "iterative queries" --> AUTH["Root / TLD /<br/>authoritative"]
  ATT1["Attacker on LAN"] -. "2: spoof reply to user<br/>or local cache poisoning" .-> L
  ATT2["Remote attacker"] -. "3: remote cache poisoning" .-> L
  MAL["Malicious NS<br/>(attacker32.com)"] -. "4: forged authority /<br/>additional data" .-> L
```
<p class="figcap">Attack points: the host itself, the LAN, the local server's cache from afar, or a malicious authoritative server (L8).</p>

**Compromised host (root access):** edit `/etc/resolv.conf` to point at a malicious DNS server (control all resolution), or add entries to `/etc/hosts` (e.g. `www.bank32.com` → attacker).

## Local cache poisoning (attacker on the LAN)

The attacker **sniffs** the query, so knows the ID and port, and forges a reply.

- If it can **drop** the query, the real server never answers.
- If it can only **sniff**, it must **win the race**: the forged reply must arrive **before the genuine one**.
- Poisoning the **local DNS server's cache** (rather than one user) affects every client for the TTL.

## Remote cache poisoning (off-path attacker)

The attacker can't see the query, so doesn't know the **16-bit ID**.

1. Trigger the local DNS server to query `www.dbs.com.sg`.
2. **Flood** forged replies with guessed IDs before the real answer arrives.
3. Before 2008 the source port was **fixed**, so only the ID had to be guessed.

{: .formula }
> One race with $$n$$ distinct guessed IDs: $$P = n/65536$$. Example: 256 replies → $$256/65536 = 1/256$$.

**Improvement (BIND flaw):** BIND sent **multiple simultaneous queries** for the same name, each with a random ID. Many outstanding queries × many forged replies → birthday-style odds.

{% include fig.html src="l07-dns-spoof-prob.svg" caption="Chance of poisoning against the number of forged replies, for a 16-bit ID and for ID + randomised source port." %}

{: .warning }
> The catch: **once the genuine answer is cached, the attacker must wait for the TTL to expire** before trying again. The Kaminsky attack (L8) removes this limit.

---

## Flashcards

{% include flashcards.html decks="l07" %}

## Check yourself

<details markdown="block">
<summary>1. Why is attacking the root servers less effective than attacking a DNS provider like Dyn?</summary>

Root servers are many distributed farms, and resolvers cache TLD name-server records for ~48 h, so a short attack has little effect. A provider like Dyn is the authoritative server for many popular domains, and those records have short TTLs, so outages are felt quickly.
</details>

<details markdown="block">
<summary>2. In local cache poisoning, what decides whether the attack works if the attacker can sniff but not drop?</summary>

Whether the forged reply (with the sniffed ID and port) reaches the resolver before the genuine reply. The first matching reply is accepted.
</details>

<details markdown="block">
<summary>3. An off-path attacker sends 1,000 forged replies per race. Estimate the success chance per race with a fixed port, and after port randomisation.</summary>

Fixed port: $$1000/65536 \approx 1.5\%$$. With a random 16-bit port as well: $$1000/2^{32} \approx 2.3\times10^{-7}$$.
</details>

<details markdown="block">
<summary>4. Why does the basic remote flooding attack get only one try per TTL?</summary>

If the genuine answer arrives first it is cached, and the resolver will not query that name again until the TTL expires, so there is nothing to race against.
</details>

<details markdown="block">
<summary>5. How does anycast mitigate DDoS on DNS?</summary>

Many servers share one IP prefix, announced via BGP from many places. Traffic from bots goes to the nearest instance, spreading the load across many sites.
</details>
