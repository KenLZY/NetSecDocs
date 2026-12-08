---
layout: default
title: "L8 · DNS Security & Privacy"
parent: DNS Security
nav_order: 2
---

# L8 · Kaminsky, DNSSEC & DNS Privacy
{: .no_toc }

The Kaminsky attack that removed the cache-wait limit, attacks from malicious name servers and the bailiwick rule, the two defences against poisoning (DNSSEC and TLS), and encrypted DNS (DoT, DoH) with its policy fallout.
{: .fs-5 .fw-300 }

<details markdown="block">
  <summary>Table of contents</summary>
  {: .text-delta }
1. TOC
{:toc}
</details>

{: .objectives }
> - Explain the Kaminsky attack: random names and a forged **Authority** section; and why source-port randomisation was the fix.
> - Explain how a malicious authoritative server abuses the Authority/Additional sections, and the **bailiwick rule**.
> - Explain how DNSSEC works, its technical difficulties (signing cost, denial of existence) and deployment problems.
> - Compare DNSSEC and TLS as defences against poisoning (different chains of trust).
> - Explain DNS privacy threats and DoT/DoH, their challenges, and the shift of power to global resolvers.

---

## The Kaminsky attack (2008)

**Problem with plain flooding:** after one failed race the real answer is cached; wait a TTL.

**Kaminsky's idea:**
1. Ask about a **different, non-existent name each time** (`abcd1.example.com`, `abcd2.example.com`, …). It is never cached, so the local server always sends a **new query** and the attacker gets a fresh race.
2. Put the payload in the **Authority section**: "the name server for `example.com` is `ns.attacker32.com`" (plus its IP in Additional). The answer for the random name does not matter.
3. If one forged reply wins, the resolver caches the **attacker's NS for the whole domain**. All future queries for `*.example.com` go to the attacker.

```mermaid
sequenceDiagram
  participant Att as Attacker
  participant L as Local DNS server
  participant NS as Real example.com NS
  Att->>L: query: xyz123.example.com?
  L->>NS: query xyz123.example.com (ID = ?)
  Att->>L: flood forged replies, guessed IDs: Authority = example.com NS is ns.attacker32.com
  NS-->>L: genuine NXDOMAIN (if it arrives first, try a new name)
  Note over L: if a forged ID matches: cache attacker NS for example.com
```
<p class="figcap">A new random name per attempt means the cache never blocks the next try; the Authority section carries the poison.</p>

{: .key }
> Variant: query a random **subdomain** of the target (`xyz12.google.com`) and forge the Authority/Additional records for it. Unlimited attempts, and the poisoned NS record is **in-bailiwick**, so the bailiwick rule doesn't stop it.

**Fix (2008):** randomise the **UDP source port** (16 bits) too. The attacker must match ID **and** port: $$2^{16}\times 2^{16} = 2^{32}$$ possibilities.

The forged packet must also get the **IP/UDP headers** right: source IP = the real NS, destination = local server, destination port = the query's source port, source port 53.

## Attacks from a malicious DNS server

When a user visits `attacker32.com`, the query reaches the attacker's **authoritative** server. Besides the answer it can stuff the Authority and Additional sections.

| Forged data | Example | Handling |
|:--|:--|:--|
| Additional: IP for an **out-of-zone** name | `www.facebook.com A 1.2.3.4` | **Discarded** (bailiwick rule) |
| Authority: NS for **own zone** | `attacker32.com NS ns.attacker32.com` | Allowed |
| Authority: NS for **another zone** | `example.com NS ns.attacker32.com` | **Discarded** (out of zone) |
| Authority: own zone's NS points to **out-of-zone host** | `attacker32.com NS www.example.net` | Allowed, but the resolver looks up `www.example.net`'s IP **itself**, ignoring Additional data |

{: .key }
> **Bailiwick rule** (BIND, 1993): a server may only provide records for domains **within its own authority**. Records outside its zone are discarded.

## Defence 1: DNSSEC

- Extensions that give **authentication and integrity** to DNS data: every answer from a signed zone carries a **digital signature**.
- Resolvers verify signatures along a **chain of trust** from the root: each parent zone vouches for its child's key.
- **Stops local and remote cache poisoning**: forged data fails signature checking.

```mermaid
flowchart TB
  R["Root zone<br/>(trust anchor key)"] -- "signs .com key" --> C[".com zone"]
  C -- "signs example.com key" --> E["example.com zone"]
  E -- "signs records" --> RR["www.example.com A 93.184.x.x<br/>+ signature"]
  RES["Validating resolver"] -. "verifies chain from root" .-> RR
```
<p class="figcap">DNSSEC's chain of trust follows the DNS hierarchy.</p>

### Technical difficulties

