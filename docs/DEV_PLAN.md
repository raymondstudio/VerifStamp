# VeriStamp development and delivery plan

## Current status

The core issuance and verification paths are implemented in source, including wallet signing, Memo Program transactions, chain lookup, browser hashing, QR generation, and local history. TypeScript validation and the production build pass after restoring the incomplete Lucide package and generating the npm lockfile. A fresh-browser, real-wallet Devnet workflow and Vercel deployment have not been performed. Verify those before adding product features.

Statuses below describe repository evidence. `Completed` means the capability exists in source, not that an external live-wallet test has passed.

## Delivery phases

### Phase 1: Existing project assessment

- **Objective:** Establish an accurate baseline before changing code.
- **Tasks:** Inspect source, docs, package manifests, environment variable names, configuration, working tree, and current dependency directories. Keep secret values out of logs.
- **Expected output:** Verified feature inventory, known defects, and a list of changes limited to the requested scope.
- **Acceptance criteria:** Documentation agrees with source, unverified claims are removed, and unrelated worktree changes are preserved.
- **Dependencies:** None.
- **Verification:** `git status`, direct source review, and non-destructive filesystem inspection.
- **Status:** Completed for this assessment.

### Phase 2: Dependency and environment stabilization

- **Objective:** Make package metadata parseable and resolve dependencies once using a controlled install.
- **Tasks:** Confirm `package.json` parses; inspect Node/npm versions and installed state; identify whether `next` is present; check for npm processes or filesystem lock evidence; run one install attempt; retain the resulting lockfile.
- **Expected output:** Valid manifest, an npm lockfile, reproducible installed dependencies, and a recorded install result.
- **Acceptance criteria:** `npm ci` resolves the versions pinned in the lockfile, `next` resolves, and the lockfile matches `package.json`.
- **Dependencies:** Phase 1.
- **Verification:** `npm ci` and `npm ls --depth=0`. If a clean install fails, stop and record the exact error and one smallest recovery action.
- **Status:** Completed for project setup. The manifest parses, `package-lock.json` was generated with default peer resolution, and `npm ci --dry-run` confirms it matches the manifest. `npm ls --depth=0` resolves declared dependencies. The interrupted install had left the installed Lucide package without its declared type declaration; the exact package archive was restored. `npm ls` still reports `node-gyp-build` as extraneous from the earlier incomplete install.

### Phase 3: Frontend completion

- **Objective:** Keep route behavior and copy aligned with the integrity-verification product.
- **Tasks:** Review home, issue, verify, and history pages; ensure production rendering supports query-string verification; correct copy that suggests VeriStamp authenticates issuers.
- **Expected output:** Production-buildable routes with clear loading, error, and result states.
- **Acceptance criteria:** `/`, `/issue`, `/verify`, and `/history` render in a production build; claims describe file integrity rather than institutional identity.
- **Dependencies:** Phase 1; dependency stabilization for build verification.
- **Verification:** TypeScript check, production build, and browser route smoke test when available.
- **Status:** Completed for production build validation. All routes, including `/verify`, generated successfully in the optimized production build.

### Phase 4: Wallet integration

- **Objective:** Connect a wallet without exposing key material.
- **Tasks:** Confirm Phantom connection and disconnection; keep Devnet endpoint configuration consistent between Wallet Adapter and direct RPC access; surface cancellation and connection failures.
- **Expected output:** A connected public key available for transaction construction, with private keys held by the wallet.
- **Acceptance criteria:** Phantom can connect on the deployed application and a user can reject a signing request without a false success.
- **Dependencies:** Phase 2 and a browser with Phantom.
- **Verification:** Manual test with a Devnet wallet; no credentials or private keys in application logs.
- **Status:** Implemented in source, live wallet check pending.

### Phase 5: Certificate issuance

- **Objective:** Hash a selected PDF and prepare a versioned VeriStamp record.
- **Tasks:** Check file selection limits, calculate SHA-256 locally, generate a reference, and create the expected memo payload.
- **Expected output:** A record string containing app ID, version, reference, and lowercase SHA-256 hex.
- **Acceptance criteria:** The memo parses with the expected format; PDF bytes are not sent to an application server.
- **Dependencies:** Phase 2.
- **Verification:** Type check and manual issue flow through the confirmation screen.
- **Status:** Implemented in source, manual check pending.

### Phase 6: Blockchain transaction handling

- **Objective:** Submit and confirm a genuine Solana Devnet transaction.
- **Tasks:** Construct the Memo instruction with the wallet as signer, request a recent blockhash, use Wallet Adapter signing/submission, confirm the signature, and treat RPC/confirmation failures distinctly.
- **Expected output:** A real confirmed signature and an Explorer link.
- **Acceptance criteria:** Success appears only after confirmation without an on-chain error; a rejected or failed transaction is not stored as confirmed.
- **Dependencies:** Phases 2 and 4.
- **Verification:** Manual transaction using Phantom and Devnet SOL; inspect the signature in Solana Explorer or RPC.
- **Status:** Implemented in source, live check pending.

### Phase 7: Independent certificate verification

