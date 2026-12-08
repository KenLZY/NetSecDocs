---
layout: default
title: "L2 · Crypto Refresher"
parent: Foundations
nav_order: 2
---

# L2 · Crypto Refresher
{: .no_toc }

The primitives every protocol in this course is built from: stream and block ciphers, modes, MACs, authenticated encryption, public-key crypto and hash functions.
{: .fs-5 .fw-300 }

<details markdown="block">
  <summary>Table of contents</summary>
  {: .text-delta }
1. TOC
{:toc}
</details>

{: .objectives }
> - Explain why reusing a stream-cipher keystream (or IV) is fatal, and why ciphertext can be modified.
> - Compare ECB, CBC and CTR modes; define semantic security.
> - Explain why **encryption does not give integrity**, and how MACs and authenticated encryption fix it.
> - Compare Encrypt-and-MAC, MAC-then-Encrypt and Encrypt-then-MAC.
> - Describe public-key encryption, signatures, Diffie–Hellman and RSA.
> - State the three hash properties and their attack costs, including the **birthday bound**.

---

## The primitives

| Family | Primitive | Gives you |
|:--|:--|:--|
| Symmetric (shared key) | Block cipher (PRP), stream cipher (PRG) | Confidentiality |
| | MAC | Integrity + authenticity |
| | Authenticated encryption | Both |
| Asymmetric (key pair) | Public-key encryption | Confidentiality without a shared secret |
| | Digital signature | Integrity, authenticity, **non-repudiation** |
| | Diffie–Hellman | Shared key over a public channel |
| Unkeyed | One-way function, cryptographic hash | Fingerprints, building block for MACs/signatures |

Notation: $$E_K(p)=c$$, $$D_K(c)=p$$, and $$\{p\}_K$$ for $$E_K(p)$$.

## Stream ciphers

- **One-time pad:** $$c_i = k_i \oplus p_i$$ with a fresh random key stream per message. Perfectly secure **only if the key stream is never reused**.
- Practical stream ciphers expand a short seed with a **PRG**: $$c = p \oplus \mathrm{PRG}(K, IV)$$; send $$IV$$ with $$c$$. Examples: RC4, AES-CTR.

### What goes wrong

{: .formula }
> **Keystream reuse:** $$c_1 \oplus c_2 = (p_1 \oplus ks) \oplus (p_2 \oplus ks) = p_1 \oplus p_2$$
>
> The key cancels out, leaving the XOR of two plaintexts, which is easy to analyse. With a known $$p_1$$ you get $$p_2$$ directly. So **never reuse an IV** with the same key (this kills WEP in L18).

**Ciphertext modification (malleability):** flipping bit $$i$$ of $$c$$ flips bit $$i$$ of the decrypted $$p$$. Example: $$p=1, k=0 \Rightarrow c=1$$; attacker sets $$c=0$$, receiver decrypts $$p=0$$. Defence: authenticate the ciphertext.

## Block ciphers and modes

