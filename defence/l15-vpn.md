---
layout: default
title: "L15 · VPN & Anti-censorship"
parent: Defences & Privacy
nav_order: 2
---

# L15 · VPN, IPsec & Anti-censorship
{: .no_toc }

Building a private network over the Internet with IP tunnels (TLS/SSL VPNs with TUN/TAP, and IPsec with IKE, AH, ESP), using VPNs to bypass firewalls, and why making circumvention traffic unobservable is so hard.
{: .fs-5 .fw-300 }

<details markdown="block">
  <summary>Table of contents</summary>
  {: .text-delta }
1. TOC
{:toc}
</details>

{: .objectives }
> - State what a VPN guarantees and how it differs from an SSH tunnel.
> - Explain IP tunnelling and compare TLS/SSL tunnelling with IPsec tunnelling.
> - Explain TUN vs TAP interfaces and how routing sends packets into the tunnel.
> - Describe IPsec: IKE (STS), AH, ESP, Security Associations, transport vs tunnel mode, and what each protects.
> - Explain how a VPN evades a firewall.
> - List the desired properties of anti-censorship systems; explain parrot systems, why imitation fails, and FreeWave.

---

## Why VPNs

- A **private network** is meant for internal use. Opening it to outsiders widens the attack surface, especially when internal resources still **authorise by IP address**.
- A **VPN** creates a secure private network over a public one and guarantees: **user authenticated**, **content protected**, **integrity preserved**.
- Typical setup: remote **Client** → **VPN server** (authenticates the client) → machine **V** on the private network, via an **IP tunnel**.

| | SSH tunnel | VPN |
|:--|:--|:--|
| Built on | **TCP** (one port forward per connection) | **IP** tunnel |
| Protects | TCP payload only | Whole IP packets, **including IP headers**, for all traffic |

## IP tunnelling

The packet that must be protected (to/from the private network) is carried **as the payload** of another packet travelling between the two tunnel ends across the Internet.

| | **TLS/SSL tunnelling** | **IPsec tunnelling** |
|:--|:--|:--|
| Where | **Application level**, outside the kernel | IP layer (kernel) |
| How | Put each VPN-bound IP packet inside a TCP/UDP payload; protect with TLS; the other end extracts it | IPsec **tunnel mode**: encapsulate the original IP packet in a new IP packet |
| Example | OpenVPN | IPsec VPN |

## TLS/SSL VPN internals

### TUN/TAP virtual interfaces

| Interface | Layer | Use |
|:--|:--|:--|
| **TUN** | Layer 3 (IP) | IP tunnels (VPNs) |
| **TAP** | Layer 2 (Ethernet) | Non-IP traffic; virtual NICs for guest VMs on a host's physical interface |

Packets **sent to** a TUN/TAP interface are **delivered to a user-space program** (the VPN client), which can read and write them like a file.

### Routing into the tunnel

```bash
# send private-network traffic into the tunnel; everything else goes out normally
ip route add 10.0.8.0/24 dev tun0
```

```mermaid
flowchart LR
  APP["App sends to<br/>10.0.8.5"] --> RT{"Routing table"}
  RT -- "10.0.8.0/24" --> TUN["tun0"]
  RT -- "other" --> ETH["eth0 (normal)"]
  TUN --> VC["VPN client<br/>(user space)"]
  VC -- "encrypt + MAC,<br/>send over TLS" --> VS["VPN server"]
  VS -- "decrypt, verify,<br/>write to its TUN" --> V["Host V on<br/>private network"]
```
<p class="figcap">The tunnel is just a TLS connection whose payloads happen to be IP packets.</p>

- **Send:** read an IP packet from TUN → encrypt + MAC → send as payload to the other end.
- **Receive:** get payload → decrypt + verify → write the IP packet to TUN.

## IPsec

Works at the **IP layer**; three protocols:

| Protocol | Provides |
|:--|:--|
| **IKE** (Internet Key Exchange) | Mutual authentication and key establishment using **Station-to-Station (STS)** Diffie–Hellman; sets up the SA |
| **AH** (Authentication Header) | **Integrity** (including the **immutable part of the IP header**); no confidentiality |
| **ESP** (Encapsulating Security Payload) | **Confidentiality**, optionally integrity |

Order: run IKE first, then protect traffic with AH, ESP, or both (**ESP then AH**).

### Station-to-Station protocol

```mermaid
sequenceDiagram
  participant A as Alice (a, cert_A)
  participant B as Bob (b, cert_B)
  A->>B: T1 = g^a mod p
  B->>A: T2 = g^b mod p, E(k, sig_B(T2, T1)), cert_B
  A->>B: E(k, sig_A(T1, T2)), cert_A
  Note over A,B: k = g^ab, signatures bind DH values to identities
```
<p class="figcap">STS = Diffie–Hellman + signatures over both DH values, which defeats the DH man-in-the-middle.</p>

