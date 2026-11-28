# VeriStamp product requirements

## Product overview

VeriStamp is a browser application for registering a PDF certificate's SHA-256 fingerprint on Solana Devnet and checking a PDF against that record later. The issuer signs a Solana Memo Program transaction containing a versioned VeriStamp record. A verifier supplies the transaction signature and a PDF; VeriStamp retrieves the transaction from Solana and compares the recorded digest with a digest computed in the verifier's browser.

The PDF stays on the user's device. The blockchain record contains a generated reference and the file fingerprint, not the document.

## Problem

Recipients often have no practical way to tell whether a digital certificate has changed since an issuer created it. Emailing the issuer or checking a central service can be slow, unavailable, or dependent on records controlled by one organization.

VeriStamp provides a public transaction that anyone can inspect and use as the source for a file-integrity comparison. It does not establish that the issuer is a real or authorized institution.

## Proposed solution

An issuer connects a wallet, selects a PDF, reviews and signs a transaction, and shares the resulting verification URL or QR code. A verifier opens that link, selects the purported original PDF, and checks whether its SHA-256 digest matches the transaction memo.

## Target users and personas

- **Certificate issuer:** An organization or individual that has a Solana wallet and wants to publish a tamper-evident fingerprint for a certificate.
- **Certificate recipient:** A person who receives a PDF and a transaction signature or QR code and wants to check whether the file matches the published record.
- **Independent reviewer:** A third party who wants to inspect the public record without an account or access to the issuer's browser history.

These are workflow roles, not identity categories verified by VeriStamp.

## Product goals

- Allow an issuer to register a PDF fingerprint through a real, wallet-signed Devnet transaction.
- Let a verifier retrieve the record using only its transaction signature and compare a locally selected PDF.
- Keep certificate bytes in the browser throughout both workflows.
- Make the difference between file-integrity evidence and issuer identity clear in the interface.
- Provide a shareable URL and QR code that work without the issuer's local history.

## MVP scope

The application includes home, `/issue`, `/verify`, `/history`, and `/getting-started` routes. It uses Solana Wallet Adapter with the Phantom adapter and auto-discovery of compatible wallet-standard wallets, browser Web Crypto for SHA-256, the Solana Memo Program for the record, localStorage for optional local history, and a QR code for sharing. A visible diagnostics panel reports Phantom detection, connection state, address, Devnet RPC health, and balance. The app checks the RPC genesis hash and refuses a non-Devnet endpoint.

The app is configured for Devnet. Registration requires a connected wallet, Devnet SOL for transaction fees, and user confirmation that Phantom is set to Solana Devnet. The wallet adapter does not expose Phantom's selected cluster. Verification reads the blockchain directly and does not depend on a wallet or registration history.

## Functional requirements

1. The application must let a user connect and disconnect Phantom or another detected compatible Solana wallet. It must show connection state, loading, rejected requests, missing extensions, and unsupported wallet states.
2. The application and all on-chain reads and transactions must use Solana Devnet. `NEXT_PUBLIC_SOLANA_NETWORK` accepts only `devnet`; `NEXT_PUBLIC_SOLANA_RPC_URL` can select a dedicated Devnet RPC. Before issuing or verifying, the app must confirm that the endpoint reports the Devnet genesis hash.
3. Issuance must check wallet balance, accept a non-empty PDF up to 10 MiB, calculate SHA-256 in the browser, and preview the generated reference and fingerprint before requesting approval.
4. Issuance must build a versioned memo in the form `VERISTAMP|v1|<certificate-reference>|<sha256-hex>`, set the wallet as fee payer and signer, submit to Devnet, and wait for confirmation before showing success.
5. After confirmation, the app must show the digest, certificate reference, issuer public key, actual transaction signature, Explorer link, verification URL, and QR code.
6. Verification must use the supplied signature to fetch a transaction from the configured Devnet RPC endpoint. It must not depend on wallet connection, localStorage, or a client-supplied digest.
7. Verification must check successful transaction status, the Memo Program instruction, the VeriStamp memo format, a valid SHA-256 field, and a signer attached to the memo instruction. The link must show the certificate reference after record retrieval, before a PDF is selected.
8. The verifier must compute the selected file's digest locally and show `VERIFIED` only when it matches the fetched memo. A different digest must show `MISMATCH`.
9. Missing or invalid records, pending transactions, and RPC failures must be distinguishable from a successful match.
10. The app may store the last 50 confirmed registrations in the current browser's localStorage. The history must not be required for independent verification.
11. A confirmed registration must provide a URL with the transaction signature in the `sig` query parameter and a downloadable QR code pointing to that URL.
12. The `/getting-started` page and in-app Help link must explain Phantom setup, Devnet funding, registration, verification, and common errors.

## Issuance workflow

