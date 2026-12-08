---
layout: default
title: "L12 · TLS & HTTPS"
parent: PKI & TLS
nav_order: 2
---

# L12 · TLS & HTTPS
{: .no_toc }

Session keys, the TLS handshake and record protocol, the renegotiation attack, the 2011–2021 wave of TLS attacks and how TLS 1.3 answered them, then the practical problems of HTTPS: SSL stripping, mixed content and traffic analysis.
{: .fs-5 .fw-300 }

<details markdown="block">
  <summary>Table of contents</summary>
  {: .text-delta }
1. TOC
{:toc}
</details>

{: .objectives }
> - Explain why sessions use fresh session keys instead of long-term keys.
> - Walk through the TLS ≤ 1.2 handshake: what $$r_A$$, $$r_B$$, $$S$$ and the Finished MACs are for.
> - Describe the record protocol (MAC-then-Encrypt; header unprotected).
> - Explain the **renegotiation attack** (pizza example) and TLS 1.3's changes.
> - Classify FREAK/Logjam, POODLE, Lucky 13/BEAST, CRIME/BREACH, Bleichenbacher/DROWN/ROBOT, ALPACA and the TLS 1.3 response.
> - Explain SNI/ECH, **SSL stripping** and **HSTS**, CSP `upgrade-insecure-requests`, mixed content and traffic analysis.

---

## Session keys

Secure communication = **handshake** (authentication protocol establishing session keys from a shared key, PKI or KDC) + **protected data** (encrypt for confidentiality, MAC for integrity).

Why not use the permanent key directly?
- A **random session key** per session prevents **replay** of old messages.
- If a session key leaks, the **permanent key stays safe**.

## What is TLS?

- **Transport Layer Security**: de facto Internet security standard; latest **TLS 1.3** (RFC 8446, 2018). Based on SSL 3.0 (same design, different crypto). Sits between the application (HTTP) and TCP.
- Two sub-protocols:
  - **Handshake:** negotiate algorithms; use public-key crypto to establish a shared secret.
  - **Record:** protect data with the keys from the handshake.
- Usually **unilateral authentication** (client authenticates server, which needs a certificate); mutual if the client also has a certificate.

## TLS ≤ 1.2 handshake (RSA key transport)

```mermaid
sequenceDiagram
  participant C as Client
  participant S as Server
  C->>S: 1: ClientHello, rA, cipher suites offered
  S->>C: 2: ServerHello, rB, chosen suite
  S->>C: 3: Certificate
  C->>S: 4: {S} encrypted with server public key (premaster)
  Note over C,S: both compute master key = h(S, rA, rB)
  C->>S: 5: ChangeCipherSpec
  C->>S: 6: Finished = MAC(all handshake messages)
  S->>C: 7: ChangeCipherSpec
  S->>C: 8: Finished = MAC(all handshake messages)
```
<p class="figcap">Phases: negotiation (1–2), key exchange + authentication (3–4), finish (5–8).</p>

| Element | Purpose |
|:--|:--|
| $$r_A, r_B$$ | Random nonces (first bits from time) → different keys every session; prevents replay |
| $$S$$ (premaster) | Random secret, sent encrypted under the server's public key: only the real server can recover it → **authenticates the server** |
| Master key $$= h(S, r_A, r_B)$$ | Session key material |
| **Finished** MACs over all previous messages | Detect tampering with the negotiation → **prevents downgrade** to weak suites |
| ChangeCipherSpec | "Everything I send from now on is protected" |

### Record protocol

Data → **fragment** → **compress** → **add MAC** → **encrypt** → **add TLS header**.

{: .warning }
> Two design facts behind later attacks: it is **MAC-then-Encrypt** (not Encrypt-then-MAC), and the **TLS header is not protected**.

## Renegotiation attack (MITM)

Renegotiation lets an established session run a new handshake. The server treated data sent before and after renegotiation as **one stream**, without binding the two handshakes. Integrity breaks; confidentiality holds. Patched in **RFC 5746**.

