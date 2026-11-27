# VeriStamp Project Audit

## Repository findings

### Critical

- The initial build could not resolve `next` because dependencies were not fully installed. Dependency declarations and package lock state are now being repaired.
- Verification must trust only a successful, confirmed Solana transaction. The verifier now checks signature status, transaction success, the Memo Program, the v1 memo format, and a required transaction signer.
- Verification RPC failures are represented explicitly and never treated as a successful or mismatched record.

### High

- The application was declared for React 18 with Next.js 15.0.3; dependencies have been aligned to maintained Next.js 15 and React 19 versions.
- The unused wallet-adapter-wallets package was removed. Phantom remains the default direct wallet adapter.
- The Google-hosted/Next font setup can fail during offline builds; the layout now uses system fonts.
- Next.js webpack fallback overrides for crypto and network modules were unnecessary and have been removed.

### Medium

- PDF processing is local only. Both issue and verify enforce PDF MIME/name and a 10 MB size limit.
- Registration history is browser-local and is clearly identified as not a global issuer database.
- Public verification links contain only the transaction signature.
- The RPC endpoint must be HTTPS and public in browser code. Private keys and secrets must not be configured in Next.js public variables.

## Implementation checklist

1. [Done] Repair and normalize dependencies.
2. [Done] Use Solana Devnet with a configurable public RPC endpoint.
3. [Done] Build versioned `VERISTAMP|v1|CERTIFICATE_REFERENCE|SHA256_HASH` memo transactions.
4. [Done] Sign and submit transactions with the connected wallet.
5. [Done] Confirm transactions and persist browser-local registration history.
6. [Done] Fetch and validate actual transactions for public verification links.
7. [Done] Validate Memo Program instructions, successful status, memo format, hash, and signer.
8. [Done] Display VERIFIED, MISMATCH, INVALID RECORD, PENDING, and NETWORK ERROR states.
9. [Done] Generate and download QR codes and provide Explorer links.
10. [Done] Document local setup and Vercel deployment.
11. [Pending real credentials] Execute wallet/Devnet and deployed-browser workflow tests.

## Security validation

- PDF bytes are never uploaded or sent to an application server.
- No wallet private key is requested or stored.
- Verification does not read the browser-local registration history.
- A hash match proves byte-level identity with the registered file. It does not prove issuer identity or institutional legitimacy.
- Re-exporting, metadata changes, compression, or PDF editing can change the SHA-256 hash.
