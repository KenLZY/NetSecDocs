---
layout: default
title: "L13 · Firewalls"
parent: Defences & Privacy
nav_order: 1
---

# L13 · Firewalls
{: .no_toc }

What a firewall must do, the three types, how Linux implements packet filtering (Netfilter hooks, iptables tables and chains, conntrack), and how SSH tunnels, SOCKS proxies and VPNs get around it.
{: .fs-5 .fw-300 }

<details markdown="block">
  <summary>Table of contents</summary>
  {: .text-delta }
1. TOC
{:toc}
</details>

{: .objectives }
> - State the requirements and policy dimensions of a firewall, and its actions (accept, deny, reject; ingress, egress).
> - Compare packet-filter (stateless), stateful and application/proxy firewalls.
> - Explain Netfilter hooks, verdicts and loadable kernel modules.
> - Read and write simple iptables rules: tables, chains, default policy, conntrack states, owner match.
> - Explain how SSH local/remote/dynamic port forwarding and VPNs evade firewalls.

---

## What a firewall is

Part of a system/network that stops **unauthorised traffic** from flowing between networks: separates trusted from untrusted zones, and segments the trusted network. Functions: **filter**, **redirect**, **protect** against attacks.

**Requirements:**
1. **All** traffic between trust zones passes through it.
2. Only traffic **authorised by policy** passes.
3. The firewall itself is **immune to penetration** (hardened OS).

**Policy dimensions:**

| Control | Based on |
|:--|:--|
| **User** | The user's role (inside the perimeter) |
| **Service** | Network address, protocol, port |
| **Direction** | Inbound vs outbound initiation |

**Actions:** **Accept**; **Deny** (silently drop); **Reject** (drop and tell the source via ICMP).
**Ingress filtering** checks incoming traffic (protect the inside); **egress filtering** checks outgoing traffic (e.g. a school blocking social networks).

## Three types

| Type | Looks at | State | Example rule |
|:--|:--|:--|:--|
| **Packet filter** (stateless) | Headers only (IPs, ports, protocol); not payload | None: each packet alone, ignores whether it belongs to a connection | Drop TCP dst port 23 |
| **Stateful** | Headers + **connection state table** | Tracks connections until closed | Allow inbound only for established connections |
| **Application / proxy** | Up to the **application layer** | Per-application | Web proxy blocking sites; client connection **terminates at the proxy**, which opens a separate connection to the destination |

## Packet filtering in Linux: Netfilter

Filtering must happen **in the kernel**. Linux provides:
- **Netfilter:** **hooks** at critical points on the packet's path through the kernel.
- **Loadable Kernel Modules (LKM):** privileged users add/remove code at run time without recompiling the kernel (`module_init`/`module_exit`; build with a Makefile using `-C` kernel source dir and `M=` module dir; `insmod`/`rmmod`; `printk` output seen with `dmesg`).

A module registers a **callback** on a hook; for each packet, Netfilter calls every registered callback, which can inspect/modify the packet and returns a **verdict**:

| Verdict | Meaning |
|:--|:--|
| `NF_ACCEPT` | Continue through the stack |
| `NF_DROP` | Discard |
| `NF_QUEUE` | Pass to user space (`nf_queue`) |
| `NF_STOLEN` | Netfilter forgets it; the module handles it |
| `NF_REPEAT` | Call this module again |

### IPv4 hooks

```mermaid
flowchart LR
  IN(["Packet in"]) --> PRE["PRE_ROUTING"]
  PRE --> RT{"Routing:<br/>for this host?"}
  RT -- "yes" --> LIN["LOCAL_IN"] --> P["Local process"]
  RT -- "no" --> FWD["FORWARD"] --> POST["POST_ROUTING"]
  P --> LOUT["LOCAL_OUT"] --> POST
  POST --> OUT(["Packet out"])
```
<p class="figcap">The five Netfilter hooks. A simple telnet blocker registers a callback that returns NF_DROP for TCP destination port 23.</p>

## iptables

Built on Netfilter: kernel part **Xtables**, user-space tool **`iptables`**. Rules are organised as **tables → chains → rules**; each chain corresponds to a hook.

| Table | Purpose | Chains |
|:--|:--|:--|
| **filter** | Packet filtering | INPUT, FORWARD, OUTPUT |
| **nat** | Address translation | PREROUTING, INPUT, OUTPUT, POSTROUTING |
| **mangle** | Modify packets (TTL, TOS, marks) | All five |

Chain ↔ hook: PREROUTING = PRE_ROUTING, **INPUT = LOCAL_IN**, **FORWARD = FORWARD**, OUTPUT = LOCAL_OUT, POSTROUTING = POST_ROUTING.

Examples:

```bash
# Block all incoming telnet
iptables -t filter -A INPUT -p tcp --dport 23 -j DROP
# Add 5 to every packet's TTL, for this host or forwarded: mangle table, PREROUTING
iptables -t mangle -A PREROUTING -j TTL --ttl-inc 5
# Owner extension: drop packets created by user "seed" (OUTPUT chain only)
iptables -A OUTPUT -m owner --uid-owner seed -j DROP
```

