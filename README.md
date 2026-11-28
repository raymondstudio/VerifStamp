# VeriStamp

VeriStamp is a Solana Devnet certificate fingerprint application. It hashes PDF files locally, records a versioned VeriStamp memo transaction, and independently verifies an uploaded PDF against the transaction signature.

## Getting started

New users should begin with the [VeriStamp user guide](docs/USER_GUIDE.md). It covers Phantom installation, Devnet setup and funding, local installation, certificate registration, independent verification, and deployment.

## Local setup

1. Use a maintained Node.js LTS release compatible with the installed Next.js version.
2. Run `npm ci` to install the versions pinned in `package-lock.json`.
3. Copy `.env.example` to `.env.local` and set a custom Devnet RPC endpoint if needed.
4. Run `npm run dev`.
5. Open `http://localhost:3000`.

Commit the generated `package-lock.json` with dependency changes so deployments use a reproducible dependency tree.

No private keys or secret RPC credentials belong in this repository or in Next.js public environment variables.

## Environment variables

- `NEXT_PUBLIC_SOLANA_NETWORK=devnet` - the only supported network.
- `NEXT_PUBLIC_SOLANA_RPC_URL` - optional public HTTPS Solana Devnet RPC endpoint. If omitted, `https://api.devnet.solana.com` is used. VeriStamp checks the RPC genesis hash before issuing or verifying.

The RPC URL is exposed to browser clients. If it contains a provider key, restrict that key at the provider. Never put a server-only secret or wallet private key in a `NEXT_PUBLIC_*` variable.

## Wallet and Devnet SOL

Install Phantom, enable Testnet Mode in Developer Settings, and select Solana Devnet. The wallet network is not exposed to the site, so confirm the setting in Phantom before issuing. Open the in-app Help page for setup and diagnostics. Request Devnet SOL from https://faucet.solana.com if the wallet has no balance.

## Production build

```powershell
npm ci
npm run lint
npm run build
npm run start
```

`npm run lint` currently runs `tsc --noEmit`; it does not run ESLint.

## GitHub and Vercel

1. Create a GitHub repository and push this project:

```powershell
git init
git add .
git commit -m "Complete VeriStamp application"
git branch -M main
git remote add origin https://github.com/YOUR_ACCOUNT/YOUR_REPOSITORY.git
git push -u origin main
```

2. Import the repository in Vercel.
3. Optionally set `NEXT_PUBLIC_SOLANA_RPC_URL` to a public Devnet RPC endpoint.
4. Deploy. Redeploy after changing environment variables.
5. Test registration, copy the generated verification URL, open it in a fresh browser/session, and upload the original PDF.

Vercel serves the public verification route over HTTPS. The verification page reads the transaction directly from Solana; it does not depend on local registration history.

## Verification limitations

PDF hashing is local and PDF bytes are never uploaded. A VERIFIED result proves byte-level equality with the on-chain fingerprint. It does not establish that the issuer is a legitimate real-world institution. Re-exporting or modifying a PDF, including metadata-only changes, can produce a different hash.

## Engineering documentation

- [Product requirements](docs/prd.md)
- [Architecture](docs/architecture.md)
- [Development plan](docs/dev_plan.md)
- [AI starter](docs/ai_starter.md)
- [Build context memory](docs/buildcontextmemory.json)
- [Project audit](docs/PROJECT_AUDIT.md)
