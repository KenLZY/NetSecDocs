---
layout: default
title: "L18 · Wireless Security"
parent: Wireless & 5G
nav_order: 1
---

# L18 · Wireless Security
{: .no_toc }

Why radio makes eavesdropping and spoofing easy, how WEP got everything wrong (RC4, IV reuse, linear CRC, shared keys), how WPA/WPA2/WPA3 fixed it, KRACK, and Bluetooth's KNOB attack.
{: .fs-5 .fw-300 }

<details markdown="block">
  <summary>Table of contents</summary>
  {: .text-delta }
1. TOC
{:toc}
</details>

{: .objectives }
> - List wireless security concerns; compare infrastructure and peer-to-peer networks.
> - Explain SSID spoofing (rogue access points), wardriving and MAC-based authentication weaknesses.
> - Explain WEP encryption and every WEP weakness: RC4 bias, IV reuse with known plaintext, linear CRC (bit-flipping), key management, authentication.
> - Compute IV-reuse timing (wrap-around and birthday bound).
> - Contrast slow (sniffing) and fast (ARP-replay injection) WEP cracking.
> - Explain WPA, WPA2 (AES-CCMP), **KRACK**, WPA3, and why link-layer security stops at the AP.
> - Explain the **KNOB** attack on Bluetooth.

---

## Wireless networks

Radio means no physical plug-in, remote access and wide coverage (PAN, LAN, MAN), but:
- signals **leak outside buildings**; anyone in range can **intercept**;
- unauthorised devices are hard to detect; **MITM**, user verification and access restriction are harder.

| Type | Structure |
|:--|:--|
| **Infrastructure** | Clients ↔ **access point** (AP) ↔ wired LAN ↔ Internet. Most common |
| **Peer-to-peer (ad hoc)** | Peers connect directly; connection sharing |

### SSID spoofing (evil twin)

- Each network has a **SSID** (≤ 32 characters, default = manufacturer name), often **broadcast** for discovery.
- SSIDs are **not signed** → place a **rogue AP** in a café/airport with the ISP's SSID and a copycat login page; wait for clients (helped by **automatic reconnection**) to authenticate; optionally forward to the real ISP.

### Eavesdropping, MAC spoofing, wardriving

- **All** wireless traffic can be captured. MAC-based allow-lists fail exactly as on wired networks (sniff a MAC, spoof it).
- **Wardriving:** drive around discovering WLANs (Netstumbler, high-gain antenna, card with monitor mode, GPS to map and post). **Warchalking:** chalk marks advertising networks. Legality unclear if nothing is transmitted or used.

## WEP: Wired Equivalent Privacy

Goals: **confidentiality**, **data integrity**, **access control**. Constraint: cheap 1990s hardware. Encrypts frame bodies at the link layer. Legacy 802.11, **deprecated 2004**. **TJX** used WEP: 45 million records lost, $40.9 M settlement.

{% include fig.html src="l18-wep-frame.svg" caption="WEP: RC4 seeded with IV ‖ key; the message and its CRC-32 are XORed with the keystream; the IV is sent in clear." %}

$$C = RC4(IV \Vert K) \oplus (M \Vert CRC(M))$$

### WEP weaknesses

| Area | Weakness |
|:--|:--|
| Encryption | **RC4 bias**: first keystream bytes are non-random and leak key information → key recovery |
| | **IV reuse + known plaintext** |
| Integrity | **CRC is linear**, keyless → bit-flipping |
| Key management | Tiny 24-bit **IV space**, sent in plaintext; **one static pre-shared key for all devices** |
| Authentication | **Open system auth**: AP just compares the SSID; **MAC filtering** sniffable and spoofable; doesn't scale, no temporary access, privacy issue |

### IV reuse

- Some cards **fix IV = 0** (802.11-compliant!); some **reset IV to 0 on power-up** → low IVs repeat often.
- 24-bit IV wraps around: 1500-byte packets at 5 Mbps → **< 12 hours**.
- With random IVs, the **birthday effect** gives a repeat within ~**5,000 packets** (minutes).

