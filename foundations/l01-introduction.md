---
layout: default
title: "L1 · Introduction & Trust"
parent: Foundations
nav_order: 1
---

# L1 · Introduction, Ethics & Trust
{: .no_toc }

Why networks are hard to secure, how to behave when you find a bug, and why every security argument starts from a trusted computing base.
{: .fs-5 .fw-300 }

<details markdown="block">
  <summary>Table of contents</summary>
  {: .text-delta }
1. TOC
{:toc}
</details>

{: .objectives }
> - State what the module covers (Internet security by layer, network defences, web, wireless) and what it does not (system security such as buffer overflows).
> - Compare full disclosure, no disclosure, selling, and **responsible disclosure**.
> - Explain the Zoom case studies as examples of how convenience creates vulnerabilities.
> - Explain Ken Thompson's compiler backdoor and why it makes "just read the source" insufficient.
> - Define a **Trusted Computing Base (TCB)**, a **threat model** and a **trust assumption**.

---

## Course map

| Area | Topics | Lectures |
|:--|:--|:--|
| Internet security, layer by layer | ARP, IP, ICMP, TCP, DNS, BGP | L3–L8, L14 |
| Web security | SOP, CORS, CSRF, XSS, CSP | L9–L10 |
| Secure channels | PKI, TLS, HTTPS, VPN/IPsec | L11–L12, L15 |
| Network defence | Firewalls, tunnels, anonymity, honeypots, anomaly detection | L13, L16, guests |
| Emerging | Blockchain networks, Wi-Fi, Bluetooth, 5G | L17–L18, guest |

Not covered: **system security** (buffer overflows, memory corruption).

## Ethics

- **Hacking** originally meant creative use of computers (MIT, 1960s). In security: white-hat (benign), grey-hat, black-hat (malicious).
- The class models **attacker vs defender**; it does not teach how to "hack any system", break any cipher, or make a system 100 % secure. All three are impossible.
- Never use course tools against third parties, the SUTD network or the lab.

### What to do with a vulnerability you found

| Option | What happens | Problem |
|:--|:--|:--|
| Full disclosure | Publish immediately | Users exposed before a patch exists |
| No disclosure | Tell only the vendor | Vendor may never fix it |
| Sell it | Black market | Unethical, illegal |
| **Responsible disclosure** | Tell vendor **with a deadline**; publish after it passes | Gives time to patch **and** forces action |

Bug bounties (Google, Facebook) now pay for responsibly disclosed bugs.

## Why so many security bugs? (Zoom case study)

The computer security problem: lots of buggy software, social engineering works, and finding/exploiting bugs pays.

| Zoom flaw | What went wrong | Lesson |
|:--|:--|:--|
| Crypto problems (2020) | Weak/incorrect use of encryption | Rolling your own crypto use is risky |
| **Local web server** on `localhost:19421` (2019) | Any web page could send `GET /launch?action=join&confno=…` and silently join the user to a meeting. Web requests need no dialog. | Saving a user click removed a security check. Fixed after **90-day responsible disclosure** (CVE-2019-13450); Apple removed the server. |
| **Hardened runtime disabled** (`disable-library-validation: true`) | macOS no longer checked that loaded libraries were unchanged. Malware proxying `libssl` inherits Zoom's camera and mic permission. | Disabling a platform protection lets attackers piggy-back on permissions the user granted. |

```mermaid
flowchart LR
  E["evil.com page"] -- "GET localhost:19421/launch?confno=…" --> Z["Zoom local web server"]
  Z --> J["Joins meeting<br/>camera on, no dialog"]
```
<p class="figcap">Any site could drive the local Zoom server, because cross-site GETs need no user consent.</p>

## What code can we trust?

### Ken Thompson's trojan (Turing lecture, 1984)

1. Can we trust `login`? No, it might record passwords. **Recompile from source.**
2. Can we trust the source? Inspect it, then recompile.
3. Can we trust the **compiler**? A malicious compiler can insert the backdoor while compiling `login`.
4. Inspect the compiler source and recompile it? The compiler compiles itself.

The attack:
- **Step 1:** modify compiler source: if compiling `login` → insert login backdoor; if compiling the **compiler** → insert this compiler backdoor.
- **Step 2:** compile it to get a corrupt binary, then **restore the clean source**.

Now the source looks clean, but every rebuild of the compiler from clean source with the corrupt binary reproduces the backdoor.

{: .key }
> Inspecting source code is not enough: you must also trust every tool that turns source into binaries.

### It goes all the way down

Applications/OS (reinstall) → installer media (boot Tails from USB) → BIOS/UEFI (ShadowHammer, 2018) → software updates (SolarWinds 2020, CrowdStrike 2024) → motherboard/CPU (supply chain). Anything can be compromised.

## Trusted Computing Base

{: .key }
> **TCB**: the minimal part of the system we **assume** is not compromised (e.g. hardware, TPM, TEE, hypervisor, OS, crypto algorithm). Security is then built on top of it.

When reading a security paper, always identify:
- **Threat / attacker model:** what resources, knowledge and capabilities the attacker is assumed to have.
- **Security / trust assumption:** what must be secure or trusted for the defence to work.

{: .exam }
> For any attack in this course, be ready to say *who* the attacker is (on-path? same LAN? off-path? an ISP? malware on the host?) and *what* the defence trusts. Many long answers hinge on this.

---

## Flashcards

{% include flashcards.html decks="l01" %}

## Check yourself

<details markdown="block">
<summary>1. Why is responsible disclosure preferred over full disclosure and no disclosure?</summary>

It gives the vendor time to patch before attackers learn the details (unlike full disclosure) while the public deadline forces the vendor to act (unlike no disclosure).
</details>

<details markdown="block">
<summary>2. In the Zoom localhost bug, why could any web site join you to a meeting?</summary>

The page only had to make the browser send an HTTP GET to `localhost:19421/launch?...`. Cross-site GET requests (e.g. via an `<img>` tag) are sent without any dialog, and the local server did not check where the request came from. It is the same root cause as CSRF (L9).
</details>

<details markdown="block">
<summary>3. Why does recompiling the compiler from audited source not remove Thompson's backdoor?</summary>

You need a compiler binary to compile it, and the existing binary is the corrupt one. It recognises that it is compiling the compiler and re-inserts the backdoor, so the clean source still yields a corrupt binary.
</details>

<details markdown="block">
<summary>4. Give three things that might be in a TCB.</summary>

Any of: CPU/hardware, TPM, trusted execution environment, hypervisor, OS kernel, the cryptographic algorithm, a CA's private key.
</details>
