---
layout: default
title: "L4 · Packet Sniffing & Spoofing"
parent: TCP/IP Security
nav_order: 2
---

# L4 · Packet Sniffing & Spoofing
{: .no_toc }

How a machine receives packets, how sniffers see other people's traffic, how BPF keeps it fast, and how raw sockets let you forge any header.
{: .fs-5 .fw-300 }

<details markdown="block">
  <summary>Table of contents</summary>
  {: .text-delta }
1. TOC
{:toc}
</details>

{: .objectives }
> - Trace how a frame travels from the NIC to a user program, and what promiscuous/monitor mode changes.
> - Explain what BPF is and why kernel-level filtering is faster.
> - Compare three ways to sniff: normal socket, raw socket, PCAP; and Scapy vs C for spoofing.
> - Describe the two steps of spoofing (construct, send) and the role of `IP_HDRINCL`.
> - Describe sniff-then-spoof.
> - Convert between host and network byte order (endianness).

---

## How packets are received

1. Every NIC on a shared medium hears every frame.
2. The NIC checks the destination MAC; if it matches, the frame is copied into a **kernel buffer**.
3. The kernel processes the protocol headers and copies the data to **user space**.

**Promiscuous mode:** the NIC passes **every** frame to the kernel; a registered sniffer sees all traffic. On Wi-Fi this is **monitor mode**.

## BPF: Berkeley Packet Filter

- Filters are **written in user space** but **run in the kernel**; they can be changed without recompiling the kernel.
- Without filtering, every packet crosses the kernel → user boundary; with BPF, unwanted packets are dropped in the kernel, which matters in promiscuous mode.
- `tcpdump -i em1 port 22 -dd` prints compiled BPF code; attach it with `setsockopt(sock, SOL_SOCKET, SO_ATTACH_FILTER, &bpf, sizeof(bpf))`.

```mermaid
flowchart LR
  NIC["NIC<br/>(promiscuous)"] --> K["Kernel buffer"]
  K --> BPF{"BPF filter<br/>in kernel"}
  BPF -- "match" --> U["Sniffer in<br/>user space"]
  BPF -- "no match" --> X["Dropped early"]
```
<p class="figcap">Filtering in the kernel avoids copying unwanted packets to user space.</p>

## Three ways to sniff

| Method | What it captures | Notes |
|:--|:--|:--|
| Normal socket (`recvfrom`) | Only packets **addressed to this program** | Not really sniffing |
| **Raw socket** + promiscuous mode | All packet types on the segment | Root needed; filters hard to set; no optimisation |
| **PCAP** library | Same, via raw sockets internally | Portable API, **human-readable filters** (`"icmp and src host 10.0.2.5"`), callback per packet |

**Processing a captured packet:** the buffer starts with the Ethernet header → typecast to an Ethernet struct; advance past it → typecast to an IP struct; use the IP **header-length** field to find the TCP/UDP/ICMP header; and so on up the stack.

## Packet spoofing

Spoofing = forging critical header fields (usually the **source IP**). Many attacks depend on it (smurf, SYN flood, DNS poisoning, TCP RST/hijack).

Two steps with a **raw socket**:
1. **Construct** the packet in a buffer: fill ICMP/UDP header (and payload), then the IP header (source, destination, TTL, protocol, …).
2. **Send** it with `setsockopt(…, IP_HDRINCL, …)`, so the kernel sends **your** IP header as-is instead of generating one.

Destination info is already in the IP header, so `sendto`'s address struct needs little.

### Sniff then spoof

Many attacks (e.g. MITM, DNS reply forgery) need fields from a real packet:
1. Capture the packet of interest with PCAP.
2. Copy it.
3. Swap source/destination (IP and ports) and replace the payload.
4. Send the forged reply.

### Scapy vs C

| | Python + Scapy | C + raw socket |
|:--|:--|:--|
| Building packets | Very easy: `IP(src=…, dst=…)/ICMP()` | Fiddly struct filling |
| Speed | Slow | Fast (needed for floods and races) |

## Endianness

- **Big endian:** most significant byte at the **lowest** address.
- **Little endian:** most significant byte at the **highest** address (x86/Windows/Linux on Intel).
- **Network byte order = big endian.** Convert with `htons/htonl` and `ntohs/ntohl`.

{% include fig.html src="l04-endianness.svg" caption="0xAABBCCDD stored from address 0x1000 on each kind of machine (the lecture exercise)." %}

---

## Flashcards

{% include flashcards.html decks="l04" %}

## Check yourself

<details markdown="block">
<summary>1. A news report says outsiders sent spoofed ARP messages from remote machines to poison a company's ARP caches. Fake news?</summary>

Yes, unless they already had a machine inside. ARP works only within a broadcast domain; routers do not forward ARP, so remote spoofed ARP packets never reach the LAN.
</details>

<details markdown="block">
<summary>2. Why is BPF faster than filtering in the sniffer program?</summary>

Unwanted packets are dropped in the kernel, avoiding a kernel → user copy and context switch for each of them.
</details>

<details markdown="block">
<summary>3. What happens if you forget IP_HDRINCL on a raw socket?</summary>

The kernel generates its own IP header, overwriting your spoofed source address.
</details>

<details markdown="block">
<summary>4. Store 0x12345678 at 0x2000 on a little-endian machine.</summary>

0x2000: 78, 0x2001: 56, 0x2002: 34, 0x2003: 12.
</details>