{% include fig.html src="l18-iv-birthday.svg" caption="With random 24-bit IVs, a repeat is more likely than not after about 1.18 · 2^12 ≈ 4,800 packets." %}

{: .formula }
> Same IV ⇒ same keystream. With known plaintext X (packet headers are predictable):
>
> $$RC4(X) \oplus X \oplus RC4(Y) = Y$$
>
> i.e. $$C_X \oplus X$$ gives the keystream, which decrypts $$C_Y$$. **No need to break the key.**

### Linear CRC: modifying ciphertext undetected

CRC was designed for **random noise**, not attackers: no secret, and linear over XOR: $$c(x \oplus y) = c(x) \oplus c(y)$$.

{: .formula }
> To turn $$M$$ into $$M' = M \oplus \Delta$$ without knowing $$M$$ or the key:
>
> $$C' = C \oplus (\Delta, c(\Delta))$$
>
> $$= RC4(v,k) \oplus (M, c(M)) \oplus (\Delta, c(\Delta))$$
>
> $$= RC4(v,k) \oplus (M\oplus\Delta, c(M)\oplus c(\Delta)) = RC4(v,k) \oplus (M', c(M'))$$
>
> The receiver's CRC check passes.

Compare **HMAC**, which uses a secret key.

### Cracking WEP

| Attack | How | Time |
|:--|:--|:--|
| **Slow: sniffing** | Collect IVs: 50,000–200,000 IVs for a 64-bit key; only ~¼ of packets carry useful IVs → **200,000–800,000 packets** | Hours to days |
| **Fast: packet injection** | **Replay captured ARP requests** to make the AP generate many new IVs; inject **de-authentication** frames so clients flush ARP caches and send fresh ARPs. Needs an injection-capable driver | Minutes (FBI cracked WEP publicly in **3 minutes**, 2005) |

## WPA, WPA2, WPA3

**WPA (2003)**, an interim fix:
- Larger key (**128 bits**) and IV (**48 bits**).
- Authentication beyond a shared secret (username/password).
- **Keys change dynamically** during the session.
- Cryptographic integrity check (not CRC); **frame counter** against replay.

**WPA2 (IEEE 802.11i)**, incremental over WPA:
- **AES instead of RC4**; handles encryption, key management and integrity.
- **CCMP** (Counter Mode with CBC-MAC Protocol): compute a **64-bit MIC** over the plaintext header + payload; **encrypt payload + MIC** (header authenticated, not encrypted).

| | WEP | WPA | WPA2 |
|:--|:--|:--|:--|
| Cipher | RC4 | RC4 (TKIP) | **AES (CCMP)** |
| Key / IV | 40/104 + 24-bit IV | 128 + 48-bit IV | 128-bit AES |
| Integrity | CRC-32 (linear) | MIC | CBC-MAC (CCMP) |
| Key management | Static shared key | Dynamic per session | Dynamic per session |
| Replay protection | None | Frame counter | Packet number |

### KRACK (Key Reinstallation Attack) on WPA2

- Targets WPA2's **4-way handshake**.
- The attacker **manipulates and replays handshake messages** so the victim **reinstalls an already-in-use key**.
- Reinstallation **resets the nonces/counters** → keystream reuse → **eavesdropping, data injection, MITM**.
- A **standards-level** flaw, not a cipher flaw.

**WPA3:** countermeasure against KRACK; **SAE** password-authenticated key exchange (stronger handshake); **Opportunistic Wireless Encryption** for open Wi-Fi; **Device Provisioning Protocol** for display-less devices; **192-bit** security suite.

{: .key }
> WEP/WPA/WPA2 protect traffic **only up to the access point**. For end-to-end protection use TLS, SSH, VPN, PGP (often simpler than network-level encryption, but configured per application).

