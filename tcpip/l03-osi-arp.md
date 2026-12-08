---
layout: default
title: "L3 · Network Model & ARP Spoofing"
parent: TCP/IP Security
nav_order: 1
---

# L3 · Network Model, Protocols & ARP Spoofing
{: .no_toc }

Layers, encapsulation and addressing, then the first real attack: poisoning ARP caches to become a man in the middle on a switched LAN.
{: .fs-5 .fw-300 }

<details markdown="block">
  <summary>Table of contents</summary>
  {: .text-delta }
1. TOC
{:toc}
</details>

{: .objectives }
> - Compare circuit switching and packet switching; connectionless and connection-oriented protocols.
> - Name the Internet layers, their addresses and their data units, and place HTTP, DNS, TCP, ICMP, ARP.
> - Explain encapsulation.
> - Explain how switches, MAC addresses and MAC filtering work, and how MAC spoofing defeats filtering.
> - Explain ARP and why it can be poisoned; walk through an ARP-spoofing MITM.

---

## The Internet

- A **network of networks**: interconnected **Autonomous Systems** (ISPs, companies, universities). Each AS does its own interior routing; **BGP** routes between ASes (L14).
- Protocols define the **format and order** of messages and the **actions** taken on sending/receiving.
- Standards: **RFCs**, published by the **IETF**.

### Circuit vs packet switching

| | Circuit switching | Packet switching |
|:--|:--|:--|
| Example | Legacy telephone network | Internet |
| Route | Reserved end-to-end when the call starts, held until it ends | Each packet routed independently, may take different paths |
| Resources | Dedicated, guaranteed, idle if unused | Shared, **best effort** |

### Connectionless vs connection-oriented

- **Connectionless** (UDP): send as soon as data is ready.
- **Connection-oriented** (TCP): set-up → transfer → tear-down; a reliable stream, like a virtual circuit.

## Layers and encapsulation

| Layer | Data unit | Address | Examples |
|:--|:--|:--|:--|
| Application | Message | URL / hostname | HTTP, **DNS**, SMTP, Telnet |
| Transport | **Segment** | **16-bit port** | **TCP**, UDP |
| Network | **Packet** | **32-bit IPv4** / 128-bit IPv6 | IP, **ICMP** |
| Link | **Frame** | **48-bit MAC** | Ethernet, Wi-Fi, **ARP** |
| Physical | Bits | — | Fibre, copper, radio |

The bottom layer must be hardware; higher layers create **logical channels** between peers.

**Encapsulation:** a packet of protocol N1 becomes the payload of a packet of N2; N2's header is derived from N1's information.

```mermaid
flowchart LR
  subgraph F["Link frame"]
    direction LR
    FH["Frame<br/>header"] --- IH["IP<br/>header"] --- TH["TCP/UDP<br/>header"] --- AP["Application<br/>data"] --- FF["Frame<br/>footer"]
  end
```
<p class="figcap">Each layer wraps the one above with its own header (and, at the link layer, a footer).</p>

{: .exam }
> Matching question pattern: HTTP = web (application); ICMP = report problems (network); ARP = IP → MAC lookup (link); TCP = connection-oriented transport; DNS = hostname → IP (application).

## MAC addresses and switches

- **NIC:** connects a host to a network. LANs (Ethernet, Wi-Fi) broadcast frames; a NIC normally keeps only frames for its own MAC. **Promiscuous mode** keeps all of them (sniffing, L4).
- **MAC address:** 48 bits, e.g. `00-1A-92-D4-BF-86`. First 3 octets = **OUI** (vendor, IEEE-assigned; ASUSTek `00-1A-92`), last 3 = vendor-assigned. **Can be changed in software** (needs admin rights).
- **Switch** (link layer): learns which MAC sits behind each port and forwards frames only there. Unknown MACs are broadcast. Switches can be chained into a tree.

### MAC filtering and MAC spoofing

A switch can serve only registered MACs. **MAC spoofing:** learn the target's MAC → set it on the rogue machine → take the target offline. Countermeasures: block the port when the registered machine is unplugged/off; disallow duplicate MACs.

## ARP

ARP maps **IP → MAC** on the local network.

1. Broadcast: `who has <IP1>? tell <IP2>`.
2. The owner of IP1 replies: `<IP1> is at <MAC>`.
3. Reply is **cached** (`arp -a` shows the table).

### Why ARP can be poisoned

- The cache is **updated whenever a reply arrives**, even if no request was sent (**stateless**; requests are not tracked).
- Replies are **not authenticated**; hosts trust each other.
- So an attacker can send **gratuitous ARP replies** with any IP → MAC mapping.
- Static ARP entries fix it but are almost impossible to manage.

### ARP-spoofing MITM

Alice (.10, client) and Bob (.100, telnet server) on a switched LAN. A switch normally sends frames only to the destination port, so a third host can't sniff. The cracker:

```mermaid
sequenceDiagram
  participant A as Alice .10
  participant C as Cracker
  participant B as Bob .100
  C->>A: gratuitous ARP reply: .100 is at Cracker's MAC
  C->>B: gratuitous ARP reply: .10 is at Cracker's MAC
  A->>C: telnet traffic meant for Bob
  C->>B: forward (and read the password)
  B->>C: reply meant for Alice
  C->>A: forward
```
<p class="figcap">`arpspoof` poisons both caches; the switch now delivers both directions to the cracker, who forwards them (MITM) and reads plaintext telnet passwords in Wireshark.</p>

{: .key }
> ARP spoofing defeats the "switches prevent sniffing" assumption. Telnet (RFC 854) sends everything, including passwords, unencrypted.

{: .warning }
> ARP is **link-local**: ARP messages are not routed. An attacker must be **on the same LAN** (L4 exercise: "remote machines sent spoofed ARP to poison our network" is fake news unless they had a foothold inside).

**Tools:** `telnet` (generic plaintext TCP client), **Wireshark** (sniffer/protocol analyser: packet list, details and bytes panes; needs admin rights for promiscuous capture).

---

## Flashcards

{% include flashcards.html decks="l03" %}

## Check yourself

<details markdown="block">
<summary>1. Why can a host on a switched network normally not sniff others' traffic, and how does ARP spoofing get around this?</summary>

The switch learns MAC → port and forwards each frame only to the destination's port. ARP spoofing changes the victims' IP → MAC mapping so that they address frames to the attacker's MAC; the switch then correctly delivers them to the attacker.
</details>

<details markdown="block">
<summary>2. Give two reasons ARP caches can be poisoned.</summary>

ARP is stateless (a reply is accepted even with no outstanding request) and replies are unauthenticated.
</details>

<details markdown="block">
<summary>3. How does MAC spoofing defeat MAC filtering, and what are the countermeasures?</summary>

Sniff an allowed MAC, configure it on the rogue NIC, and take the real host offline. Countermeasures: block a port when its registered machine disconnects; reject duplicate MACs.
</details>

<details markdown="block">
<summary>4. Which header fields does the cracker need to change to forward Alice's traffic to Bob?</summary>

Only the link-layer destination MAC (set it to Bob's real MAC). The IP header already says Bob's IP, so it can be forwarded unchanged.
</details>
