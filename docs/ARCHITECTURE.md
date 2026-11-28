# VeriStamp architecture

## Architecture overview

VeriStamp is a browser-first Next.js application. The browser handles PDF selection, SHA-256 hashing, wallet interaction, verification requests, QR generation, and optional history storage. Solana Devnet is the public record store. There is no VeriStamp API server or database in the current implementation.

```mermaid
flowchart LR
  Issuer[Issuer browser] -->|PDF bytes stay local| Issue[Next.js issue UI]
  Issue -->|SHA-256 digest and memo instruction| Wallet[Phantom via Wallet Adapter]
  Wallet -->|signed transaction| RPC[Solana Devnet RPC]
  RPC --> Chain[Solana ledger / Memo Program]
  Issue -->|signature URL and QR| Recipient[Verifier browser]
  Recipient -->|signature lookup| RPC
  Recipient -->|local PDF digest comparison| Result[Verification result]
  History[Browser localStorage] -. optional local list .-> Issue
```

## Technology stack

- Next.js 15 App Router, React 18, and TypeScript provide the routed web application and client components.
- Tailwind CSS 3 provides styling.
- `@solana/web3.js` handles RPC access, public keys, and transaction instructions.
- Solana Wallet Adapter React and its UI packages connect Phantom, auto-discover wallet-standard wallets, and request signatures.
- Browser Web Crypto computes SHA-256 without a hashing service.
- `qrcode.react` renders the verification URL as an SVG QR code. `lucide-react` supplies icons; `clsx` builds conditional classes; `bs58` decodes compiled memo instruction data.

The declared versions and installed tree can differ until dependency installation is completed and checked. `package.json` is the source of declared dependency ranges; the lockfile, when present, pins the resolved tree.

## Application and component structure

- `app/layout.tsx` sets metadata and provides the wallet context.
- `app/page.tsx` renders the home page.
- `app/issue/page.tsx`, `app/verify/page.tsx`, `app/history/page.tsx`, and `app/getting-started/page.tsx` mount their corresponding workflows.
- `components/IssueCertificate.tsx` checks Devnet and balance readiness, previews the digest and reference, submits a memo transaction, confirms it, and renders the receipt and QR code.
- `components/VerifyCertificate.tsx` fetches a record from a signature before PDF selection, then compares local file bytes and renders result states.
- `components/WalletContextProvider.tsx` configures the Devnet RPC endpoint, Phantom adapter, wallet-standard discovery, wallet modal, and adapter error feedback.
- `components/WalletButton.tsx` presents connect, copy-address, and disconnect actions.
- `components/WalletDiagnostics.tsx` reports wallet detection, connection, public address, Devnet RPC status, SOL balance, and transaction readiness.
- `components/GettingStarted.tsx` documents Phantom setup, Devnet funding, registration, verification, and common errors in the app.
- `components/RegistrationHistory.tsx` displays and edits the current browser's local history.
- `components/Navbar.tsx`, `Hero.tsx`, `HowItWorks.tsx`, and `Footer.tsx` form the shared site UI.
- `lib/crypto.ts` contains Web Crypto hashing and formatting helpers.
- `lib/memo.ts` builds and parses the VeriStamp memo, constructs the instruction, retrieves transaction data, and compares hashes.
- `lib/solana.ts` defines the Memo Program ID, Devnet configuration and genesis hash validation, RPC connection, and Explorer links.
- `lib/storage.ts` reads and writes local registration history.

## Data flow

The original PDF is read as a browser `File` and converted to an `ArrayBuffer` only for hashing. The 64-character lowercase hex digest and generated certificate reference form a UTF-8 memo string. That memo, a recent Devnet blockhash, and the connected public key form the transaction. The wallet is explicitly configured as fee payer and signer. The browser submits it through the configured RPC endpoint after checking its genesis hash.

