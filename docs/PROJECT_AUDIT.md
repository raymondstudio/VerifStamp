# VeriStamp repository audit

## Assessment scope

Reviewed the package manifest and configuration, README and environment variable names, app routes, components, Solana and storage helpers, and existing project documentation. Local environment values were not copied into documentation. The repository working tree was clean at the start of this work.

## Implemented in source

- Next.js App Router home, issue, verify, and history routes.
- PDF selection with MIME/extension hint, non-empty check, and 10 MiB size limit.
- Browser Web Crypto SHA-256 calculation.
- Versioned `VERISTAMP|v1|<reference>|<hash>` Memo Program instruction construction.
- Phantom Wallet Adapter transaction submission and confirmation flow.
- Solana signature and transaction lookup with memo parsing and signer checks.
- Hash comparison and verified, mismatch, invalid-record, pending, and network-error UI states.
- Signature-based verification URLs, SVG QR generation/download, and Solana Explorer links.
- Browser-local registration history capped at 50 entries.

These are source-level findings. A feature's presence in code does not establish that it has passed a live wallet or deployed-browser test.

## Findings requiring correction or validation

### Dependency and build status

- The trailing comma after `autoprefixer` in `package.json` has been removed, and the manifest parses as JSON.
- `package-lock.json` was generated after the interrupted install. Commit it with `package.json` so deployments use a reproducible dependency graph.
- `node_modules/next/package.json` existed and reported Next.js `15.5.7`; this does not prove that the entire dependency tree is consistent.
- The manifest declares Next.js `^15.5.7`, React and React DOM `^18.3.1`. The earlier audit statement that React 19 was installed/aligned was unsupported by the manifest.
- The `lint` script runs `tsc --noEmit`; no dedicated ESLint script or automated test script is defined.
- The interrupted install left `lucide-react@0.513.0` without its declared `dist/lucide-react.d.ts` file. Restoring that exact package archive resolved the issue.
- TypeScript validation passed with `node --max-old-space-size=512 .\node_modules\typescript\bin\tsc --noEmit`.
- The production build passed with `node --max-old-space-size=1024 .\node_modules\next\dist\bin\next build`; all app routes were generated.
- `npm ls --depth=0` resolves declared packages and reports `node-gyp-build` as an extraneous package left by the interrupted installation.

### Application behavior

- `VerifyCertificate` calls `useSearchParams`; the production build passed with the component inside a Suspense boundary.
- The finalized-transaction fallback in `fetchVeriStampRecord` previously swallowed RPC errors; it now surfaces them as network errors.
- Devnet is now fixed in source for RPC fallback and Explorer URLs; wallet and verification RPC configuration share the same URL constant.
- Home and verify copy now describe file-fingerprint comparison rather than issuer authentication.
- localStorage access can fail or contain malformed values. Registration history is a local convenience and must not be used as authoritative verification data.
- The UI accepts a PDF MIME type or filename extension but does not parse the PDF structure. This is a user-input check, not content authentication.

## Trust and privacy

- PDF bytes are read in the browser for hashing. The reviewed source contains no application upload endpoint.
- The memo exposes a generated reference and document digest on the public ledger.
- The wallet signer address proves that a key authorized the transaction; it does not identify a real-world issuer.
- Any RPC provider token in a `NEXT_PUBLIC_SOLANA_RPC_URL` is visible to browser users and needs provider-side restrictions.
- Verification must treat RPC failure, a failed transaction, an unconfirmed transaction, and an invalid memo as distinct outcomes. Only a fetched valid record with a matching digest may produce `VERIFIED`.

## Deployment status

The project targets Vercel and uses direct client-side RPC calls. No Vercel configuration or deployment evidence was found. A successful local production build and live Devnet verification are prerequisites to claiming deployment readiness.

## Work completed in this pass

- Replaced the placeholder PRD, architecture, development plan, AI starter, and build-context JSON with VeriStamp-specific documentation.
- Updated the README and this audit to describe source capabilities without claiming unverified execution.
- Added a Suspense boundary around the verification component that reads query parameters, corrected RPC fallback error handling, validated base58 signatures as 64-byte values, and kept confirmed issuance successful when local history storage fails.
- TypeScript validation and the production build now pass after restoring Lucide's declaration file. The generated `package-lock.json` should be committed.
- A real wallet/Devnet workflow and Vercel deployment remain untested.
