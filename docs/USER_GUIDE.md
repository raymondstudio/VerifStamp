# VeriStamp user guide

This guide covers setup, certificate registration, and independent verification. Start at the app's Help link in the top navigation if you are already running VeriStamp.

## What VeriStamp does

VeriStamp calculates a SHA-256 fingerprint of a PDF in your browser and records that fingerprint, a certificate reference, and a wallet signature in a Solana Memo Program transaction on Devnet. The PDF itself is not uploaded to VeriStamp.

A verifier can open the shared link, upload a copy of the PDF, and compare its fingerprint with the public transaction. `VERIFIED` means the file bytes match the record. It does not confirm the real-world identity or authority of the issuer, or whether the document's claims are true.

## Solana Devnet and Phantom

Solana Devnet is a test network for developing and trying Solana applications. Devnet SOL pays transaction fees on that network and has no real-world value.

Phantom is a wallet app available as a browser extension. It manages your wallet and asks before a site can connect or request a transaction signature. VeriStamp receives the public address and a transaction signature. It never needs your recovery phrase or private key.

## Prepare a wallet

### 1. Install Phantom

Open the official [Phantom download page](https://phantom.app/download), select your browser, and install the extension from the offered browser extension store. Pin the extension to your browser toolbar if you want quick access.

After installation, refresh the VeriStamp tab. The top-right wallet control should no longer report that Phantom was not detected. The app can also list other Solana wallets that support the wallet-standard interface.

### 2. Create a wallet

Open Phantom and follow its create-wallet steps. Store the recovery phrase securely, offline if possible. **Never share your recovery phrase with anyone.** VeriStamp, Phantom support, and the Solana Faucet do not need it.

### 3. Turn on Testnet Mode and choose Devnet

In Phantom, open **Settings → Developer Settings → Testnet Mode** and enable it. Then open Phantom's network selector and choose **Solana Devnet**.

The wallet adapter does not provide websites with Phantom's selected network. VeriStamp cannot read or prove this setting. On the Issue page, use the wallet and network check and tick the confirmation only after selecting Devnet in Phantom. VeriStamp separately confirms that its own RPC endpoint is Devnet before issuing or verifying. A Devnet blockhash cannot be used as a Mainnet transaction blockhash.

Phantom's current [Testnet Mode instructions](https://docs.phantom.com/developer-powertools/testnet-mode) list the same settings path and supported Solana test networks.

### 4. Request Devnet SOL

Devnet SOL is free test currency. It is not real money and cannot be transferred to Mainnet as SOL.

1. In Phantom, copy your **public address**. It is safe to share this address; it is not your recovery phrase.
2. Open the [Solana Faucet](https://faucet.solana.com/).
3. Paste your public address and request Devnet SOL.
4. Return to Phantom and make sure its selected network is Solana Devnet.
5. In VeriStamp, open **Issue** and use **Check again** in the wallet and network check. The Devnet SOL balance should appear.

### 5. Connect Phantom

In VeriStamp, select **Connect Wallet** in the top navigation or on the Issue page. Select Phantom in the wallet picker and approve the connection request in Phantom. The page then displays your shortened public address. Connecting only shares the public address; issuing a certificate requires a separate transaction approval.

## Configure VeriStamp

VeriStamp is configured for Devnet. For local development, create `.env.local` from `.env.example` and set:

```dotenv
NEXT_PUBLIC_SOLANA_NETWORK=devnet
NEXT_PUBLIC_SOLANA_RPC_URL=https://api.devnet.solana.com
```

You can replace the RPC URL with a dedicated provider's **Devnet** HTTPS endpoint. VeriStamp checks the endpoint's genesis hash and refuses to issue or verify through an endpoint on another Solana cluster. The RPC URL is sent to browser clients. Treat any provider token in the URL as public and restrict it in the provider dashboard. Never put a seed phrase, private key, or server-only secret in a `NEXT_PUBLIC_*` variable.

For Vercel, add both variables to the project's Environment Variables settings and redeploy after changing them.

## Install and run the project

Use a supported Node.js LTS release and run these commands from the repository root:

```powershell
npm ci
npm run dev
```

Open `http://localhost:3000` in a browser with Phantom installed. The Help page is linked from the top navigation. For a production build, run:

```powershell
npm run lint
npm run build
npm run start
```

`npm run lint` runs the TypeScript compiler with `--noEmit`.

## Issue a certificate

Open **Issue** in the top navigation.

1. Review **Wallet and network check**. Connect a wallet, confirm the app RPC reports Devnet, check that the wallet has Devnet SOL, and confirm that Phantom is set to Solana Devnet.
2. Choose a PDF, up to 10 MiB. VeriStamp hashes it locally with SHA-256.
3. Review the **Certificate preview**, including the generated reference and fingerprint. The file stays in the browser.
4. Select **Register on Devnet**. VeriStamp checks the RPC cluster and balance again, creates a Memo Program transaction, and sets the connected wallet as the fee payer and required signer.
5. Review the request in Phantom and approve it. Declining the request cancels registration.
6. Wait for the confirmation status. The success receipt appears only after Devnet confirms the transaction without an on-chain error.
7. Copy the transaction signature or verification URL, download the QR code, or open the transaction in Solana Explorer.

Keep the verification URL or signature. Local history is only stored in that browser profile; it is not needed to verify the transaction.

## Verify a certificate

Verification does not require Phantom or a wallet.

1. Open a shared VeriStamp verification URL. It contains the transaction signature after `?sig=`.
2. Wait while VeriStamp retrieves the record from Solana Devnet. The certificate reference appears when a valid record is found.
3. Select the original PDF. VeriStamp calculates its SHA-256 fingerprint in the browser and compares it with the fingerprint in the retrieved transaction.
4. Read the result:
   - **VERIFIED**: the file fingerprint matches the on-chain record.
   - **MISMATCH**: the fingerprint differs.
   - **INVALID RECORD**: no valid VeriStamp memo was found for that signature.
   - **PENDING**: Solana has not confirmed the transaction yet.
   - **NETWORK ERROR**: VeriStamp could not retrieve the record from Devnet.

The result includes the on-chain fingerprint and the uploaded file's fingerprint so you can inspect the comparison. The PDF is not sent to an application server. A new browser session works because the record is fetched from the transaction, not local history.

## Test tampering

Keep the original PDF unchanged. Make a separate copy and edit or export that copy, then use the same verification URL with each file:

- The exact original bytes should produce **VERIFIED**.
- A modified or re-exported PDF should produce **MISMATCH**, even if it looks the same. Metadata changes can also change the fingerprint.

Do not overwrite the original if you need to repeat the comparison.

## Inspect a transaction in Solana Explorer

The issue receipt has a **View on Explorer** button. It opens the transaction with the Devnet cluster selected. To inspect it manually, copy the transaction signature and search for it at [Solana Explorer](https://explorer.solana.com/), then select Devnet. The transaction should show a successful Memo Program instruction containing the VeriStamp reference and SHA-256 fingerprint. The PDF is not part of the transaction.

## Deploy to Vercel

1. Push the repository to GitHub.
2. In Vercel, choose **Add New → Project**, import the repository, and keep the detected Next.js build settings.
3. In the project's **Settings → Environment Variables**, set `NEXT_PUBLIC_SOLANA_NETWORK` to `devnet`.
4. Set `NEXT_PUBLIC_SOLANA_RPC_URL` to `https://api.devnet.solana.com` or a dedicated Devnet endpoint.
5. Deploy, then open the HTTPS URL and verify the Help, Issue, and Verify pages.
6. Complete a real wallet issue and fresh-session verification before treating the deployment as live-tested.

Vercel needs no database or application API for this workflow. The browser communicates directly with Solana RPC.

## Troubleshooting

| Message or symptom | What to check |
| --- | --- |
| Phantom was not detected | Install Phantom from its official download page, refresh VeriStamp, and check that the extension is enabled for the site. |
| Phantom is unsupported | Open VeriStamp in a supported desktop browser, or choose another compatible Solana wallet if one is available. |
| Wallet request was rejected | Unlock Phantom and retry. Approve only the connection or transaction you intended. |
| The wallet is not configured for Devnet | Enable Testnet Mode in Phantom Developer Settings, select Solana Devnet, then confirm the setting on Issue. |
| Devnet balance is insufficient | Request test SOL from the [Solana Faucet](https://faucet.solana.com/) using the wallet's public address, then select **Check again**. |
| RPC endpoint is not Devnet | Set `NEXT_PUBLIC_SOLANA_RPC_URL` to a Devnet endpoint. VeriStamp checks the returned genesis hash. |
| RPC is unavailable | Check connectivity and the endpoint, then retry. A network failure is not a verification result. |
| Transaction does not confirm | Check the wallet's network, available Devnet SOL, and the transaction status on Solana Explorer. A confirmed receipt is shown only after RPC confirmation. |
| Verification says INVALID RECORD | Check that the signature is complete and belongs to a successful VeriStamp transaction on Devnet. |
| Verification says MISMATCH | Select the exact original file used for registration. Re-exporting, compression, or metadata edits can change its bytes. |

## Acceptance-test status

The source and production build can be checked locally, and the public Devnet RPC genesis hash was reachable during this implementation. The following browser and wallet acceptance tests require an installed Phantom extension, a user-controlled test wallet with Devnet SOL, and a real signature. They have not been claimed as passed unless performed in the live browser:

| Test | Status |
| --- | --- |
| A. Detect an installed Phantom extension in Chrome | Phantom appeared in Chrome's toolbar, confirming installation. The app's detected state could not be confirmed because the browser page surface was blank and exposed no accessibility tree. |
| B. Connect a real Phantom wallet | Requires user approval in Phantom |
| C. Confirm the application and wallet use Devnet | App RPC can be checked; Phantom selection requires user confirmation |
| D. Retrieve the wallet's real Devnet balance | Requires a connected wallet |
| E. Register a PDF with a real signed transaction | Requires wallet approval and Devnet SOL |
| F. Verify the original PDF from a fresh browser session | Requires a confirmed transaction |
| G. Verify a modified PDF as MISMATCH | Requires a confirmed transaction and modified copy |
| H. Verify without connecting a wallet | Code path has no wallet dependency; live record check requires a confirmed transaction |
