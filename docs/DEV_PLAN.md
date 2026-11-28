# VeriStamp development and delivery plan

## Current status

The application now includes wallet-standard discovery alongside Phantom, connection feedback, Devnet RPC genesis validation, balance diagnostics, an in-app setup guide, a PDF fingerprint/reference preview, and verification-link record lookup before file selection. The public RPC returned Solana Devnet's genesis hash. `npm run lint` and the final `npm run build` both passed. The Chrome toolbar showed Phantom installed, but the browser page surface was blank and its accessibility tree did not expose the site, so app-level extension detection could not be confirmed. A real wallet connection, signed transaction, clean-session file checks, and Vercel deployment remain unverified.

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
- **Status:** Existing manifest and lockfile are valid. `npm ci --dry-run` completed successfully without changing dependencies; npm printed peer dependency warnings for optional React Native wallet-adapter dependencies. No dependency was added for this work.

### Phase 3: Frontend completion

- **Objective:** Keep route behavior and copy aligned with the integrity-verification product.
- **Tasks:** Review home, issue, verify, history, and getting-started pages; ensure production rendering supports query-string verification; correct copy that suggests VeriStamp authenticates issuers.
- **Expected output:** Production-buildable routes with clear loading, error, and result states.
- **Acceptance criteria:** `/`, `/issue`, `/verify`, `/history`, and `/getting-started` render in a production build; claims describe file integrity rather than institutional identity.
- **Dependencies:** Phase 1; dependency stabilization for build verification.
- **Verification:** TypeScript check, production build, and browser route smoke test when available.
- **Status:** Implemented. The final production build generated all current routes, including `/getting-started`.

### Phase 4: Wallet integration

- **Objective:** Connect a wallet without exposing key material.
- **Tasks:** Detect Phantom and compatible wallet-standard adapters; connect and disconnect; keep the Devnet endpoint consistent between Wallet Adapter and direct RPC access; surface cancellation, missing-wallet, unsupported-wallet, and connection failures.
- **Expected output:** A connected public key available for transaction construction, with private keys held by the wallet.
- **Acceptance criteria:** Phantom can connect on the deployed application and a user can reject a signing request without a false success.
- **Dependencies:** Phase 2 and a browser with Phantom.
- **Verification:** Manual test with a Devnet wallet; no credentials or private keys in application logs.
- **Status:** Implemented in source. Chrome extension detection and live connection still need a user-controlled Phantom wallet to validate.

### Phase 5: Certificate issuance

- **Objective:** Hash a selected PDF and prepare a versioned VeriStamp record.
- **Tasks:** Check wallet readiness and balance; validate the file; calculate SHA-256 locally; preview the digest and reference; create the expected memo payload.
- **Expected output:** A record string containing app ID, version, reference, and lowercase SHA-256 hex.
- **Acceptance criteria:** The memo parses with the expected format; PDF bytes are not sent to an application server.
- **Dependencies:** Phase 2.
- **Verification:** Type check and manual issue flow through the confirmation screen.
- **Status:** Implemented in source, including a confirmed-RPC check and minimum balance guard. A live issue flow is pending.

### Phase 6: Blockchain transaction handling

- **Objective:** Submit and confirm a genuine Solana Devnet transaction.
- **Tasks:** Construct the Memo instruction with the wallet as signer, request a recent blockhash, use Wallet Adapter signing/submission, confirm the signature, and treat RPC/confirmation failures distinctly.
- **Expected output:** A real confirmed signature and an Explorer link.
- **Acceptance criteria:** Success appears only after confirmation without an on-chain error; a rejected or failed transaction is not stored as confirmed.
- **Dependencies:** Phases 2 and 4.
- **Verification:** Manual transaction using Phantom and Devnet SOL; inspect the signature in Solana Explorer or RPC.
- **Status:** Implemented in source with the connected wallet explicitly set as fee payer and signer. A real wallet signature and confirmation are pending.

### Phase 7: Independent certificate verification

- **Objective:** Resolve a public signature to a valid record and compare a local PDF.
- **Tasks:** Validate the Devnet RPC; query signature status and transaction data before file selection; check transaction result, Memo Program, memo version and hash, and required signer; hash the selected file and compare; preserve RPC errors as network errors.
- **Expected output:** Clear verified, mismatch, invalid-record, pending, and network-error states.
- **Acceptance criteria:** A matching file verifies, a modified file mismatches, and RPC failure cannot produce a positive result or be mislabeled as a malformed transaction.
- **Dependencies:** Phases 2 and 6.
- **Verification:** Manual original/modified-file checks from a fresh browser context, plus focused checks for parser and error paths when a test harness is available.
- **Status:** Implemented in source, including record lookup from the URL before file selection and RPC genesis validation. Fresh-session match and mismatch checks are pending.