The memo is public and contains `VERISTAMP|v1|<certificate-reference>|<sha256-hex>`. The transaction signature acts as a lookup handle, not as the certificate itself. A QR code and URL encode the signature. Verification downloads transaction metadata from Solana, extracts the memo, hashes the verifier's local file, and compares the two digests.

## Certificate issuance sequence

```mermaid
sequenceDiagram
  participant I as Issuer
  participant UI as IssueCertificate
  participant W as Phantom wallet
  participant RPC as Solana Devnet RPC
  participant LS as Browser localStorage
  I->>UI: Select PDF
  UI->>UI: Validate PDF, hash bytes, and preview reference
  UI->>RPC: Check Devnet genesis and wallet balance
  UI->>RPC: Request recent blockhash
  UI->>W: Request signature for Memo transaction
  W->>I: Show transaction approval
  I->>W: Approve
  W->>RPC: Sign and submit transaction
  RPC-->>UI: Transaction signature
  UI->>RPC: Confirm signature
  RPC-->>UI: Confirmation status
  UI->>LS: Save confirmed registration (best effort)
  UI-->>I: Show signature, verify URL, and QR
```

## Certificate verification sequence

```mermaid
sequenceDiagram
  participant V as Verifier
  participant UI as VerifyCertificate
  participant RPC as Solana Devnet RPC
  V->>UI: Open URL / enter signature
  UI->>RPC: Check Devnet genesis and fetch transaction
  RPC-->>UI: Valid record and certificate reference
  V->>UI: Select PDF
  UI->>RPC: Get signature status
  RPC-->>UI: Status and slot
  UI->>RPC: Fetch confirmed transaction
  RPC-->>UI: Transaction message and metadata
  UI->>UI: Check transaction success, Memo Program, format, and signer
  UI->>UI: Hash selected PDF locally
  UI->>UI: Compare file digest with memo digest
  UI-->>V: VERIFIED, MISMATCH, INVALID_RECORD, PENDING, or NETWORK_ERROR
```

## Solana transaction design

### Memo Program

The app uses Solana's existing Memo Program. A Memo instruction can carry the short VeriStamp record directly in the transaction, so the MVP does not need a custom account schema, program deployment, upgrade authority, Rust/Anchor toolchain, or separate indexing service. The wallet public key is included as a required signer on the instruction.

The format is versioned to allow later parsing changes: `VERISTAMP|v1|<certificate-reference>|<sha256-hex>`. `lib/memo.ts` checks the app identifier, version, field count, and digest format. Verification also requires a successful transaction and a signer associated with the memo instruction.

No Solidity code is used because the application targets Solana, not an EVM chain. A custom Rust/Anchor program may be justified later for enforced business rules or stateful revocation, but it is unnecessary for the current immutable fingerprint record.

### Wallet signing

`WalletContextProvider` installs the Phantom adapter and connects Wallet Adapter to the configured endpoint. Wallet Adapter also discovers compatible wallet-standard wallets. During issuance, `IssueCertificate` obtains the latest confirmed blockhash, sets the connected wallet as fee payer and Memo instruction signer, then calls the wallet adapter's `sendTransaction`. Private keys remain inside the wallet. The interface distinguishes connection, cancellation, submission, confirmation, and failure states.

### RPC communication

`lib/solana.ts` creates a `Connection` with confirmed commitment. `NEXT_PUBLIC_SOLANA_NETWORK` accepts only `devnet`. `NEXT_PUBLIC_SOLANA_RPC_URL` can select a dedicated provider's Devnet endpoint; otherwise the application uses `https://api.devnet.solana.com`. The same endpoint is supplied to Wallet Adapter and direct verification. Before issue or verification, the app checks `getGenesisHash()` against Devnet's genesis hash. Public RPCs can impose rate limits or have incomplete indexing, so an unavailable transaction must not be treated as a valid record.

The application targets Devnet. The wallet adapter does not expose Phantom's selected cluster to the website, so the user must enable Testnet Mode and select Solana Devnet in Phantom. The issue page requires the user to confirm this setting. The app RPC is independently verified, and its Devnet blockhash prevents accidental Mainnet submission. A public RPC URL is browser-visible. Any API token embedded in it is not a server-side secret and should have provider-side restrictions.