### Security Association (SA)

Parameters agreed between sender and receiver: ESP info (key, cipher), AH info (key, MAC algorithm), **lifetime**, **sequence number** (anti-replay). Identified by **SPI** (Security Parameter Index) + **destination IP** + **protocol** (AH or ESP).

### Transport vs tunnel mode

| Mode | Protects | Typical use |
|:--|:--|:--|
| **Transport** | Upper layers (transport header + payload); original IP header kept | Host-to-host |
| **Tunnel** | The **entire original IP packet**, including its header; a **new IP header** (gateway → gateway) is added | Gateway-to-gateway VPN between sites |

{% include fig.html src="l15-ipsec-modes.svg" caption="Packet layouts. ESP encrypts from the TCP header (or inner IP header in tunnel mode) to the ESP trailer; ESP's tag authenticates from the ESP header to the trailer; AH also covers the immutable IP header fields." %}

In tunnel mode between Server A and Server B, Internet routers only see `src = Server A, dst = Server B`; the real `PC_A → PC_B` addresses are encrypted inside.

## Bypassing a firewall with a VPN

The client routes Facebook-bound packets into `tun0` → the VPN server (outside) releases them to the Internet → replies return to the VPN server → sent back through the tunnel. The firewall only sees encrypted traffic to the VPN server.

## Anti-censorship

Repressive regimes censor with **IP filtering, DNS monitoring, deep packet inspection (DPI)**. Circumvention must get users to blocked destinations (e.g. Tor relays).

**Desired properties:** **unobservability**, **unblockability**, **plausible deniability**, deployment feasibility, scalability.

| Approach | Problem |
|:--|:--|
| VPN | Censor can **enumerate** VPN servers and block them; DPI recognises VPN protocols |
| **Tor bridges** (relays not in the public directory) | Censor can still enumerate them |
| **Parrot systems**: imitate a popular protocol (**SkypeMorph**, **StegoTorus**, CensorSpoofer; CCS'12) | Idea: hard to distinguish (unobservable) and blocking causes collateral damage (unblockable). But see below |

### Why imitation fails

- **SkypeMorph** shapes Tor traffic to look like Skype video, but real Skype's TCP **control channel** reacts when bandwidth changes, and SkypeMorph doesn't implement it. Real protocols also react to **drops, reordering and delay** in specific ways.
- **StegoTorus** (a SOCKS proxy for Tor, chopping traffic over several HTTP/Skype/Ventrilo connections): **dependencies between links** — drop packets on one connection and the others immediately slow down.

{: .key }
> Unobservability by imitation is very hard. **Partial imitation is worse than none**, and detecting it is often easier than traffic analysis on Tor itself.

### Run the real protocol instead: FreeWave (NDSS'13)

Tunnel IP over **real VoIP** (Skype): encode data into audio with a **dial-up modem** technique. VoIP is widely used (blocking = collateral damage) and encrypted.

Still observable (**Cover Your ACKs**, CCS'13):
- **Differential error tolerance:** Skype tolerates ~5 % loss unnoticed, but small loss wrecks a data stream → a censor drops a few packets and watches.
- **Different packet-length distributions** from real speech.

---

## Flashcards

{% include flashcards.html decks="l15" %}

## Check yourself

<details markdown="block">
<summary>1. Why can a VPN protect against attacks on internal services that authorise by IP address, while an SSH port-forward is narrower?</summary>

A VPN carries whole IP packets for all traffic between authenticated endpoints, so only authenticated users get addresses on the private network. An SSH forward covers one TCP port to one destination.
</details>

<details markdown="block">
<summary>2. What does AH protect that ESP (in transport mode) doesn't, and what does ESP give that AH doesn't?</summary>

AH's integrity covers the immutable fields of the outer IP header; ESP's tag doesn't. ESP gives confidentiality (encryption); AH gives none.
</details>

<details markdown="block">
<summary>3. Which IPsec mode hides the real source and destination hosts, and how?</summary>

Tunnel mode: the original IP packet, header included, is encrypted inside ESP, and a new outer header carries only the gateways' addresses.
</details>

<details markdown="block">
<summary>4. What do the signatures add in STS compared with plain DH?</summary>

Each side signs both DH values with its certified key, binding the exchange to identities. A MITM can't substitute its own DH values without forging a signature, so mutual authentication is achieved.
</details>

<details markdown="block">
<summary>5. Why did SkypeMorph fail to be unobservable?</summary>

It mimicked Skype's traffic shape but not its behaviour: real Skype changes its TCP control-channel traffic when bandwidth changes and reacts in characteristic ways to loss and delay. A censor can probe and compare.
</details>