```mermaid
sequenceDiagram
  participant V as Victim client
  participant M as MITM attacker
  participant S as Server
  M->>S: handshake 1 (attacker's own TLS session)
  M->>S: prefix m1 (incomplete HTTP request)
  M->>S: request renegotiation
  V->>M: victim's ClientHello (held back)
  M->>S: replay victim's handshake inside session 1
  V->>S: handshake 2 completes, now victim talks to server directly
  V->>S: m2 with victim's cookie
  Note over S: server sees m1 then m2 as one request
```
<p class="figcap">The attacker's prefix and the victim's request are glued together by the server.</p>

{: .example }
> **Pizza:** attacker sends
> `GET /pizza?toppings=sausage;address=attackeraddress` + `X-Ignore-This: ` (no newline), then renegotiates.
> Victim sends `GET /pizza?toppings=sausage;address=CLIENTaddr HTTP/1.1` + `Cookie: CLIENTcookie`.
> Server sees one request: the victim's request line is swallowed by the `X-Ignore-This` header, so the pizza goes to **the attacker's address**, charged to **the victim's cookie**.

## TLS 1.3 changes

- Drops suites with known weaknesses or **without perfect forward secrecy** (RC4, CBC mode, static RSA key transport…); **AEAD only**.
- **Renegotiation removed.**
- **Handshake encrypted** after ServerHello/KeyShare; the **server certificate is encrypted**.

## A decade of TLS attacks (2011–2021)

