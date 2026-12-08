---
layout: default
title: "L11 · PKI Security"
parent: PKI & TLS
nav_order: 1
---

# L11 · PKI Security
{: .no_toc }

Why public keys need authenticating, how certificates and CA hierarchies do it, why the CA trust model is fragile, and the fixes: revocation (CRL, OCSP, short-lived certs), notaries, and Certificate Transparency.
{: .fs-5 .fw-300 }

<details markdown="block">
  <summary>Table of contents</summary>
  {: .text-delta }
1. TOC
{:toc}
</details>

{: .objectives }
> - Explain what goes wrong if a public key isn't authenticated.
> - Describe certificates, CAs, CA hierarchies, and single-CA vs multi-CA PKI models.
> - Compare self-signed, DV and EV certificates.
> - Explain the "weakest link" problem with real breaches (eDellRoot, Symantec, compelled certificates).
> - Compare revocation methods: CRL, short-lived certs, OCSP (and stapling).
> - Explain Perspectives/Convergence and **Certificate Transparency** (Merkle tree, SCT, MMD, monitors).

---

## Why authenticate public keys?

- **Encryption:** Bob thinks $$pk$$ is Alice's but it is Eve's. Bob encrypts for Eve; Eve can read it and re-encrypt to Alice → **MITM**.
- **Signatures:** Bob and Charlie verify with Eve's key and believe Eve's message was signed by Alice.

## Certificates and CAs

A **certificate** is a signature binding an identity to a public key:

$$cert_{C \to A} = \{\text{Alice}, K_A\}_{K_C^{-1}}$$

(use an email address or URL if a name isn't specific enough). Alice sends $$(K_A, cert)$$; if Bob knows Charlie's public key $$K_C$$ **and trusts Charlie**, Bob believes $$K_A$$ is Alice's.

A certificate contains at least: **identity**, **public key**, **validity window**, **CA signature**; plus serial number, purpose, algorithms.

- The **CA** keeps a directory of public keys and its own key pair; the CA's public key must be distributed securely to everyone in advance.
- Since only the CA can produce a valid signature, the certificate is as good as hearing it directly from the CA.

### PKI models

| Model | Example | Limitations |
|:--|:--|:--|
| **Single CA** | One organisation or government; CA key installed on first day of work, USB stick, pre-installed | Doesn't scale globally; single point of failure |
| **Multiple CAs** | The web: browsers trust many roots (macOS/iOS 170+; IE 2012: **337 roots, 1,510 intermediates**) | Any CA can sign for **any** domain → weakest link |

### CA hierarchy

```mermaid
flowchart TB
  R["Root CA: Equifax<br/>(key in browser)"] -- "signs" --> T["Intermediate: GeoTrust"]
  R -- "signs" --> D["Intermediate: DigiTrust"]
  T -- "signs" --> I["IBM"]
  T -- "signs" --> G["Intermediate: Google IA"]
  G -- "signs" --> M["mail.google.com"]
```
<p class="figcap">The browser verifies the chain from the site's certificate up to a root it already trusts.</p>

### Certificate types

| Type | Validation | Cost (Symantec 2012) |
|:--|:--|:--|
| Self-signed | None; anyone can make one (OpenSSL) | Free |
| **Domain Validated (DV)** | Only that the applicant controls the domain; not that it's a real business | ~$400/yr, or free (Let's Encrypt) |
| **Extended Validation (EV)** | Strict identity checks; browser shows owner name (green bar) | $1,000–1,500/yr |

## Problems with the trust model

{: .key }
> **Security of the weakest link:** a breach of **any one** trusted CA lets an attacker issue a valid certificate for **any** site (e.g. `{mail.google.com, K_attack}`), compromising sites protected by every other CA.

| Incident | What happened |
|:--|:--|
| **eDellRoot** (2015) | Dell laptops shipped trusting a self-signed root CA **with its private key included**; anyone could mint certificates the laptops accepted (e.g. fake `www.paypal.com`) → MITM |
| CA breaches 2001–2015 | Many (and probably more concealed) |
| **Symantec** (2015) | Mis-issued **2,645** certificates for existing and unregistered domains |
| **Compelled certificates** | Governments force a CA to issue a sub-CA key/cert to law enforcement; commercial MITM boxes then intercept SSL (Soghoian & Stamm) |

## Revocation

Needed when a private key leaks, a CA mis-issues, or an employee leaves. Certificates are valid for years, so expiry alone is too slow.