A block cipher is a **pseudo-random permutation**: each key defines a one-to-one map from input block to output block. Pad the last block (e.g. PKCS#7). Use keys of **at least 128 bits**. Examples: DES (old), RC5, **AES** (Rijndael; NIST 2001; 128/192/256-bit keys; AES-NI ≈ 3.5 cycles/byte).

| Mode | Encryption | Semantic security | Parallel? | Notes |
|:--|:--|:--|:--|:--|
| **ECB** | $$C_j = E_K(P_j)$$ | **No** | Yes | Equal plaintext blocks → equal ciphertext blocks (the "ECB penguin") |
| **CBC** | $$C_j = E_K(P_j \oplus C_{j-1})$$, $$C_0 = IV$$ | Yes | Enc **no**, dec **yes** | Decrypt: $$P_j = D_K(C_j)\oplus C_{j-1}$$ |
| **CTR** | $$C_j = E_K(X_j)\oplus P_j$$, $$X_j = IV + j - 1$$ | Yes | Yes (both) | Turns block cipher into a stream cipher |
| CFB, OFB | — | Yes | — | Also stream-cipher modes |

{% include fig.html src="l02-cbc-ctr.svg" caption="CBC chains each block into the next; CTR encrypts a counter and XORs, so blocks are independent." %}

{: .key }
> **Semantic security:** an attacker who must guess one plaintext bit can do no better than random, even if the same message is encrypted repeatedly. In short: **the same plaintext must produce a different ciphertext each time**. That is why CBC and CTR need a fresh IV.

## Encryption ≠ integrity

{: .warning }
> "Encryption hides the content, so an attacker can't modify it meaningfully." **False.**
> - **CTR:** flip a ciphertext bit → the same plaintext bit flips.
> - **CBC:** flip a bit of the **IV** → the same bit of the **first plaintext block** flips.

### MACs

$$t = \mathrm{MAC}(K_{AB}, M)$$; A sends $$(M, t)$$ to B, who recomputes and compares.

| MAC | Construction | Caveat |
|:--|:--|:--|
| **HMAC** | $$\mathrm{H}\big((K\oplus opad)\,\Vert\,\mathrm{H}((K\oplus ipad)\,\Vert\, M)\big)$$, ipad = 0x36…, opad = 0x5C… | — |
| **CBC-MAC** | CBC with $$IV = 0$$; last block is the tag | Secure only for **fixed-length** messages (extension attack) |

### Authenticated encryption

Goal: semantic security **and** ciphertext integrity (attacker cannot create a ciphertext that decrypts).

| Composition | Sends | Used by | Verdict |
|:--|:--|:--|:--|
| Encrypt-and-MAC | $$E(k_E, m) \Vert S(k_I, m)$$ | SSH | MAC of plaintext is deterministic: **same m → same tag** → not semantically secure |
| MAC-then-Encrypt | $$E(k_E, m \Vert S(k_I, m))$$ | SSL/TLS ≤ 1.2 | Receiver decrypts before authenticating → **padding-oracle** attacks (L12) |
| **Encrypt-then-MAC** | $$c = E(k_E,m)$$, send $$c \Vert S(k_I, c)$$ | IPsec | Recommended: reject forgeries before decrypting |

## Public-key cryptography

- Key pair $$(pk, sk)$$; only $$sk$$ is secret.
- **Encryption:** anyone with $$pk$$ encrypts; only $$sk$$ decrypts.
- **Signature:** only $$sk$$ signs $$\sigma = \mathrm{Sign}_{sk}(m)$$; anyone verifies with $$pk$$ → **public verifiability** and **non-repudiation**.
- Both assume $$pk$$ arrived over an **authenticated** channel. If not, a MITM can substitute its own key → **PKI** (L11).

### Diffie–Hellman

{: .formula }
> Public: large prime $$p$$, generator $$g$$. Alice picks secret $$a$$, Bob picks $$b$$.
>
> $$A \to B: g^a \bmod p, \quad B \to A: g^b \bmod p$$
>
> Both compute $$g^{ab} \bmod p$$. Secure against an **eavesdropper** because of the **discrete logarithm problem**, but **unauthenticated DH is open to MITM** (fixed by signing, e.g. STS in L15).

### RSA

{: .formula }
> Secret primes $$p, q$$; $$N = pq$$; $$\varphi(N) = (p-1)(q-1)$$. Pick $$e$$ coprime to $$\varphi(N)$$; find $$d$$ with $$ed \equiv 1 \pmod{\varphi(N)}$$ (extended Euclid).
> Public key $$(N, e)$$; private key $$(p, q, d)$$.
> - Encrypt $$C = M^e \bmod N$$; decrypt $$M = C^d \bmod N$$
> - Sign $$\Sigma = M^d \bmod N$$; verify $$\Sigma^e \equiv M \pmod N$$
>
> Works because $$M^{ed} = M^{1+v\varphi(N)} \equiv M$$ (Euler). Security rests on factoring being hard.

{: .example }
> $$p=3, q=11 \Rightarrow N=33, \varphi=20$$. Choose $$e=3$$; $$d=7$$ since $$3\cdot7=21\equiv1 \pmod{20}$$. Encrypt $$M=4$$: $$C=4^3=64\equiv 31$$. Decrypt: $$31^7 \bmod 33 = 4$$. ✓

### Certificates (preview of L11)

A certificate binds **identity + public key + validity period**, signed by a **CA**. Verify the CA signature and the expiry. CAs also publish **CRLs** to revoke certificates.

### Symmetric vs asymmetric

| | Symmetric | Asymmetric |
|:--|:--|:--|
| Keys needed | Pairwise shared secrets | Authentic public key |
| Key size for high security (2020) | ~86 bits (use 128) | 2048-bit RSA |
| Speed (1 GHz CPU) | ~10⁶ ops/s; 10× faster in HW | ~100 signs/s, ~1000 verifies/s (RSA); little HW gain |

**Hence hybrid crypto:** public-key to agree a session key, symmetric crypto for the bulk data (TLS, IPsec, Tor).

## Hash functions

$$H: \{0,1\}^* \to \{0,1\}^\ell$$, public and efficient. A **cryptographic** hash also needs:

| Property | Attacker's task | Generic cost ($$n$$-bit output) |
|:--|:--|:--|
| **P3 Preimage resistance** (one-way) | Given $$y$$, find $$x$$ with $$H(x)=y$$ | ~$$2^{n-1}$$ trials |
| **P2 Second-preimage** (weak collision) | Given $$x$$, find $$x'\neq x$$, $$H(x')=H(x)$$ | ~$$2^{n-1}$$ trials |
| **P1 Collision** (strong collision) | Find any $$x \neq x'$$ with $$H(x)=H(x')$$ | ~$$2^{n/2}$$ trials (**birthday**) |

