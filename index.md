---
layout: home
title: Home
nav_order: 1
permalink: /
---

# 50.020 Network Security
{: .fs-8 }

Exam-focused revision notes for SUTD 50.020 (2026 Term 7): from ARP spoofing and TCP hijacking, through DNS poisoning, web attacks, PKI and TLS, to BGP hijacks, Tor, blockchain partitioning and Wi-Fi.
{: .fs-5 .fw-300 }

[Start reading](foundations/l01-introduction){: .btn .btn-primary .fs-5 .mb-4 .mb-md-0 .mr-2 }
[Cheat sheet](cheat-sheet){: .btn .fs-5 .mb-4 .mb-md-0 .mr-2 }
[Exam guide](exam-guide){: .btn .fs-5 .mb-4 .mb-md-0 }

---

{: .exam }
> **Final exam: Fri 18 Dec 2026, 9–11 am.** Closed book, two A4 cheat sheets (both sides), no devices. 40 pts MCQ (all lectures + guest lectures), 60 pts short/long answers on **TCP/IP, DNS, BGP, Web security and Blockchain**. See the [exam guide](exam-guide).

## About these notes

Each lecture page condenses the slides into:

- **Learning objectives** at the top.
- **Exam-focused notes**: short bullets, comparison tables, attack walkthroughs.
- **Diagrams**: sequence diagrams for protocols and attacks, plus figures for header layouts and probabilities.
- **Flashcards**: a deck per lecture, and a combined deck on each section page.
- **Check yourself** questions with collapsible answers.

Use the **☾ Dark** button at the top right to switch theme.

## Lecture map

| # | Topic | Section | Long answers? |
|:--|:------|:--------|:--|
| L1 | [Introduction, ethics & trust](foundations/l01-introduction) | Foundations | |
| L2 | [Crypto refresher](foundations/l02-crypto-refresher) | Foundations | |
| L3 | [Network model & ARP spoofing](tcpip/l03-osi-arp) | TCP/IP Security | ✓ |
| L4 | [Packet sniffing & spoofing](tcpip/l04-sniffing-spoofing) | TCP/IP Security | ✓ |
| L5 | [IP, ICMP & TCP](tcpip/l05-tcp-ip) | TCP/IP Security | ✓ |
| L6 | [TCP/IP attacks](tcpip/l06-tcp-attacks) | TCP/IP Security | ✓ |
| L7 | [DNS hierarchy & attacks](dns/l07-dns-attacks) | DNS Security | ✓ |
| L8 | [Kaminsky, DNSSEC & DNS privacy](dns/l08-dns-security) | DNS Security | ✓ |
| L9 | [SOP, CORS & CSRF](web/l09-sop-cors-csrf) | Web Security | ✓ |
| L10 | [Cross-site scripting](web/l10-xss) | Web Security | ✓ |
| L11 | [PKI security](pki-tls/l11-pki) | PKI & TLS | |
| L12 | [TLS & HTTPS](pki-tls/l12-tls-https) | PKI & TLS | |
| L13 | [Firewalls](defence/l13-firewall) | Defences & Privacy | |
| L14 | [Internet routing (BGP)](routing-blockchain/l14-bgp) | Routing & Blockchain | ✓ |
| L15 | [VPN, IPsec & anti-censorship](defence/l15-vpn) | Defences & Privacy | |
| L16 | [Anonymous communication](defence/l16-anonymity) | Defences & Privacy | |
| L17 | [Blockchain network security](routing-blockchain/l17-blockchain) | Routing & Blockchain | ✓ |
| L18 | [Wireless security](wireless/l18-wireless) | Wireless & 5G | |
| Guest | [CPS anomaly detection (iTrust)](guest/g1-cps-anomaly-detection) | Guest Lectures | MCQ only |
| Guest | [Honeypots](guest/g2-honeypots) | Guest Lectures | MCQ only |
| Guest | [5G security](wireless/g3-5g-security) | Wireless & 5G | MCQ only |

Lecture numbers follow the slide file names (some slide title pages are numbered differently).

## By the end of the module you should be able to

- Explain common attacks and countermeasures at each layer of a networked system.
- Model the attacker (on-path, same LAN, off-path, ISP, malware) and the trust assumptions of each defence.
- Apply layered defences (firewalls, IDS, VPN, TLS, DNSSEC, RPKI) to a network design and evaluate an existing design.
