# VeriStamp AI starter

## Project summary

VeriStamp records a PDF certificate's SHA-256 fingerprint in a signed Solana Devnet Memo Program transaction. A recipient can use the transaction signature to retrieve the public record and compare a local PDF against it. The PDF remains in the browser. A match checks file integrity; it does not verify the issuer's real-world identity, authority, accreditation, or the truth of the certificate's claims.

## Architecture

The app uses Next.js 15 App Router, React 18, TypeScript, and Tailwind CSS. Client components use Web Crypto for hashing and Solana Wallet Adapter with Phantom plus wallet-standard discovery for signing. `@solana/web3.js` submits transactions and retrieves them from the configured Devnet RPC endpoint. The app checks the endpoint's genesis hash before chain operations. The memo format is `VERISTAMP|v1|<reference>|<sha256-hex>`. The transaction signature is used in `/verify?sig=...`; the verifier fetches the transaction from Solana and does not need a wallet or issuer history.

No custom Rust/Anchor or Solidity program is used. There is no API server or database. Registration history is a localStorage convenience and is not authoritative.

## Repository map

- `app/`: Home, issue, verify, history, getting-started routes, root layout, and global styles.
- `components/`: Page workflows and shared UI. Start with `IssueCertificate.tsx`, `VerifyCertificate.tsx`, `WalletContextProvider.tsx`, `WalletDiagnostics.tsx`, and `GettingStarted.tsx`.
- `lib/crypto.ts`: Browser SHA-256 and formatting helpers.
- `lib/memo.ts`: Memo encoding/parsing, transaction lookup, and hash comparison.
- `lib/solana.ts`: Devnet-only configuration, genesis validation, Memo Program ID, and Explorer URLs.
- `lib/storage.ts`: Browser-local registration history.
- `docs/prd.md`: Product requirements and behavioral scope.
- `docs/architecture.md`: Current implementation architecture and trust boundaries.
- `docs/dev_plan.md`: Delivery phases and evidence-based status.
- `docs/buildcontextmemory.json`: Concise machine-readable project context.
- `README.md`: Setup and Vercel deployment instructions.

## Current implementation status

Source code includes Phantom detection through Wallet Adapter, standard wallet discovery, connection/disconnection UI, Devnet RPC and balance diagnostics, an onboarding guide, PDF hashing and preview, a wallet-signed Memo transaction flow, confirmation, chain-backed verification, verification states, an SVG QR code, and local history. The app's RPC cluster is checked against the Devnet genesis hash. Phantom's selected cluster is not exposed to the site, so the user must select Devnet in Phantom and confirm it in the issue readiness panel.

TypeScript validation and the production build pass. The `/verify` query has a Suspense boundary, and the verification URL loads the record before the PDF is selected. No automated test script is declared. A real Chrome Phantom connection, signed Devnet transaction, fresh-session verification of original and modified PDFs, and Vercel deployment remain unverified.

## Environment setup

Use the Node.js version supported by the project and the npm version available in the repository environment. Copy `.env.example` to `.env.local` if a custom public RPC URL is needed. The supported product network is Solana Devnet.

- `NEXT_PUBLIC_SOLANA_NETWORK=devnet`: the only supported network value.
- `NEXT_PUBLIC_SOLANA_RPC_URL`: optional public HTTPS Devnet JSON-RPC URL. If unset, source uses `https://api.devnet.solana.com`. The app checks its genesis hash. Any key embedded in the URL is visible in the browser.
Never put private keys, seed phrases, or server-only secrets in source or any `NEXT_PUBLIC_*` variable.

Once `package.json` is valid and dependencies are installed:

```powershell
npm ci
npm run dev
npm run lint
npm run build
```

`npm run lint` currently runs `tsc --noEmit`; it is a TypeScript check, not a separate ESLint run. Do not repeat an installation attempt without identifying the cause of the previous failure. Do not delete `node_modules` or configuration files as a first response.

## Important workflow details

### Registration

The issuer connects a wallet, confirms Phantom's Devnet setting, and checks RPC health and balance. The issuer selects a non-empty PDF up to 10 MiB. The browser computes SHA-256 and previews the digest and reference. Wallet Adapter requests approval for the Memo Program transaction, which explicitly uses the connected wallet as fee payer and signer. The app waits for confirmation before displaying the signature, reference, digest, verification URL, and QR code. History is saved locally when available.

### Verification

The verifier opens the signature link or enters a signature. VeriStamp fetches the transaction and shows its certificate reference before the verifier selects a PDF. The browser validates the transaction result, Memo Program, memo format, and signer, then hashes the local file. Matching bytes produce `VERIFIED`; different bytes produce `MISMATCH`. Invalid records, unconfirmed transactions, and network failures have separate states. A wallet is not required.

## Development rules for future agents

1. Inspect source, docs, package metadata, and `git status` before editing.
2. Preserve working architecture unless a concrete requirement justifies a change.
3. Do not present planned or untested functionality as complete.
4. Do not simulate wallet transactions, Solana reads, or verification outcomes.
5. Never expose credentials, seed phrases, private keys, or PDF contents.
6. Do not delete dependencies, lockfiles, or configuration files unnecessarily.
7. Avoid repeated or unbounded terminal commands. Make at most one controlled install attempt after inspection, then record its exact result.
8. Run relevant checks and state their actual outcomes before reporting completion.
9. Update the product, architecture, and development docs when behavior or architecture changes.
10. Keep changes focused and follow existing TypeScript and App Router patterns.

## Outstanding work

Test Phantom signing on Devnet, verify the registered signature from a clean browser session with both the original and a modified PDF, then deploy to Vercel. Do not claim a live test until it has been run.