1. The issuer opens `/issue`, connects a wallet, and confirms Phantom is configured for Devnet. The site cannot inspect Phantom's selected cluster; the issuer confirms it manually.
2. The issuer selects a PDF. The application checks its reported MIME type or `.pdf` extension, non-zero size, and 10 MiB limit.
3. The browser reads the PDF bytes, computes a lowercase, 64-character SHA-256 digest using `crypto.subtle`, and previews the digest and generated reference.
4. The app checks the configured RPC genesis hash and wallet balance before enabling registration.
5. The app requests a recent Devnet blockhash, creates a Memo Program instruction with the connected wallet as fee payer and required signer, and submits the transaction through Wallet Adapter.
6. The wallet asks the issuer to approve and pay the network fee. VeriStamp displays success only after Devnet confirmation reports no transaction error.
7. The app builds the verification URL and QR code, then attempts to add the record to local browser history.

Acceptance: the confirmed signature resolves to a successful Devnet transaction whose signed Memo Program instruction contains the same reference and digest. A failed or rejected transaction must not be represented as a confirmed registration.

## Verification workflow

1. A recipient opens `/verify` or follows a shared URL containing `?sig=...`. VeriStamp fetches the transaction from Devnet and displays the reference before file selection.
2. The recipient selects the PDF to check. No wallet is needed.
3. The app validates the signature's input format and queries Solana for signature status and transaction data.
4. It rejects failed transactions and transactions without a valid, signed VeriStamp memo. An unconfirmed transaction is presented as pending. RPC errors must appear as network errors.
5. The browser hashes the selected PDF and compares its digest with the on-chain digest.
6. The result is `VERIFIED` for an equal digest and `MISMATCH` otherwise. The record details and an Explorer link are displayed when a valid confirmed record is available.

Acceptance: an unchanged byte-for-byte file matches; a changed file does not. Re-exporting or changing metadata can change the digest and therefore can produce a mismatch.

## User stories and acceptance criteria

- As an issuer, I can register a file only after I approve a wallet transaction, so I can see the exact action I am authorizing.
- As an issuer, I can share a verification link that does not require the recipient to use my browser or account.
- As a recipient, I can verify a file using the transaction signature and my local copy of the PDF.
- As a recipient, I can tell the difference between a mismatch, a bad record, a pending transaction, and an RPC outage.
- As a user, I can see that VeriStamp checks file integrity and does not authenticate the real-world issuer.

## Security and privacy requirements

- Do not upload PDF bytes to an application server or include them in the transaction.
- Do not request, store, or transmit wallet private keys or seed phrases.
- Treat the transaction and memo as public. A digest can reveal whether a guessed document matches, so issuers should consider this before publishing.
- Use only a public Devnet RPC endpoint in browser configuration. Any provider credential embedded in a public URL is exposed to clients and needs provider-side restrictions.
- Verify against transaction data fetched from Solana, not localStorage or values supplied by the verification URL other than the signature.
- Describe the signer only as a wallet address. A signature proves that the wallet authorized the transaction; it does not prove the holder's legal identity or authority to issue a certificate.

## Non-functional requirements and constraints

- The application is a Next.js App Router client-facing web app deployed to Vercel.
- Browser support must include Web Crypto and a Solana Wallet Adapter-compatible browser wallet. Phantom is configured, and compatible wallet-standard wallets are auto-discovered.
- The MVP is Devnet-only and depends on Solana RPC availability and rate limits. The application validates the Devnet genesis hash; the user must select Devnet in Phantom because the wallet adapter does not expose its selected cluster.
- Selected files are limited to 10 MiB in the current UI.
- No application backend, account system, or database is required for the MVP.
- A production deployment and a full live-wallet workflow still require explicit external validation; local builds alone do not prove that the Devnet workflow works.

## What verification establishes

A matching SHA-256 digest is strong evidence that the checked bytes match the bytes represented by the published fingerprint, subject to the security properties of SHA-256 and the trustworthiness of the record retrieval. It does not prove who created the PDF, whether the issuer is accredited, whether the certificate's claims are true, or whether the wallet belongs to the named organization.

## MVP exclusions

- Issuer identity verification, accreditation checks, and key management.
- PDF storage, download hosting, or server-side PDF processing.
- A global searchable registry, user accounts, or a server-backed registration history.
- Mainnet support, custom Solana programs, Rust/Anchor, and Solidity contracts.
- Revocation, expiry, replacement, bulk issuance, and institutional administration.
- Claims of legal validity, academic accreditation, or fraud prevention beyond file-integrity comparison.

## Future improvements

After the live MVP workflow is stable, consider issuer identity profiles, revocation or supersession records, managed RPC configuration, broader wallet support, automated tests for memo parsing and verification states, and a backend index for opt-in organization-level search. Each addition requires a separate privacy and trust review.

## Success criteria

- A real Phantom-signed Devnet transaction can be submitted and confirmed.
- A fresh browser session can fetch that transaction using the shared signature, without local history.
- The original PDF yields `VERIFIED`; a changed PDF yields `MISMATCH`.
- RPC failure, invalid record, and pending states are not shown as a successful verification.
- No PDF bytes or wallet secrets are sent to VeriStamp's application infrastructure.
- TypeScript validation, linting if configured, and the production build complete successfully.
- End-to-end wallet and browser checks are recorded only after someone actually performs them.