## SHA-256

`lib/crypto.ts` reads the selected file's bytes with `File.arrayBuffer()` and calls `crypto.subtle.digest("SHA-256", ...)`. The result is encoded as lowercase hexadecimal. Verification repeats this calculation on the verifier's local file; it does not accept a digest supplied by the URL or browser history.

Hash equality is byte-level equality. A metadata edit, compression, re-export, or other byte change can cause a mismatch even when the document looks the same.

## QR and verification URLs

The issue component builds `/verify?sig=<transaction-signature>` from `window.location.origin`. `qrcode.react` renders that URL as SVG and the UI offers a download. Since the URL carries only a signature, another browser can retrieve the transaction independently. It does not carry the PDF, hash, issuer identity, or local history.

## Browser storage

`lib/storage.ts` stores up to 50 registration entries in localStorage. It is a convenience for the same browser profile and can be cleared or removed by the user. It is neither authoritative nor synchronized. The verification route fetches and validates the transaction independently of localStorage.

## Environment configuration

- `NEXT_PUBLIC_SOLANA_NETWORK` must be `devnet`; any other value blocks chain operations.
- `NEXT_PUBLIC_SOLANA_RPC_URL` is optional and should be a public HTTPS Solana Devnet JSON-RPC endpoint. If unset, the source uses Solana's Devnet endpoint.
- The application checks the RPC genesis hash before reads and issuance. A custom endpoint must report the Devnet genesis hash.

Phantom's selected network is not exposed through the wallet adapter. The user must enable Testnet Mode, select Solana Devnet, and confirm the setting in the issue readiness panel. Do not put wallet secrets or server-only credentials in `NEXT_PUBLIC_*` variables. Keep local environment files out of version control.

## Security model and privacy boundaries

The browser is trusted to compute and display the digest correctly; there is no remote attestation of the user's browser. Solana transaction signatures establish that a wallet signed the transaction. They do not identify a natural person or institution. The memo and digest are public, and a known or guessable PDF can be checked against its digest.

The PDF is not intentionally sent to VeriStamp or written to localStorage. It is read by the browser for hashing. The wallet controls transaction authorization and fee payment. Verification relies on chain data fetched from the configured RPC, so RPC availability and correctness are operational dependencies.

## Error handling and verification states

The verifier exposes verified and mismatch results, invalid-record and pending states, and a network-error state. Failed transactions and malformed memos are not valid records. Errors from RPC calls must remain errors rather than falling through to an invalid-record result. The issuer has explicit progress states for hashing, wallet approval, submission, and confirmation.

## Deployment

Vercel builds and serves the Next.js application. The client calls Solana RPC directly, so no database or API route is required. Set only public Devnet RPC configuration in the Vercel project. A production deployment still needs an end-to-end check with a wallet, Devnet funds, a new tab or clean browser context, and both matching and modified PDFs.

## Known limitations

- Devnet can reset, and public RPC services can rate-limit or omit recent transaction history.
- The selected PDF is limited to 10 MiB in the UI.
- Phantom is explicitly configured. Other wallet-standard wallets are auto-discovered; non-standard wallets need their adapter to be added.
- The app cannot independently verify Phantom's selected cluster. The user must set and confirm Devnet in the wallet.
- Browser localStorage is per origin and browser profile.
- A digest match does not establish issuer identity, accreditation, document truth, or legal validity.
- The repository currently has no automated test suite for memo parsing, RPC response handling, or browser workflows.
- Build and dependency status must be reported from actual command results, not inferred from installed directories.

## Future architectural evolution

Add a custom on-chain program only if the product needs enforceable mutable state such as revocation or issuer-managed records. Add an API or database only if global search, indexing, user accounts, or managed organization workflows become requirements. Such a service must not become the sole source of truth for verification.
