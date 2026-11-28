import Link from "next/link";
import { ArrowRight, ExternalLink } from "lucide-react";
import { WalletDiagnostics } from "@/components/WalletDiagnostics";

const steps = [
  {
    title: "Install Phantom",
    body: (
      <>
        Visit the official{" "}
        <a
          className="text-green-800 underline"
          href="https://phantom.app/download"
          target="_blank"
          rel="noopener noreferrer"
        >
          Phantom download page
        </a>
        . Choose the extension for your browser, install it, then pin Phantom so it is easy to open.
      </>
    ),
  },
  {
    title: "Create a wallet",
    body: (
      <>
        Open Phantom and choose to create a new wallet. Follow its setup steps and store the recovery phrase somewhere private and secure.{" "}
        <strong>Never share your recovery phrase with anyone.</strong> VeriStamp will never ask for it.
      </>
    ),
  },
  {
    title: "Enable Testnet Mode and select Devnet",
    body: (
      <>
        In Phantom, open <strong>Settings → Developer Settings → Testnet Mode</strong> and turn it on. Then open Phantom&apos;s network selector and choose <strong>Solana Devnet</strong>. The wallet adapter does not report this setting to websites, so check it yourself before signing.
      </>
    ),
  },
  {
    title: "Request free Devnet SOL",
    body: (
      <>
        Devnet SOL is test currency on Solana&apos;s development network. It has no real-world value. Copy your public address from Phantom, open the{" "}
        <a
          className="text-green-800 underline"
          href="https://faucet.solana.com/"
          target="_blank"
          rel="noopener noreferrer"
        >
          Solana Faucet
        </a>
        , paste the address, and request Devnet SOL. Return to Phantom or this page to check the balance.
      </>
    ),
  },
  {
    title: "Connect Phantom to VeriStamp",
    body: (
      <>
        Return to this page and select <strong>Connect Wallet</strong>. Choose Phantom and approve its connection request. Connection shares your public address with the site; it does not share your recovery phrase or authorize a transaction.
      </>
    ),
  },
];

export function GettingStarted() {
  return (
    <div className="space-y-10">
      <section>
        <p className="section-label mb-3">First-time setup</p>
        <h1 className="text-3xl font-semibold tracking-tight text-neutral-950">
          Get started with VeriStamp
        </h1>
        <p className="mt-3 max-w-2xl text-neutral-600 leading-relaxed">
          VeriStamp records a PDF&apos;s SHA-256 fingerprint on Solana Devnet. You can later compare a PDF with that public blockchain record. The document stays in your browser.
        </p>
      </section>

      <WalletDiagnostics />

      <section aria-labelledby="wallet-setup-heading">
        <h2 id="wallet-setup-heading" className="mb-5 text-xl font-semibold text-neutral-950">
          Prepare your wallet
        </h2>
        <ol className="space-y-5 border-l border-neutral-200 pl-5">
          {steps.map((step, index) => (
            <li key={step.title} className="relative">
              <span className="absolute -left-[1.65rem] top-0 flex h-6 w-6 items-center justify-center rounded-full border border-green-200 bg-green-50 text-xs font-semibold text-green-900">
                {index + 1}
              </span>
              <h3 className="font-medium text-neutral-950">{step.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-neutral-600">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="grid gap-8 border-t border-neutral-200 pt-8 md:grid-cols-2">
        <div>
          <h2 className="font-semibold text-neutral-950">How registration works</h2>
          <p className="mt-2 text-sm leading-relaxed text-neutral-600">
            Select a PDF and VeriStamp computes its SHA-256 fingerprint in your browser. Review the reference and fingerprint, then approve a Memo Program transaction in Phantom. The transaction contains the fingerprint and reference, not the PDF. VeriStamp shows a receipt only after Devnet confirms the transaction.
          </p>
        </div>
        <div>
          <h2 className="font-semibold text-neutral-950">How verification works</h2>
          <p className="mt-2 text-sm leading-relaxed text-neutral-600">
            A verifier opens the transaction link, selects the original PDF, and VeriStamp fetches the signed record from Devnet. The browser hashes the selected PDF and compares it with the record. A matching hash means the file bytes match; it does not establish who issued the certificate or whether its claims are true.
          </p>
        </div>
      </section>

      <section className="border-t border-neutral-200 pt-8" aria-labelledby="troubleshooting-heading">
        <h2 id="troubleshooting-heading" className="text-xl font-semibold text-neutral-950">
          Common problems
        </h2>
        <dl className="mt-4 divide-y divide-neutral-100">
          <div className="py-3">
            <dt className="text-sm font-medium text-neutral-900">Phantom was not detected</dt>
            <dd className="mt-1 text-sm text-neutral-600">Install the official browser extension, then refresh VeriStamp. If another Solana wallet is installed, check the wallet picker.</dd>
          </div>
          <div className="py-3">
            <dt className="text-sm font-medium text-neutral-900">Wallet request was rejected or did not open</dt>
            <dd className="mt-1 text-sm text-neutral-600">Unlock Phantom, check for a blocked pop-up, select Solana Devnet, and retry. Approve only the connection or transaction you intended to make.</dd>
          </div>
          <div className="py-3">
            <dt className="text-sm font-medium text-neutral-900">Balance is zero or too low</dt>
            <dd className="mt-1 text-sm text-neutral-600">Use Phantom&apos;s public address with the Solana Faucet, then refresh the wallet and run the balance check again.</dd>
          </div>
          <div className="py-3">
            <dt className="text-sm font-medium text-neutral-900">RPC is unavailable or points to another cluster</dt>
            <dd className="mt-1 text-sm text-neutral-600">Check the Devnet RPC URL and your connection. VeriStamp refuses RPC endpoints whose genesis hash is not Devnet.</dd>
          </div>
          <div className="py-3">
            <dt className="text-sm font-medium text-neutral-900">A PDF shows MISMATCH</dt>
            <dd className="mt-1 text-sm text-neutral-600">Verification compares exact file bytes. Re-saving, exporting, compressing, or changing PDF metadata can change its fingerprint.</dd>
          </div>
        </dl>
      </section>

      <div className="flex flex-wrap gap-3 border-t border-neutral-200 pt-6">
        <Link href="/issue" className="btn-primary">
          Issue a certificate <ArrowRight className="h-4 w-4" />
        </Link>
        <Link href="/verify" className="btn-secondary">
          Verify a certificate
        </Link>
        <a
          href="https://docs.phantom.com/developer-powertools/testnet-mode"
          className="btn-ghost"
          target="_blank"
          rel="noopener noreferrer"
        >
          Phantom testnet instructions <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>
    </div>
  );
}