{: .key }
> The **owner** match works only on **OUTPUT**: for incoming packets the kernel can't know which local user they "belong" to.

### Building a simple firewall

```bash
iptables -F                                   # flush; default policy ACCEPT while editing
iptables -A INPUT  -p tcp --dport 22 -j ACCEPT   # SSH in
iptables -A INPUT  -p tcp --dport 80 -j ACCEPT   # HTTP in
iptables -A OUTPUT -p tcp -j ACCEPT              # all outgoing TCP
iptables -A INPUT  -i lo -j ACCEPT               # loopback
iptables -A OUTPUT -o lo -j ACCEPT
iptables -A OUTPUT -p udp --dport 53 -j ACCEPT   # DNS queries
iptables -A INPUT  -p udp --sport 53 -j ACCEPT   # DNS replies
iptables -P INPUT DROP                           # then default DROP
iptables -P OUTPUT DROP
iptables -P FORWARD DROP
```

Test from another machine: telnet (23) fails, `wget` (80) works.

{: .warning }
> Set the default policy to DROP **last**: with DROP first and no allow rules, you lock yourself out (including your SSH session).

### Stateful firewall with conntrack

A stateful firewall records IPs, ports, sequence numbers over time (**connection state**), so it can tell whether a packet is part of an existing flow. Applies to **TCP and to UDP/ICMP** too.

Linux `nf_conntrack` marks each packet:

| State | Meaning |
|:--|:--|
| **NEW** | Starting a connection; firewall has seen traffic in one direction only |
| **ESTABLISHED** | Two-way communication seen |
| **RELATED** | Linked to an existing connection (e.g. FTP data ↔ FTP control) |
| **INVALID** | Doesn't follow expected behaviour |

```bash
# Allow outgoing TCP only if it belongs to an established connection
iptables -A OUTPUT -p tcp -m conntrack --ctstate ESTABLISHED,RELATED -j ACCEPT
```

## Application firewall and web proxy

- Typical implementation: an **application proxy**. A **web proxy** controls what browsers can access.
- Force traffic through it by configuring hosts (browser settings or iptables redirection), or by placing it on a **network bridge** between inside and outside.
- Proxies also **evade** egress filtering: a destination-address filter only sees the proxy's address.
- **Anonymising proxy:** servers see the proxy's IP, not the client's.

## Evading firewalls

### SSH tunnel: telnet into work from home (inbound blocked)

The firewall blocks inbound traffic except SSH to "apollo".

```bash
# on home: forward home:8000 → (through apollo) → work:23
ssh -L 8000:work:23 seed@apollo
telnet localhost 8000
```

```mermaid
flowchart LR
  T["telnet client<br/>on home"] -- "localhost:8000" --> H["ssh on home"]
  H == "encrypted SSH tunnel<br/>(firewall sees only SSH)" ==> A["apollo (sshd)"]
  A -- "plain TCP to port 23" --> W["work"]
```
<p class="figcap">The firewall only sees SSH between home and apollo; the apollo → work leg is inside the company.</p>

### SSH tunnel: reach Facebook from work (outbound blocked)

```bash
# on work: forward work:8000 → (through home) → www.facebook.com:80
ssh -L 8000:www.facebook.com:80 seed@home
# browse to localhost:8000
```

### Dynamic port forwarding (SOCKS proxy)

```bash
ssh -D 9000 -C seed@home
```

No fixed destination: `localhost:9000` becomes a **SOCKS proxy**. Configure the browser to use it; ssh carries each connection to home, which contacts the blocked site. Client software must support SOCKS.

### VPN

Tunnels **IP packets** between an inside and outside machine; the traffic is encrypted, so the firewall can't see inside or filter it (L15).

---

## Flashcards

{% include flashcards.html decks="l13" %}

## Check yourself

<details markdown="block">
<summary>1. Deny vs reject: which tells the attacker more, and why might you prefer deny?</summary>

Reject sends an ICMP error back, confirming a filtering device exists and the port is closed. Deny silently drops, which slows scanners and reveals less.
</details>

<details markdown="block">
<summary>2. Which table and chain would you use to block packets this host forwards to 10.0.0.5?</summary>

filter table, FORWARD chain: `iptables -A FORWARD -d 10.0.0.5 -j DROP`.
</details>

<details markdown="block">
<summary>3. Why can a stateless filter not express "allow replies to connections we started, block everything else inbound"?</summary>

It judges each packet alone. A reply looks like any inbound packet from that port; only a state table can tell it belongs to a connection initiated from inside (ESTABLISHED/RELATED).
</details>

<details markdown="block">
<summary>4. Write the SSH command so that a browser on "work" can reach any blocked site through "home".</summary>

`ssh -D 9000 -C user@home`, then set the browser's SOCKS proxy to localhost:9000.
</details>

<details markdown="block">
<summary>5. Why does the owner match only work in OUTPUT?</summary>

Only locally generated packets have an owning process/user; incoming packets don't yet belong to any local process.
</details>
