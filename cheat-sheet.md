---
layout: default
title: Cheat Sheet
nav_order: 11
permalink: /cheat-sheet
---

# Cheat Sheet
{: .no_toc }

Every formula, number and attack/defence pair from the module on one page, as raw material for your two A4 sheets. Each section links to its lecture.
{: .fs-5 .fw-300 }

<details markdown="block">
  <summary>Table of contents</summary>
  {: .text-delta }
1. TOC
{:toc}
</details>

---

## Formulas and numbers

### Crypto ([L2](foundations/l02-crypto-refresher))

| Item | Formula / value |
|:--|:--|
| Keystream reuse | $$c_1 \oplus c_2 = p_1 \oplus p_2$$ |
| CBC | $$C_j = E_K(P_j \oplus C_{j-1})$$, $$C_0 = IV$$; $$P_j = D_K(C_j) \oplus C_{j-1}$$ |
| CTR | $$C_j = E_K(IV + j - 1) \oplus P_j$$ |
| HMAC | $$H((K\oplus opad) \Vert H((K\oplus ipad) \Vert M))$$ |
| DH | send $$g^a, g^b \bmod p$$; key $$g^{ab}$$ (discrete log) |
| RSA | $$N=pq$$, $$ed \equiv 1 \pmod{(p-1)(q-1)}$$; $$C=M^e$$, $$M=C^d$$, $$\Sigma = M^d$$, verify $$\Sigma^e = M$$ |
| Hash attack costs ($$n$$ bits) | preimage, 2nd preimage ≈ $$2^{n-1}$$; collision ≈ $$2^{n/2}$$ |
| Birthday | 50 %: $$1.17 \cdot 2^{n/2}$$; 90 %: $$2.146 \cdot 2^{n/2}$$; people: ≈ 23 |
| 40-bit hash | 50 %: 1,226,833 hashes; 90 %: 2,250,244 |
| SHA-1 | 160-bit → 80-bit strength; broken at $$2^{63}$$ (2017) |
| Key sizes (2020) | symmetric ~86 bits (use 128); RSA 2048 |

### TCP/IP ([L4](tcpip/l04-sniffing-spoofing)–[L6](tcpip/l06-tcp-attacks))

| Item | Value |
|:--|:--|
| Address sizes | MAC 48, IPv4 32, IPv6 128, port 16, TCP seq 32 bits |
| Private IPv4 | 10/8, 172.16/12, 192.168/16; loopback 127/8; multicast 224/4 |
| Network byte order | Big endian (MSB at lowest address) |
| ICMP types | echo request 8, echo reply 0, time exceeded 11 |
| Port knocking | $$65536^k$$ sequences for $$k$$ knocks |
| SYN cookie | 5-bit time · 3-bit MSS · 24-bit MAC(key; 4-tuple, time) |
| Seq inference | binary search: ≤ 32 probes for $$2^{32}$$ |
| Ports | 20/21 FTP, 22 SSH, 23 Telnet, 25 SMTP, 53 DNS, 80 HTTP, 110 POP3, 123 NTP, 143 IMAP, 443 HTTPS, 853 DoT |
| Port ranges | 0–1023 well-known, 1024–49151 user, 49152–65535 dynamic |

### DNS ([L7](dns/l07-dns-attacks), [L8](dns/l08-dns-security))

| Item | Value |
|:--|:--|
| Transaction ID | 16 bits; one race with $$n$$ replies: $$n/65536$$ (256 → 1/256) |
| After 2008 | ID + random source port: $$2^{32}$$ |
| Root servers | 13 (A–M); TLD NS cached ~48 h |

### BGP / Bitcoin ([L14](routing-blockchain/l14-bgp), [L17](routing-blockchain/l17-blockchain))

| Item | Value |
|:--|:--|
| ASN | 16 bits; 64512–65535 reserved; SUTD 55919 |
| Route selection | local pref → shortest AS path → lowest IGP cost → lowest router ID |
| Bitcoin peers | 8 outgoing, ≤ 117 incoming; ADDR ≤ 1,000 IPs |
| Eclipse | ~3,000 botnet IPs |
| Hijack | < 100 prefixes isolate ≤ 47 % mining power; 93 % of node IPs in prefixes shorter than /24 |
| Erebus | ~520 bit/s, 5–6 weeks; trickle-down 1 IP / 2 min |