## Bluetooth: KNOB (Antonioli, Tippenhauer, Rasmussen; USENIX Security 2019)

Key Negotiation of Bluetooth, CVE-2019-9506, against Bluetooth **BR/EDR (Classic)**.

```mermaid
sequenceDiagram
  participant A as Device A (master)
  participant M as Attacker (in range, MITM)
  participant B as Device B (slave)
  A->>M: propose key size N = 16 bytes
  M->>B: rewritten: N = 1 byte
  B-->>M: accept 1 byte
  M-->>A: accept 1 byte
  Note over A,B: session key now has 8 bits of entropy
  Note over M: brute-force 2^8 = 256 keys, then decrypt and inject
```
<p class="figcap">The attacker never learns the long-term link key; it only shrinks the session key's entropy.</p>

**Why it works:** the key-size negotiation was **neither authenticated nor integrity-protected**, and the spec **allowed 1 byte**; no secrets needed; **invisible** (encryption stays on, works even after secure pairing); all **14 chips** tested (Intel, Broadcom, Apple, Qualcomm…) vulnerable.
**Fix:** Bluetooth SIG requires **≥ 7-byte** keys for BR/EDR; OS/firmware patches.

{: .exam }
> Pattern across L12 and L18: **downgrade in an unprotected negotiation**. FREAK/Logjam (TLS export suites), KNOB (Bluetooth key size), KRACK (WPA2 handshake), 5G downgrades. Vulnerabilities come from the **algorithm**, the **implementation**, or the **specification** (unprotected handshake/signalling phase).

**5G (preview):** Sni5Gect: attacks **without a fake base station** at ~20 m: fingerprinting, authentication bypass, crashes (5Ghoul), single- and multi-stage **downgrade** (CVD-2024-0096; USENIX Security 2025). See [5G Security](g3-5g-security).

---

## Flashcards

{% include flashcards.html decks="l18" %}

## Check yourself

<details markdown="block">
<summary>1. Why does an attacker not need the WEP key to decrypt a packet once an IV repeats?</summary>

Same IV and key give the same RC4 keystream. A packet with known plaintext X reveals the keystream $$C_X \oplus X$$, which decrypts any other packet with that IV.
</details>

<details markdown="block">
<summary>2. Show why WEP's CRC lets an attacker flip bits undetected. Would HMAC have the same problem?</summary>

CRC is linear: $$c(M\oplus\Delta)=c(M)\oplus c(\Delta)$$. XORing $$(\Delta, c(\Delta))$$ into the ciphertext changes the message to $$M\oplus\Delta$$ with a matching CRC. HMAC depends on a secret key and isn't linear, so the attacker can't compute the new tag.
</details>

<details markdown="block">
<summary>3. How long until a 24-bit IV counter wraps at 5 Mbps with 1500-byte packets?</summary>

$$5\times10^6/(1500\times8) \approx 417$$ packets/s; $$2^{24}/417 \approx 40{,}000$$ s ≈ 11 hours (< 12 h). With random IVs, a repeat is likely after only ~5,000 packets.
</details>

<details markdown="block">
<summary>4. Why does the fast WEP attack replay ARP requests and send de-authentication frames?</summary>

Each replayed ARP request makes the AP send a reply with a new IV, generating IVs quickly. De-auth frames make clients reconnect and flush their ARP caches, so they emit fresh ARP requests to capture.
</details>

<details markdown="block">
<summary>5. What does KRACK reinstall, and why is that bad?</summary>

An already-in-use session key, which resets its nonce/packet counter. Nonces are then reused with the same key, causing keystream reuse (decryption) and enabling replay/injection.
</details>

<details markdown="block">
<summary>6. What two properties of Bluetooth's negotiation did KNOB exploit?</summary>

The key-size negotiation was unauthenticated (a MITM could rewrite it) and the spec allowed keys as small as 1 byte (256 possibilities).
</details>
