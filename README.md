# VeriStamp

VeriStamp is a Solana Devnet certificate fingerprint application. It hashes PDF files locally, records a versioned VeriStamp memo transaction, and independently verifies an uploaded PDF against the transaction signature.

## Local setup

1. Install Node.js 24 or a supported maintained Node.js LTS release.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` when a custom RPC endpoint is needed.
4. Run `npm run dev`.
5. Open `http://localhost:3000`.

No private keys or secret RPC credentials belong in this repository or in Next.js public environment variables.

## Environment variables

- `NEXT_PUBLIC_SOLANA_NETWORK=devnet` - application network. The product is configured for Solana Devnet.
- `NEXT_PUBLIC_SOLANA_RPC_URL` - optional public HTTPS Solana RPC endpoint. If omitted, `https://api.devnet.solana.com` is used.

For a dedicated provider, create a Devnet HTTP endpoint with Helius, Alchemy, or QuickNode and set the provider URL as `NEXT_PUBLIC_SOLANA_RPC_URL`. Provider API keys are embedded in the URL, so use a provider endpoint with appropriate browser/referrer restrictions. Never use a server-only secret or wallet private key in a public variable.

## Wallet and Devnet SOL

Install Phantom in a browser and switch it to Devnet. Connect the wallet through the VeriStamp wallet button. Request Devnet SOL from https://faucet.solana.com if the wallet has no balance.

## Production build

```powershell
npm install
npm run lint
npm run build
npm run start
```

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
3. Set `NEXT_PUBLIC_SOLANA_NETWORK=devnet`.
4. Optionally set `NEXT_PUBLIC_SOLANA_RPC_URL` to a public Devnet RPC endpoint.
5. Deploy. Redeploy after changing environment variables.
6. Test registration, copy the generated verification URL, open it in a fresh browser/session, and upload the original PDF.

Vercel serves the public verification route over HTTPS. The verification page reads the transaction directly from Solana; it does not depend on local registration history.

## Verification limitations

PDF hashing is local and PDF bytes are never uploaded. A VERIFIED result proves byte-level equality with the on-chain fingerprint. It does not establish that the issuer is a legitimate real-world institution. Re-exporting or modifying a PDF, including metadata-only changes, can produce a different hash.
