---
layout: default
title: "Guest · Honeypots"
parent: Guest Lectures
nav_order: 2
---

# Guest Lecture · Insights of Honeypots
{: .no_toc }

Guest lecture by Anand Agrawal (IoT Lab, iTrust, SUTD). What honeypots are and why they are useful, the design dimensions, where to place them and how to contain them, and real IoT and ICS deployments at SUTD.
{: .fs-5 .fw-300 }

{: .exam }
> Examined in the **MCQ section only**.

<details markdown="block">
  <summary>Table of contents</summary>
  {: .text-delta }
1. TOC
{:toc}
</details>

{: .objectives }
> - Define a honeypot and the attract → engage → record → improve cycle.
> - List the evidence a honeypot yields and its four payoffs.
> - Classify honeypots along independent dimensions: interaction level, real/virtual/hybrid, server/client, research/production.
> - Choose placements (Internet-facing, DMZ, internal) and apply the containment rules.
> - Summarise the SUTD IoT deployment, ATLAS and the MiniCPS virtual ICS honeypot.

---

## What a honeypot is

A **deliberately exposed, instrumented, isolated decoy**: think of a decoy room. A normal server serves users (legitimate work expected); a honeypot serves **observation**: **any unexpected contact is worth inspecting**, so alerts are high-signal.

```mermaid
flowchart LR
  A["Attract<br/>believable decoy service"] --> E["Engage<br/>only inside an isolated zone"]
  E --> R["Record<br/>network, host, malware evidence"]
  R --> I["Improve<br/>detection rules, hardening,<br/>threat intelligence"]
  I -.-> A
```
<p class="figcap">The honeypot cycle. Never trust the decoy like a production asset.</p>

**Evidence:**
- **Network:** who connected, which ports, what traffic.
- **Authentication and host:** login attempts, commands, files, processes.
- **Malware artefacts and centralised logs:** deeper analysis, attribution, correlation.

It shows the attacker's **whole journey** (discovery → probing → access → post-compromise), not just a final alert, so a SOC can reconstruct tactics, techniques and intent.

**Four payoffs:** **early warning** (unsolicited scans, exploit attempts); **threat research** (attacker behaviour, malware); **deception** (waste attacker time, misdirect); **training** (safe place for exercises).

Honeypots **complement** firewalls and IDS/IPS (first line of protection/detection): a high-signal observation point in a DMZ or monitoring zone, alerts to the SOC, real assets on a separate path.

## Design dimensions (independent choices)

| Dimension | Options |
|:--|:--|
| **Interaction** | Low vs high |
| **Implementation** | Real (physical camera/PLC), virtual (emulated), hybrid |
| **Role** | Server-based (expose services, wait) vs client-based (visit risky services/content) |
| **Purpose** | Research ("what do attackers do? which techniques are emerging?") vs production ("is someone probing our estate? lateral movement?") |

One honeypot can be high-interaction, hybrid, server-side and research-focused at once.

| | **Low interaction** | **High interaction** |
|:--|:--|:--|
| What | Simulated service/banner (Telnet, SSH, HTTP): "a convincing door, not the building" | Real login, shell, file system, reachable peers: attacker explores "the building" |
| Engagement | Shallow | Deep |
| Realism | Lower | Higher |
| Evidence | Probes, attempts | Commands, activity |
| Cost/maintenance | Lower | Higher |
| Containment | Simpler | More demanding |

## Placement and containment

| Placement | Good for |
|:--|:--|
| **Internet-facing perimeter** | Internet scan and exploit telemetry; no real assets behind it |
| **Enterprise DMZ** | Public decoy separated from business-critical systems by an inner filter |
| **Internal deception** | Catch **lateral movement** from a compromised host; decoy has no trust path to real assets |

{: .key }
> **Contain what you attract:** **isolate** (dedicated VLAN/namespace), **block egress** (no uncontrolled outbound traffic), **log off-box** (protected evidence store), **reset** (known-good image), **govern** (authorisation and scope).

## IoT honeypots

IoT is heterogeneous (cameras, routers, smart home, PLCs/RTUs) with many protocols and **long lifetimes**: ideal targets, hard to emulate.

### SUTD VPN-forwarded honeypots (Aung et al., 2020)

VPN endpoints expose **public IPs**; forwarders relay traffic to **real IoT devices** in an isolated local network: one device, many public faces.

| Apr 2017 – Nov 2018 | |
|:--|:--|
| Real IoT devices | **11** |
| Public IPs | **40** |
| PCAP files | 258,871 |
| Zeek logs | 81.5 M+ |
| SSH auth failures / successes | **12.57 M / 84** |

### ATLAS: hybrid IoT honeypot

Physical devices (cameras, routers, printer, plugs, ICS devices) + virtual emulated industrial devices. Pipeline: **capture** (PCAP/logs) → **attribute** (relate behaviour to commands) → **retrieve** (independent downloader fetches the malware) → **analyse** (Ghidra, call graphs) → **cluster** (known vs novel).

Findings: **859** distinct malware binaries; **65 %** seen earlier than (or absent from) VirusTotal; 204 ARM-32 samples analysed; 17 in novel clusters.

## ICS honeypots

In ICS, **cyber commands change physical processes**: operator (HMI/SCADA) → control (PLC logic) → physical (sensors, pumps). Reference architecture: supervisory layer (HMI, historian, SCADA), control layer (PLCs, remote I/O), physical layer.

**MiniCPS (Antonioli, Agrawal, Tippenhauer 2016):** a **high-interaction virtual** ICS honeypot, not just a fake port. Three simulations: (1) emulated **network**, (2) **PLC/HMI** control logic, (3) **water-treatment physical process**. The iTrust honeypot emulates 4 PLCs, 1 HMI, tanks/hydraulics, **EtherNet/IP** traffic, a gateway with VPN entry, SDN-capable control. Tested in a 2016 exercise: discovery, protocol (read tags), process (reason about tank levels), communication (HMI–PLC effects).

**Lessons:** realistic ≠ risk-free. **Crash recovery** (restore automatically), **side channels** (secure the host too), **data integrity** (protect logs off-box), **physical safety** (never expose live process access).

## Five questions before deploying

1. What do I want to learn?
2. Which attacker behaviour will it expose?
3. How realistic must it be?
4. How is it isolated and monitored?
5. How will the evidence change defences?

"The attacker sees a target; we see a story." **Attract → observe → understand.**

---

## Flashcards

{% include flashcards.html decks="g2" %}

## Check yourself

<details markdown="block">
<summary>1. Why are honeypot alerts high-signal compared with IDS alerts on production systems?</summary>

The honeypot has no legitimate users, so any contact is unexpected and worth inspecting; there is little benign traffic to cause false positives.
</details>

<details markdown="block">
<summary>2. You want rich evidence of post-compromise commands on IoT devices. Which interaction level, and what extra burden does it bring?</summary>

High interaction (real or realistic devices with shells and file systems). It needs stronger containment: isolation, egress blocking, off-box logging, and automatic reset.
</details>

<details markdown="block">
<summary>3. Name the five containment rules.</summary>

Isolate, block egress, log off-box, reset to a known-good image, govern (authorisation and scope).
</details>