| Attack class | Example | Root cause | TLS 1.3 response |
|:--|:--|:--|:--|
| Weak negotiated parameters | **FREAK** (RSA_EXPORT, client state-machine bug), **Logjam** (DHE_EXPORT, DH params not bound to suite) | MITM rewrites ClientHello to **EXPORT** suites; client accepts a 512-bit key it never asked for | Export suites gone; fixed named groups |
| Voluntary version fallback | **POODLE** (2014) | Attacker just **breaks** TLS 1.2/1.1/1.0 connections; the **browser retries** lower by itself until SSL 3.0 | `TLS_FALLBACK_SCSV` (RFC 7507) lets the server refuse a fallback retry; SSLv3 removed |
| MAC-then-encrypt oracles | **BEAST**, **Lucky 13** | Server decrypts and checks padding **before** authenticating; error type/**timing** leaks plaintext (~256 tries/byte) | CBC removed; AEAD authenticates first and fails uniformly |
| Compression side channel | **CRIME** (2012), **BREACH** (2013) | Guess matches the secret → compressor dedupes → **shorter ciphertext**; length leaks the secret char by char | TLS compression removed (BREACH, at HTTP level, unfixed) |
| RSA key-transport oracle | **Bleichenbacher** (1998) → **DROWN** (2016, SSLv2 as oracle) → **ROBOT** (2017) | PKCS#1 v1.5 padding oracle; patched symptoms for 19 years (ROBOT hit 27 of the Alexa top 100) | Static RSA removed; forward secrecy required |
| Renegotiation | Renegotiation / Triple Handshake | Handshakes not bound | Renegotiation removed |
| Cross-protocol | **ALPACA** (2021) | TLS authenticates the **name in the certificate**, not **which service** answers: on-path attacker redirects HTTPS to an FTP/mail server sharing a wildcard cert → upload (steal cookie), download (stored XSS), reflection (reflected XSS) | **Not fixed by TLS 1.3**; enforce ALPN and SNI on every service |

{: .key }
> "The cryptography was never broken." Most attacks abuse **negotiation**, **ordering of MAC and encryption**, **compression**, or **legacy modes** left in for compatibility. Still unfixed by any TLS version: BREACH, ALPACA, traffic analysis.

## HTTPS

### Two integration problems

| Problem | Solution |
|:--|:--|
| **Web proxies** | Browser sends `CONNECT domain-name` to the proxy before ClientHello |
| **Virtual hosting** (many sites, one IP): which certificate? | **SNI** (TLS 1.1, 2003): ClientHello extension `server_name=cnn.com`. But SNI is **plaintext**, undoing TLS 1.3's encrypted certificate. Fix: **ECH** (Encrypted Client Hello), encrypted with a public key published in the server's **DNS** |

HTTPS everywhere: old excuses (crypto is slow, ad networks lacked HTTPS) no longer hold; Chrome marks HTTP sites "not secure" since July 2018.

### Problem 1: HTTP → HTTPS upgrade and SSL stripping

Common pattern: browse over HTTP, switch to HTTPS for login/checkout. **SSL_strip** (Moxie, 2008): a MITM rewrites the HTTP pages so the upgrade never happens:
- `<a href=https://…>` → `<a href=http://…>`
- `Location: https://…` → `Location: http://…`
- `<form action=https://…>` → `<form action=http://…>`

The attacker talks **HTTP to the victim** and **HTTPS to the server**.

```mermaid
flowchart LR
  V["Victim browser"] -- "HTTP (plaintext)" --> A["SSL-strip MITM"]
  A -- "HTTPS" --> W["Web server"]
```
<p class="figcap">The server sees a normal HTTPS session; the victim never gets one.</p>

**Defence: HSTS.** Response header `Strict-Transport-Security: max-age=63072000; includeSubDomains` (ignored unless received over HTTPS):
- Browser always uses HTTPS for the site afterwards, **refuses HTTP**, and **refuses invalid certificates** (no click-through, self-signed certs error).
- Whole site must be on valid HTTPS.
- Flag deleted when the user clears private data (**security vs privacy**).
- First visit is still vulnerable → **preloaded HSTS list** (`preload` directive, hard-coded in Chrome: Google, PayPal, Twitter, Stripe, …).

**Gradual migration:** `Content-Security-Policy: upgrade-insecure-requests` makes the browser fetch `http://` subresources (`<img src=http://…>`) over HTTPS. Navigation links to **other** sites are not upgraded.

### Problem 2: mixed content

An HTTPS page loads content over HTTP, e.g. `<script src="http://…/script.js">`. An active network attacker **modifies the script en route** and hijacks the session. Old browsers only warned (mostly ignored); modern browsers **block mixed scripts**; a mixed form loads without the HTTPS indicator.

### Problem 3: traffic analysis

TLS hides content, not **length and timing**. TLS allows only up to 256 bytes of padding. AJAX-rich pages make many requests whose sizes reveal internal state (Chen et al. 2010: online tax application leaked user data). No easy fix; also used to **detect Tor traffic**.

---

## Flashcards

{% include flashcards.html decks="l12" %}

## Check yourself

<details markdown="block">
<summary>1. In the TLS 1.2 handshake, what authenticates the server, and what stops a downgrade?</summary>

The server proves it holds the private key by recovering the premaster S (encrypted under its certified public key) and producing a correct Finished MAC. The Finished messages MAC the whole handshake, so if the attacker changed the offered suites, the MACs won't match.
</details>

<details markdown="block">
<summary>2. In the renegotiation attack, what is lost: confidentiality or integrity? Why?</summary>

Integrity. The attacker never reads the victim's data (it's inside the victim's own TLS session), but the server concatenates the attacker's prefix with the victim's request, so the request is modified.
</details>

<details markdown="block">
<summary>3. Why doesn't POODLE need to modify any handshake message?</summary>

The browser itself retried with lower protocol versions after failed connections. The attacker only had to break connections until it fell back to SSL 3.0.
</details>

<details markdown="block">
<summary>4. Explain how CRIME learns a secret without breaking the cipher.</summary>

The attacker injects guesses next to the secret before compression. If the guess matches, the compressor deduplicates it and the ciphertext is shorter. Watching lengths reveals the secret one character at a time.
</details>

<details markdown="block">
<summary>5. Why doesn't HSTS protect a user's very first visit, and what fixes it?</summary>

The HSTS header is only learned after one successful HTTPS response; a stripping attacker can intercept the first HTTP visit. The preload list builds the policy into the browser.
</details>

<details markdown="block">
<summary>6. Why does TLS 1.3 not stop ALPACA?</summary>

TLS authenticates the server name in the certificate, not which application service answers. If several services share a certificate, a valid TLS session can be redirected to the wrong service. Each service must enforce ALPN and SNI.
</details>