Why it matters: signatures are computed on $$H(m)$$. With a collision $$H(m)=H(m')$$, a signature on $$m$$ is also valid for $$m'$$.

### Birthday bound

{: .formula }
>
> $$P[\text{collision after } m \text{ trials}] \approx 1 - e^{-m^2/2^{n+1}}$$
>
> - 50 %: $$m \approx 1.17 \cdot 2^{n/2}$$
> - 90 %: $$m \approx 2.146 \cdot 2^{n/2}$$

{% include fig.html src="l02-birthday.svg" caption="Collision probability against the number of hashes, in multiples of 2^(n/2)." %}

{: .example }
> **Birthdays:** $$1.17\sqrt{365} \approx 22.4$$ people for a 50 % shared birthday.
> **40-bit hash:** 50 % → $$1.17 \cdot 2^{20} = 1{,}226{,}833$$ hashes; 90 % → $$2.146 \cdot 2^{20} = 2{,}250{,}244$$. A GPU computes ~10⁸ hashes/s, so this takes milliseconds. **Output size matters.**

**SHA-1:** 160-bit output → 80-bit collision strength. Attacks: 2⁶⁹ (2005), 2⁶¹ (2010), real PDF collision at 2⁶³ (2017: 6,500 CPU-years / 110 GPU-years). Being retired by 2030.

---

## Flashcards

{% include flashcards.html decks="l02" %}

## Check yourself

<details markdown="block">
<summary>1. Two messages were encrypted with the same keystream. You know p₁ = "ATTACK AT DAWN". What can you recover?</summary>

$$c_1 \oplus c_2 = p_1 \oplus p_2$$, so $$p_2 = c_1 \oplus c_2 \oplus p_1$$: the whole second message (up to the length of $$p_1$$), without ever learning the key.
</details>

<details markdown="block">
<summary>2. Why is ECB not semantically secure, and why is CBC encryption not parallelisable while decryption is?</summary>

ECB maps equal plaintext blocks to equal ciphertext blocks, leaking structure. CBC encryption needs $$C_{j-1}$$ before computing $$C_j$$; decryption $$P_j = D_K(C_j)\oplus C_{j-1}$$ only needs ciphertext blocks, which are all available.
</details>

<details markdown="block">
<summary>3. Why is Encrypt-and-MAC not semantically secure even if the encryption is?</summary>

The tag is a deterministic MAC of the plaintext, sent in the clear. Encrypting the same $$m$$ twice gives the same tag, so an observer learns that two messages are equal.
</details>

<details markdown="block">
<summary>4. RSA with p = 5, q = 11, e = 3. Find d and encrypt M = 2.</summary>

$$N=55, \varphi=40$$. $$3d \equiv 1 \pmod{40} \Rightarrow d=27$$ ($$81 = 2\cdot40+1$$). $$C = 2^3 = 8$$. Check: $$8^{27} \bmod 55 = 2$$.
</details>

<details markdown="block">
<summary>5. A 64-bit hash: roughly how many evaluations for a 50 % chance of a collision, and for a preimage?</summary>

Collision: $$1.17 \cdot 2^{32} \approx 5 \times 10^9$$ (seconds on a GPU). Preimage: ~$$2^{63} \approx 9 \times 10^{18}$$.
</details>