### Wireless ([L18](wireless/l18-wireless))

| Item | Value |
|:--|:--|
| WEP | $$C = RC4(IV \Vert K) \oplus (M \Vert CRC(M))$$; IV 24 bits; key 40/104 |
| CRC linearity | $$c(x \oplus y) = c(x) \oplus c(y)$$; $$C' = C \oplus (\Delta, c(\Delta))$$ |
| IV repeat | wrap < 12 h (1500 B @ 5 Mbps); birthday ≈ 5,000 packets |
| WEP cracking | 50K–200K IVs → 200K–800K packets |
| WPA | 128-bit key, 48-bit IV |
| KNOB | 1-byte key → $$2^8 = 256$$; fix ≥ 7 bytes |

## Attack → defence matrix

| Attack | Attacker position | Defence |
|:--|:--|:--|
| ARP spoofing / MITM | Same LAN | Static ARP (unmanageable), IDS detection, switch MAC filtering, encryption |
| MAC spoofing | Same LAN | Block port when unplugged; no duplicate MACs |
| Smurf | Anywhere (spoofing) | Don't answer broadcast pings; ingress filtering |
| Amplification DDoS | Botnet + spoofing | Scrubbing, CDN, anycast, ISP collaboration |
| SYN flood | Anywhere (spoofing) | **SYN cookies** |
| RST / session hijack | On path or same LAN | IPsec (protect TCP header); TLS limits hijack damage |
| Blind spoofing | Off-path | Unpredictable ISNs |
| Seq-number inference | Off-path + local malware | TLS; remove/isolate shared state |
| Local DNS poisoning | Same LAN | DNSSEC; HTTPS |
| Remote DNS poisoning / Kaminsky | Off-path | Source-port randomisation; DNSSEC |
| Malicious NS records | Attacker's own NS | Bailiwick rule |
| DNS surveillance | On path | DoT / DoH |
| CSRF | Victim visits attacker page | Secret tokens; SameSite cookies; Referer check |
| XSS | Stored/reflected input | Filter, encode, **CSP** (nonce/hash) |
| Rogue CA / mis-issued cert | Compromised CA | CT, revocation (CRL, OCSP stapling), notaries |
| Downgrade (FREAK, Logjam, POODLE) | On path | Finished MACs, TLS_FALLBACK_SCSV, remove weak suites |
| Padding oracle / compression | On path | AEAD; no compression |
| SSL stripping | On path | HSTS (+ preload) |
| Prefix hijack | Any AS | RPKI |
| Path manipulation | Any AS | BGPsec (full deployment), SCION |
| Tor correlation | Both ends / ISP | Padding, mixing (non-goal for Tor) |
| Eclipse | Botnet | Random eviction, test-before-evict, feelers |
| Erebus | Large ISP | Hard; deterrence only |
| WEP attacks | In radio range | WPA2/WPA3 |
| KRACK | In range, MITM | Patches; WPA3 |
| KNOB | In range, MITM | ≥ 7-byte key size |

## One-liners worth memorising

- Encryption ≠ integrity (CTR bit flips, CBC IV flips). Use Encrypt-then-MAC or AEAD.
- ARP is link-local: remote attackers can't poison your LAN.
- SSH doesn't stop RST attacks: the TCP header is outside SSH's encryption.
- SOP blocks **reading**, not **sending**: it doesn't stop CSRF. HTTPS doesn't either.
- CSRF tokens fail against XSS: same-origin script reads the token.
- CT detects mis-issuance; it is **not** revocation.
- DNSSEC trust follows the DNS hierarchy; TLS trust follows the CA PKI.
- RPKI stops origin hijacks, not one-hop path forgery.
- Erebus exploits routing, not a bug: no BGP anomaly.
- Wi-Fi encryption stops at the access point.
- Unprotected negotiation → downgrade (FREAK, POODLE, KNOB, KRACK, 5G).
