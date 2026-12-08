---
layout: default
title: "L5 · IP, ICMP & TCP"
parent: TCP/IP Security
nav_order: 3
---

# L5 · IP, ICMP & TCP
{: .no_toc }

How IP and TCP work, where IP is weak (no authentication, no integrity, no rate limit), ICMP attacks, amplification DDoS and its defences, and the TCP handshake that L6 attacks.
{: .fs-5 .fw-300 }

<details markdown="block">
  <summary>Table of contents</summary>
  {: .text-delta }
1. TOC
{:toc}
</details>

{: .objectives }
> - Describe IP's service model, addressing (private, loopback, multicast, broadcast) and header.
> - Explain routing tables and NAT.
> - List IP's four vulnerabilities and why IP-address-based authentication fails.
> - Explain ping, traceroute, ping of death and the smurf attack.
> - Explain amplification DDoS, why it is hard to mitigate, and commercial/collaborative defences.
> - Describe the TCP header, 3-way handshake, half-open connections and the TCB queue, teardown, and port ranges.

---

## Internet Protocol

- **End-to-end**, **connectionless** (each packet independent), **unreliable** (best effort: packets may be lost, reordered, corrupted, duplicated; no ACKs).
- Carries TCP/UDP; carried inside link-layer frames.

### Addresses

| Kind | Range | Meaning |
|:--|:--|:--|
| Private | `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16` | Not routed outside a LAN |
| Loopback | `127.0.0.0/8` | Local host |
| Multicast | `224.0.0.0/4` | Group delivery |
| Broadcast | e.g. `128.148.32.255` | All hosts on the subnet (smurf leverage) |

IPv4 = 32 bits, IPv6 = 128 bits. **ICANN** allocates address space and manages TLDs.

{% include fig.html src="l05-ip-header.svg" caption="IPv4 header. TTL (≤ 255) and checksum change at every router; nothing protects the source address." %}

### Routing and NAT

- A **router** joins networks at the network layer and forwards on the **destination** address using a **routing table** (address ranges → interface/next-hop gateway).
- **NAT** lets a private network share public addresses: the router rewrites `s=192.168.10.237` to its public address on the way out, and maps replies back. Saves IPv4 space.

## IP vulnerabilities

| Weakness | Consequence |
|:--|:--|
| **No encryption** | Any router on the path can eavesdrop |
| **No integrity check** | Header and payload can be modified en route → forgery, redirection, MITM |
| **No source authentication** | Source IP can be spoofed; hard to trace attacks |
| **No bandwidth constraint** | Flood the network (DoS); broadcast addresses amplify |

{: .warning }
> **Never authenticate by IP address.** r-utilities (`rlogin`, `rsh`, `rcp`) trusted hosts by IP: if the server trusts admin machine A, attacker B spoofing A's address may log in. (Over TCP this also needs the right sequence numbers, see L6.)

## ICMP

Network-layer protocol for testing, debugging and errors, one message per IP packet (43 types).

| Tool / attack | How it works |
|:--|:--|
| **Ping** | Echo request (**type 8**) / echo reply (**type 0**); RTT and loss stats |
| **Traceroute** | Send with TTL = 1, 2, 3 …; each router that drops a packet returns **time exceeded (type 11)**, revealing the path |
| **Ping of death** | Oversized ping (> 65,535 bytes) sent as IP fragments; reassembly overflowed buffers and crashed OSes |
| **Smurf attack** | Echo request to a **broadcast address** with the **victim's spoofed source IP** → every host replies to the victim |

```mermaid
flowchart LR
  ATT["Attacker"] -- "echo request<br/>src = victim, dst = broadcast" --> NET["Amplifying<br/>network"]
  NET -- "echo reply" --> V["Victim"]
  NET -- "echo reply" --> V
  NET -- "echo reply" --> V
```
<p class="figcap">Smurf: one spoofed request, many replies to the victim.</p>

## DoS and amplification DDoS

- **DoS:** flood a service so it slows down or crashes. Usually a **botnet** of zombies; IP spoofing hides the attacker and scatters return traffic.
- **Amplification:** bots send small requests with the **victim's spoofed IP** to open **DNS resolvers / NTP servers**, which send much larger responses to the victim. Amplification factor 10s–1000s×; attacks of 100s Gbps to Tbps (Mirai used 100K+ IoT bots).

