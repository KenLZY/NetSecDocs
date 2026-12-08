---
layout: default
title: Exam Guide
nav_order: 12
permalink: /exam-guide
---

# Final Exam Guide
{: .no_toc }

What the exam covers and how to answer. There were no homework files in the course materials, so this page takes the homework guide's place: a topic checklist for the long-answer section, with links to the notes.
{: .fs-5 .fw-300 }

<details markdown="block">
  <summary>Table of contents</summary>
  {: .text-delta }
1. TOC
{:toc}
</details>

---

## Format

| | |
|:--|:--|
| When | **Friday 18 Dec 2026, 9:00–11:00** (2 hours) |
| Rules | Closed book; **2 × A4 cheat sheets** (both sides, printed or handwritten); **no devices** (no calculator, phone, smartwatch, glasses) |
| Part A | **40 pts MCQ** (20 × 2 pts): all lectures **and** guest lectures (iTrust anomaly detection, honeypots, 5G) |
| Part B | **60 pts short/long answers**: lectures only, on **TCP/IP security, DNS security, BGP security, Web security, Blockchain** |

{: .exam }
> No calculator: practise the arithmetic by hand (birthday bounds, $$n/65536$$, powers of two, tiny RSA examples).

## How to write a long answer about an attack

1. **Attacker model:** where is the attacker? (same LAN, on path, off-path, ISP/AS, malware on the host, victim visits a page.) What can they see or send?
2. **Goal:** DoS, MITM, impersonation, data theft, state change, partition.
3. **Mechanism, step by step:** a numbered list or sequence diagram, naming the exact fields (4-tuple, seq number, query ID, source port, AS path, cookie).
4. **Why it works:** the missing property (no authentication, stateless, linear CRC, cookies always attached, any CA trusted for any domain…).
5. **Defence(s):** and **why each works**, plus **limits** (deployment, privacy, usability).

## Long-answer topic checklist

### TCP/IP security

- [ ] ARP spoofing MITM on a switched LAN; why ARP is poisonable; MAC spoofing ([L3](tcpip/l03-osi-arp))
- [ ] Promiscuous mode, BPF, raw sockets, `IP_HDRINCL`, sniff-then-spoof; endianness exercise ([L4](tcpip/l04-sniffing-spoofing))
- [ ] IP's four weaknesses; smurf; ping of death; amplification DDoS and why mitigation is hard ([L5](tcpip/l05-tcp-ip))
- [ ] SYN flooding and SYN cookies; RST attack fields; SSH vs IPsec; session hijacking + reverse shell; blind vs non-blind spoofing; ISN predictability; seq-number inference ([L6](tcpip/l06-tcp-attacks))

### DNS security

- [ ] Hierarchy, zones, iterative resolution, message sections ([L7](dns/l07-dns-attacks))
- [ ] DoS on root/TLD/provider; anycast
- [ ] Local vs remote cache poisoning; $$n/65536$$
- [ ] Kaminsky attack (random names + Authority section) and port randomisation ([L8](dns/l08-dns-security))
- [ ] Malicious NS and the bailiwick rule
- [ ] DNSSEC (chain of trust, pre-signing, denial of existence, deployment problems) vs TLS
- [ ] DoT vs DoH and the policy debate

### BGP security

- [ ] AS relationships, route selection, export rules ([L14](routing-blockchain/l14-bgp))
- [ ] Prefix hijack (MOAS) vs one-hop hijack; interception condition; YouTube 2008, Twitter 2022
- [ ] RPKI vs BGPsec; partial deployment
- [ ] SCION: limitations addressed, PCBs, opaque fields, comparison with BGPsec

### Web security

- [ ] Origin rules, `document.domain`, CORS simple/preflight/credentialed ([L9](web/l09-sop-cors-csrf))
- [ ] CSRF on GET and POST; Referer, SameSite, secret tokens; why SOP/CORS/HTTPS don't help
- [ ] Reflected vs stored XSS; damage; Elgg attacks bypassing tokens; self-propagating worm (DOM vs link) ([L10](web/l10-xss))
- [ ] Filter vs encode vs CSP (nonce, hash)

### Blockchain

- [ ] Blockchain structure, consensus, why the P2P layer matters ([L17](routing-blockchain/l17-blockchain))
- [ ] Partitioning motivations: double spend, 51 % with less
- [ ] Eclipse: addrman, steps, three vulnerabilities, countermeasures
- [ ] Bitcoin hijacking via BGP; Erebus and shadow IPs; comparison table

## MCQ-only material

Remember the headline facts from [L1–L2](foundations/), [PKI & TLS](pki-tls/), [firewalls, VPN, Tor](defence/), [wireless](wireless/l18-wireless), and the guest lectures: [iTrust](guest/g1-cps-anomaly-detection), [honeypots](guest/g2-honeypots), [5G](wireless/g3-5g-security). The section-page flashcard decks are the quickest drill.

## Making your two A4 sheets

- Start from the [cheat sheet](cheat-sheet): formulas, numbers, ports, the attack → defence matrix.
- Add one **sequence diagram per long-answer attack** (handshake, SYN cookie, Kaminsky, CSRF, BGP hijack, Eclipse).
- Leave room for the "fields an attacker must match" lists: RST/hijack (4-tuple + seq in window), DNS reply (ID + port), BGPsec (signed path incl. next AS).