| Problem | Solution and side effect |
|:--|:--|
| **Efficiency**: public-key signing per request is expensive | **Pre-signed** responses for every valid name in the zone |
| **Denial of existence**: can't pre-sign "not found" for every possible name | Sign **ranges** between existing names in canonical order (NSEC) → **zone enumeration** (walk the zone). RFC 5155 (NSEC3): sign ranges of **hashes** with no valid names |

### Deployment

- Root signed July 2010; `.com` March 2011; Comcast all-DNSSEC January 2012.
- Should a zone admin enable it? Lian et al. (2013, 529,294 clients): < 3 % of clients failed to load resources from domains with **broken** signatures, meaning most resolvers did not validate.
- **Why DNSSEC fails in practice:** large responses trigger **TCP fallback**, which some networks filter; some users/browsers **ignore** validation failures (usability vs security).

## Defence 2: TLS/SSL

After getting an IP for `www.example.net`, the browser makes the server **prove** it is that name: present a CA-signed certificate and prove possession of the private key. A poisoned IP leads to a server that can't do this, so **HTTPS defeats cache poisoning** (for the web).

| | DNSSEC | TLS/SSL |
|:--|:--|:--|
| Technology | Public-key signatures | Public-key signatures |
| Chain of trust | **DNS zone hierarchy** (parent vouches for child) | **PKI**: Certificate Authorities vouch for hosts |
| Protects | The DNS data itself | The connection to the named server |

## DNS confidentiality

- DNS is universal, **unencrypted** and **privacy-sensitive** metadata.
- **Mass surveillance:** NSA's QuantumDNS (2014), MoreCowBell (2015); e.g. 40 % of UK traffic monitored. RFC 7626 covers DNS privacy.
- Observers can do **user tracking** and **behaviour analysis** from queries.

### Encrypted DNS

| Protocol | Details |
|:--|:--|
| **DNS-over-TLS (DoT)** | RFC 7858; TLS session before lookups; **port 853**; supported by OSes and big resolvers. Distinct port → easy to identify/block |
| DNS-over-DTLS | Over UDP; backup proposal, no real implementation |
| **DNS-over-HTTPS (DoH)** | RFC 8484; DNS inside HTTPS (URI template; query in a GET parameter or POST body); **port 443, mixed with web traffic → hard to distinguish or block**; supported by Google, Cloudflare, Firefox, Chrome |

**Challenges:**
- **Performance:** DoH needs an HTTPS handshake (~2–3 RTT). Fix: **reuse** HTTPS sessions → tolerable overhead.
- **Deployment:** bootstrapping from DNS to DoH; driven by browsers and big cloud vendors.
- **Reachability:** DoH widely allowed, except e.g. Google DoH from China (99.9 % failure).

### The battle over DNS

- Historically **local** ISPs/campuses/enterprises ran resolvers (via DHCP) and could **filter** (blocking harmful content, enforcing local policy).
- DoH shifts control to **a few global vendors**, who then see everyone's queries.
- ISPs may try to disrupt DoH (hard: looks like HTTPS); governments lose visibility; **malware uses DoH for C2**.
- Trade-off: **privacy of domain names vs protection of local communities**.

---

## Flashcards

{% include flashcards.html decks="l08" %}

## Check yourself

<details markdown="block">
<summary>1. Explain the two ideas that make the Kaminsky attack better than plain reply flooding.</summary>

(1) Query a different random non-existent name each time, so the answer is never cached and every attempt is a fresh race. (2) Put the poison in the Authority section (the NS for the whole domain), so one success hijacks every name in the domain, not just one record.
</details>

<details markdown="block">
<summary>2. Why did source-port randomisation make Kaminsky impractical, but not impossible?</summary>

The attacker must now guess a 16-bit ID and a 16-bit port, 2³² combinations instead of 2¹⁶: roughly 65,536 times more forged packets per success. It is still a probabilistic race, not a cryptographic fix like DNSSEC.
</details>

<details markdown="block">
<summary>3. A malicious server for attacker32.com returns "example.com NS ns.attacker32.com" in Authority. What does the resolver do and why?</summary>

Discards it: example.com is outside attacker32.com's zone, so the bailiwick rule rejects the record.
</details>

<details markdown="block">
<summary>4. Why does DNSSEC cause zone enumeration, and how does NSEC3 reduce it?</summary>

To prove a name doesn't exist, the server returns a pre-signed record saying "no names between A and B", which reveals the neighbouring names A and B; repeating this walks the whole zone. NSEC3 signs ranges of hashed names instead, so the neighbours are hashes, not names.
</details>

<details markdown="block">
<summary>5. Why is DoH harder for an ISP to block than DoT?</summary>

DoT uses its own port (853) and is easy to identify. DoH runs over port 443 inside HTTPS, mixed with ordinary web traffic to the same providers.
</details>