```mermaid
flowchart LR
  B["IP-spoofed bots<br/>src = victim"] -- "small requests" --> AMP["Amplifiers<br/>open DNS / NTP"]
  AMP -- "large responses<br/>×10 to ×1000" --> T["Target network"]
```
<p class="figcap">Amplification turns modest bot bandwidth into a flood on the target.</p>

### Why it is hard to stop

| Idea | Problem |
|:--|:--|
| Prevent IP spoofing | Useless unless ~100 % of networks do it |
| Fix/remove amplifiers | Distributed, owned by third parties, no incentive |
| Block the protocol at the destination | Collateral damage to legitimate traffic |

**Defences used in practice:** cloud **traffic scrubbing** (e.g. Akamai) and **CDNs**: work, but are costly (market concentration) and raise security issues (TLS keys and sensitive data on replicas). **Collaborative defence** between ISPs (IETF channel standard): attacks exceed any single ISP's capacity, but ISPs are competitors.

## TCP

Transport layer, on top of IP; **reliable, ordered** byte stream between applications (UDP: lightweight, no reliability or ordering).

{% include fig.html src="l05-tcp-header.svg" caption="TCP header. Ports, sequence and acknowledgement numbers are what spoofing attacks must match." %}

| Field | Notes |
|:--|:--|
| Sequence number (32) | Number of the first byte in this segment; the **ISN** if SYN is set |
| Ack number (32) | Next sequence number expected (valid if ACK set) |
| Header length (4) | In 32-bit words (× 4 for bytes) |
| Flags | SYN, FIN, ACK, RST, PSH, URG |
| Window (16) | Bytes the sender will accept (flow control) |
| Checksum | Over part of the IP header + TCP header + data |
| Urgent pointer | End of urgent data (delivered immediately) |

### 3-way handshake

```mermaid
sequenceDiagram
  participant C as Client
  participant S as Server
  C->>S: SYN, seq = x (random)
  Note right of S: store TCB in half-open queue (SYN_RECV)
  S->>C: SYN-ACK, seq = y (random), ack = x+1
  C->>S: ACK, seq = x+1, ack = y+1
  Note right of S: move TCB out of queue (ESTABLISHED)
```
<p class="figcap">The server keeps a half-open TCB until the final ACK arrives; if it never comes, the SYN-ACK is resent and the TCB eventually discarded.</p>

- **TCB** (Transmission Control Block) stores the connection state. Before the ACK it sits in the **half-open queue** → target of SYN flooding (L6).
- Teardown: **4-way** FIN / ACK / FIN / ACK. **RST** aborts immediately (target of RST attack).

### Ports

| Range | Use |
|:--|:--|
| 0–1023 | Well-known: 20/21 FTP, **22 SSH**, **23 Telnet**, 25 SMTP, **53 DNS**, **80 HTTP**, 110 POP3, 123 NTP, 143 IMAP, **443 HTTPS**, 631 IPP |
| 1024–49151 | Registered/user ports (servers) |
| 49152–65535 | Dynamic/private (client ephemeral ports) |

---

## Flashcards

{% include flashcards.html decks="l05" %}

## Check yourself

<details markdown="block">
<summary>1. Why does a smurf attack need source spoofing, and what does the broadcast address add?</summary>

Spoofing the victim's address makes the replies go to the victim instead of the attacker. The broadcast address makes every host on the subnet reply, amplifying one request into many replies.
</details>

<details markdown="block">
<summary>2. Why are DNS and NTP servers popular amplifiers?</summary>

They answer unauthenticated UDP queries (no handshake, so spoofed sources are accepted), and some queries produce responses far larger than the request. Many are openly reachable on the Internet.
</details>

<details markdown="block">
<summary>3. Give three reasons amplification DDoS is hard to mitigate.</summary>

Anti-spoofing needs near-universal deployment; amplifiers belong to third parties with no incentive to fix them; blocking the protocol at the victim harms legitimate users.
</details>

<details markdown="block">
<summary>4. How does traceroute discover routers?</summary>

It sends probes with TTL 1, 2, 3, …; the router where TTL reaches 0 drops the packet and returns ICMP time exceeded (type 11), revealing its address.
</details>

<details markdown="block">
<summary>5. What is a half-open connection and where is it stored?</summary>

A connection where the server has received SYN and sent SYN-ACK but not yet received the final ACK. Its TCB sits in the half-open (SYN) queue.
</details>