- **Objective:** Resolve a public signature to a valid record and compare a local PDF.
- **Tasks:** Query signature status and transaction data; check transaction result, Memo Program, memo version and hash, and required signer; hash the selected file and compare; preserve RPC errors as network errors.
- **Expected output:** Clear verified, mismatch, invalid-record, pending, and network-error states.
- **Acceptance criteria:** A matching file verifies, a modified file mismatches, and RPC failure cannot produce a positive result or be mislabeled as a malformed transaction.
- **Dependencies:** Phases 2 and 6.
- **Verification:** Manual original/modified-file checks from a fresh browser context, plus focused checks for parser and error paths when a test harness is available.
- **Status:** Implemented in source; RPC fallback error handling has been corrected. Live check is pending.

### Phase 8: QR and sharing

- **Objective:** Let a third party open verification without access to the issuer's local browser.
- **Tasks:** Build a URL containing only the transaction signature, render and download a QR code, and ensure the verify page reads the query parameter.
- **Expected output:** A shareable URL and QR pointing to `/verify?sig=...`.
- **Acceptance criteria:** A fresh session fetches the record from Solana; it does not rely on localStorage.
- **Dependencies:** Phase 6.
- **Verification:** Open a copied link in a clean browser context and complete verification.
- **Status:** Implemented in source, fresh-session check pending.

### Phase 9: Security validation

- **Objective:** Check privacy boundaries and prevent misleading verification results.
- **Tasks:** Confirm no PDF upload path, no secret wallet material, successful transaction and signer checks, safe handling of RPC failures, and explicit limits on issuer identity claims.
- **Expected output:** Documented trust boundaries and no success-shaped fallbacks.
- **Acceptance criteria:** UI and docs state that a hash match is not identity or accreditation verification; RPC errors are not displayed as invalid records.
- **Dependencies:** Phases 5 to 8.
- **Verification:** Source review and manual negative-path tests.
- **Status:** In progress.

### Phase 10: Testing

- **Objective:** Establish repeatable code and workflow validation.
- **Tasks:** Run TypeScript validation, configured lint command, and production build; add focused tests if a test framework is adopted; perform live Devnet verification.
- **Expected output:** Recorded command results and a reproducible checklist for the live flow.
- **Acceptance criteria:** No command is reported as successful unless it exits successfully; original and modified PDF results are observed in a real browser.
- **Dependencies:** Phases 2 to 9.
- **Verification:** `npm run lint`, `npm run build`, and the manual workflow.
- **Status:** `npm run lint` passed with a 512 MiB Node heap. Production build passed with a 1 GiB Node heap and generated all routes. `npm ci --dry-run` passed. No automated test script is declared.

### Phase 11: Vercel deployment

- **Objective:** Publish the application over HTTPS.
- **Tasks:** Push the source to GitHub; import the repository in Vercel; set the public Devnet RPC URL if needed; build and deploy.
- **Expected output:** A public HTTPS URL serving the production build.
- **Acceptance criteria:** Vercel build succeeds and the deployment uses a working Devnet RPC endpoint.
- **Dependencies:** Phases 2, 3, 9, and 10.
- **Verification:** Vercel deployment logs and deployed route checks.
- **Status:** Not started; no deployment evidence is present in the repository.

### Phase 12: Post-deployment validation

- **Objective:** Verify actual user workflows against the deployed URL.
- **Tasks:** Connect Phantom; issue a PDF; retrieve its transaction from a fresh session; verify the original and a modified copy; check QR and Explorer links.
- **Expected output:** Public evidence that deployment supports the intended workflow.
- **Acceptance criteria:** Original is `VERIFIED`, modified file is `MISMATCH`, and fresh-session lookup works without issuer history.
- **Dependencies:** Phase 11, Phantom, and Devnet SOL.
- **Verification:** Record deployment URL, transaction signature, observed statuses, and any remaining failures without recording private credentials.
- **Status:** Blocked until a deployment, wallet, and funded Devnet account are available.

## Prioritized task checklist

- [x] **Completed:** App Router shell and home, issue, verify, and history pages exist.
- [x] **Completed:** Browser Web Crypto SHA-256 and versioned memo construction exist.
- [x] **Completed:** Phantom Wallet Adapter and Memo Program transaction submission exist in source.
- [x] **Completed:** Transaction lookup, memo parsing, comparison, and verification state UI exist in source.
- [x] **Completed:** Verification URL, SVG QR generation, and local registration history exist in source.
- [x] **Completed:** Corrected package manifest JSON and made Devnet configuration consistent across wallet and RPC access.
- [x] **Completed:** Added a Suspense boundary for the verification query and preserved RPC failures in the finalized-transaction fallback.
- [x] **Completed:** Generated `package-lock.json` and confirmed all declared top-level dependencies resolve.
- [x] **Completed:** Restored the missing `lucide-react` type declaration from the exact package version already declared in the manifest.
- [x] **Completed:** TypeScript validation passed and the production build generated all routes.
- [ ] **Not started:** Execute a fresh-session live Devnet test for matching and modified files.
- [ ] **Not started:** Deploy to Vercel and validate the deployed workflow.
- [ ] **Blocked:** Real wallet signing and post-deployment checks require Phantom, Devnet SOL, an RPC endpoint, and a Vercel deployment.

## Scope control

Do not add an on-chain program, database, authentication system, or new dependency unless a verified product requirement needs it. Complete and validate the basic issue-to-verify flow before optional features.