### Phase 8: QR and sharing

- **Objective:** Let a third party open verification without access to the issuer's local browser.
- **Tasks:** Build a URL containing only the transaction signature, render and download a QR code, and ensure the verify page reads the query parameter.
- **Expected output:** A shareable URL and QR pointing to `/verify?sig=...`.
- **Acceptance criteria:** A fresh session fetches the record from Solana; it does not rely on localStorage.
- **Dependencies:** Phase 6.
- **Verification:** Open a copied link in a clean browser context and complete verification.
- **Status:** Implemented in source. The verification route loads transaction data from Devnet and displays the reference before file upload; the clean-session file comparison remains pending.

### Phase 9: Security validation

- **Objective:** Check privacy boundaries and prevent misleading verification results.
- **Tasks:** Confirm no PDF upload path, no secret wallet material, successful transaction and signer checks, safe handling of RPC failures, and explicit limits on issuer identity claims.
- **Expected output:** Documented trust boundaries and no success-shaped fallbacks.
- **Acceptance criteria:** UI and docs state that a hash match is not identity or accreditation verification; RPC errors are not displayed as invalid records.
- **Dependencies:** Phases 5 to 8.
- **Verification:** Source review and manual negative-path tests.
- **Status:** Source review confirms local PDF hashing, no PDF upload path, signed memo validation, and separate RPC failure states. Live negative-path testing remains pending.

### Phase 10: Testing

- **Objective:** Establish repeatable code and workflow validation.
- **Tasks:** Run TypeScript validation, configured lint command, and production build; add focused tests if a test framework is adopted; perform live Devnet verification.
- **Expected output:** Recorded command results and a reproducible checklist for the live flow.
- **Acceptance criteria:** No command is reported as successful unless it exits successfully; original and modified PDF results are observed in a real browser.
- **Dependencies:** Phases 2 to 9.
- **Verification:** `npm run lint`, `npm run build`, and the manual workflow.
- **Status:** `npm run lint` and `npm run build` passed after the final source edits. `npm ci --dry-run` exited successfully with optional-peer warnings. All production routes returned HTTP 200. No automated test script is declared.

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
- [x] **Completed:** Added a Devnet-only network guard, RPC genesis check, and wallet/network/balance diagnostics.
- [x] **Completed:** Added Phantom and wallet-standard discovery feedback, connection error reporting, onboarding, and a dedicated Help route.
- [x] **Completed:** Added a certificate hash/reference preview and requires a Devnet balance/readiness check before transaction approval.
- [x] **Completed:** Verification links fetch the blockchain record and show the certificate reference before PDF selection; wallet connection is not required.
- [x] **Completed:** `npm ci --dry-run` confirms the lockfile is usable; no competing wallet library or other package was added.
- [x] **Completed:** Public Devnet RPC returned the expected genesis hash.
- [ ] **Pending:** Rerun TypeScript validation and the production build after all final code changes.
- [ ] **Not started:** Execute a fresh-session live Devnet test for matching and modified files.
- [ ] **Not started:** Deploy to Vercel and validate the deployed workflow.
- [ ] **Blocked:** Real wallet signing and post-deployment checks require Phantom, Devnet SOL, an RPC endpoint, and a Vercel deployment.

## Live acceptance tests

| Test | Result |
| --- | --- |
| A. Phantom detection in Chrome | Phantom appeared in Chrome's toolbar, confirming the extension is installed. App-level detection could not be confirmed because the browser page surface was blank and exposed no accessibility tree. |
| B. Real Phantom connection | Not run; requires user approval in Phantom. |
| C. Application and wallet on Devnet | Application RPC genesis was checked successfully; Phantom cluster is not exposed to the site and requires the user's confirmation. |
| D. Actual wallet Devnet balance | Not run; requires a connected wallet. |
| E. Real PDF registration | Not run; requires wallet signing and Devnet SOL. |
| F. Original PDF from a fresh browser session | Not run; requires a real confirmed transaction. |
| G. Modified PDF returns MISMATCH | Not run; requires a real confirmed transaction and a modified copy. |
| H. Wallet-free verification | The code path does not use wallet state; a live record check was not run because no confirmed transaction was available. |

## Scope control

Do not add an on-chain program, database, authentication system, or new dependency unless a verified product requirement needs it. Complete and validate the basic issue-to-verify flow before optional features.