| Method | How | Pros | Cons |
|:--|:--|:--|:--|
| **CRL** | CA publishes a list of revoked serials (hourly/daily/weekly; **delta CRLs** for changes) | Simple | Stale between updates; what if you miss an update? |
| **Short-lived certs** | Validity of a few days; servers renew daily | Timely; a revoked cert just isn't renewed | Heavy load on CAs and domain owners |
| **OCSP** | Client asks the CA's responder "good / revoked / unknown?" | Timely | Traffic to CAs; **privacy** (CA learns which sites you visit) |
| **OCSP stapling** | Server attaches a recent CA-signed, time-stamped OCSP response to its cert | Timely, private, no client→CA traffic | Server must support it |

## Detecting malicious certificates

### Perspectives (2008) and Convergence

- **Perspectives:** distributed **notary servers** fetch each site's certificate daily and keep its history. The browser asks several notaries (its choice): "is key K right for domain D?" → detects MITM and compelled certs, no single point of failure. Costs: an extra connection; notaries learn your browsing.
- **Convergence:** adds privacy with **2-step onion routing**: notary N1 knows **who** you are but not what you ask; N2 knows **what** you ask but not who. Cost: more latency.

### Certificate Transparency (Google, 2013–)

**Idea:** make **all** certificates public. Misbehaviour becomes visible.

- **Certificate logs (CLs):** public, verifiable, **append-only**; several run by Google, DigiCert, Cloudflare, … (logs themselves are **untrusted**).
- **Browsers reject certificates not in any log** (Chrome requires CT since April 2018; Safari too). An unlogged malicious cert is useless.
- Being in a log does **not** mean a cert is legitimate: CT helps **detect** mis-issuance quickly. **It is not a revocation mechanism** (still use CRL/OCSP).

**Merkle tree:** leaves are certificates; each parent is the hash of its children; the root = **tree head**, a summary of all certs. The log signs it: **STH** $$= \{TH\}_{K_{log}^{-1}}$$.
- **Proof of inclusion:** the sibling hashes on the path from a leaf to the root ($$O(\log n)$$).
- **Proof of consistency:** a newer tree includes the older one, with new entries after old ones → append-only.

(Downloading and comparing the whole log would work, but wastes huge resources.)

**SCT and MMD:**

```mermaid
sequenceDiagram
  participant CA as CA
  participant CL as Certificate log
  participant D as Domain server
  participant B as Browser
  CA->>CL: 1: submit certificate
  CL-->>CA: 2: SCT (signed promise to add within MMD, e.g. 24 h)
  CA->>D: certificate with embedded SCT
  B->>D: 3: Hello
  D-->>B: 4: certificate + SCT
  Note over B: reject if no valid SCT
```
<p class="figcap">The log promises inclusion within the maximum merge delay, so the certificate is usable immediately. The SCT can be embedded in the certificate, so servers need no changes.</p>

**Ecosystem:** monitors and auditors (CAs, domain owners, anyone) watch logs for improper certificates and for log misbehaviour: breaking append-only, missing the MMD, **showing different logs to different clients** (clients gossip signed tree heads).

**State and new concerns (2018):** ~33 % of connections support CT. **DNS leak**: non-public (sub)domains appear in logs → subdomain enumeration; attackers watch CT too. Plus: phishing domains are easy to spot.

{: .exam }
> Summary from the slides: the web PKI is a **delegated CA + oligarchy** model with too many trusted entities. CT is becoming the standard, but many PKI problems remain open.

---

## Flashcards

{% include flashcards.html decks="l11" %}

## Check yourself

<details markdown="block">
<summary>1. Why does a breach of one obscure CA threaten Gmail even if Google uses a different CA?</summary>

Browsers trust every root CA equally for every domain. The breached CA can sign a certificate for mail.google.com that browsers accept, enabling MITM.
</details>

<details markdown="block">
<summary>2. Compare OCSP and OCSP stapling on timeliness and privacy.</summary>

Both give fresh revocation status. With OCSP the client queries the CA, so the CA learns which sites the client visits and must handle the load. With stapling the server fetches the signed, time-stamped response and sends it with the certificate, so the client never contacts the CA.
</details>

<details markdown="block">
<summary>3. Does a certificate appearing in a CT log prove it is legitimate? What does CT actually achieve?</summary>

No. Malicious certificates can be logged. CT makes every certificate publicly visible (browsers reject unlogged ones), so domain owners and monitors can detect mis-issued certificates quickly and get them revoked.
</details>

<details markdown="block">
<summary>4. Why does the log give an SCT instead of an immediate proof of inclusion?</summary>

Keeping distributed, highly available logs consistent takes time. The SCT is a signed promise to add the certificate within the MMD (e.g. 24 h), so the certificate can be used immediately; failing to add it is detectable misbehaviour.
</details>

<details markdown="block">
<summary>5. What does Convergence add to Perspectives, and at what cost?</summary>

Privacy: two-hop onion routing means neither notary knows both who is asking and which site. Cost: extra latency and performance overhead.
</details>
